import { sameJson } from "@/lib/cloudSyncPolicy";
import { type Txn, balancesFor } from "@/lib/savings";

/*
 * Joins two copies of one app's record that were changed on two devices, by
 * comparing each with the copy both started from. What only one device
 * changed (or deleted) is taken from that device. Whenever both changed the
 * same thing, or the result could mislead, there is no join and the teacher
 * has to choose.
 */

type Fields = Record<string, unknown>;

/** Thrown inside a join when both devices changed the same thing. */
class Clash extends Error {}

/** Times that only say when something was last touched: the later one is right. */
const LATEST = new Set(["updatedAt", "lastTs"]);

const isFields = (x: unknown): x is Fields => !!x && typeof x === "object" && !Array.isArray(x);

const idOf = (x: unknown) => (isFields(x) && typeof x.id === "string" ? x.id : null);
const nameOf = (x: unknown) => (typeof x === "string" ? x : null);

/** The items' keys when every one has its own, else null. */
function keysOf(list: unknown[], keyOf: (x: unknown) => string | null): string[] | null {
  const keys = list.map(keyOf);
  return keys.every((k) => k !== null) && new Set(keys).size === keys.length ? (keys as string[]) : null;
}

function joinFields(base: Fields, mine: Fields, theirs: Fields): Fields {
  const out: Fields = {};
  for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const value = join(base[key], mine[key], theirs[key], key);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

function joinLists(base: unknown[], mine: unknown[], theirs: unknown[], field: string): unknown[] {
  // A classroom's students get new ids on every edit, so they only move as a whole.
  if (field !== "students" && [base, mine, theirs].every((list) => keysOf(list, idOf))) {
    const byId = (list: unknown[]) => Object.fromEntries(list.map((x) => [idOf(x), x]));
    return Object.values(joinFields(byId(base), byId(mine), byId(theirs)));
  }
  if ([base, mine, theirs].every((list) => keysOf(list, nameOf))) {
    // Names, days or ticks: additions join; with a removal the order and intent are unclear.
    if (base.every((x) => mine.includes(x) && theirs.includes(x))) {
      return [...theirs, ...mine.filter((x) => !theirs.includes(x))];
    }
  }
  throw new Clash();
}

function join(base: unknown, mine: unknown, theirs: unknown, field: string): unknown {
  if (sameJson(mine, theirs) || sameJson(theirs, base)) return mine;
  if (sameJson(mine, base)) return theirs;
  if (LATEST.has(field) && typeof mine === "number" && typeof theirs === "number") return Math.max(mine, theirs);
  // Which classroom is open is this device's own business.
  if (field === "activeClassroomId") return mine;
  if (isFields(mine) && isFields(theirs) && (base === undefined || isFields(base))) return joinFields(base ?? {}, mine, theirs);
  if (Array.isArray(mine) && Array.isArray(theirs) && Array.isArray(base)) return joinLists(base, mine, theirs, field);
  throw new Clash();
}

/** How often `text` appears as a whole value or field name in `copy`. */
const mentions = (copy: Fields, text: string) => JSON.stringify(copy).split(JSON.stringify(text)).length - 1;

/**
 * Did one device drop (or rename) a student or topic that the other device
 * went on using? Those new records would sit under a name no list shows.
 */
function leavesRecordsBehind(base: Fields, side: Fields, joined: Fields): boolean {
  const listed = (copy: Fields) => [
    ...(Array.isArray(copy.students) ? copy.students.filter((x) => typeof x === "string") : []),
    ...(Array.isArray(copy.topics) ? copy.topics.flatMap((x) => idOf(x) ?? []) : []),
  ];
  const before = new Set(listed(base));
  const after = new Set(listed(side));
  const added = [...after].some((x) => !before.has(x));
  return [...before].some((x) => {
    if (after.has(x) || mentions(joined, x) <= mentions(side, x)) return false;
    // A daily check keeps a removed student's history on purpose, so more of it is fine.
    const onlyRemoved = !added && mentions(side, x) === mentions(base, x) - 1;
    return !(onlyRemoved && isFields(side.days));
  });
}

/** Balances are the sum of the history; take them out of the join and add them up again after. */
function withoutBalances(copy: Fields): Fields | null {
  if (!Array.isArray(copy.txns)) return copy;
  const { balances, ...rest } = copy;
  const sums = balancesFor((copy.students ?? []) as string[], copy.txns as Txn[]);
  // Older data: each device turns the unexplained money into an opening line of its own.
  return balances === undefined || sameJson(balances, sums) ? rest : null;
}

/**
 * One record out of `mine` and `theirs`, both made from `base`; null when it
 * cannot be done without a choice.
 */
export function joinCopies(base: unknown, mine: unknown, theirs: unknown): Fields | null {
  if (!isFields(base) || !isFields(mine) || !isFields(theirs)) return null;
  const [b, m, t] = [base, mine, theirs].map(withoutBalances);
  if (!b || !m || !t) return null;
  try {
    const joined = joinFields(b, m, t);
    if (leavesRecordsBehind(b, m, joined) || leavesRecordsBehind(b, t, joined)) return null;
    if (Array.isArray(joined.txns)) {
      const txns = joined.txns as Txn[];
      const everyone = [...new Set(txns.map((x) => x.name))];
      if (balancesFor(everyone, txns).some((sum) => sum < 0)) return null;
      joined.balances = balancesFor((joined.students ?? []) as string[], txns);
    }
    return joined;
  } catch (e) {
    if (e instanceof Clash) return null;
    throw e;
  }
}
