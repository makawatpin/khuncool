import { createElement, useEffect, useState } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SYNCED_LOCAL_KEYS } from "./cloudSyncPolicy";
import { useCloudSync } from "./useCloudSync";

/*
 * The real hook against a pretend account, one browser tab at a time, for the
 * apps that keep one record each (attendance, savings, homeroom, rosters…).
 */

type Data = Record<string, unknown>;

const cloud = vi.hoisted(() => ({
  user: { id: "u1" } as { id: string } | null,
  row: null as null | { data: Record<string, unknown>; updated_at: string },
  delay: 50,
  failReads: 0,
  writes: 0,
}));

vi.mock("@/lib/auth/AuthProvider", () => ({ useAuth: () => ({ user: cloud.user }) }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => {
            const fail = cloud.failReads > 0;
            if (fail) cloud.failReads--;
            const data = structuredClone(cloud.row);
            await new Promise((done) => setTimeout(done, cloud.delay));
            return fail ? { data: null, error: { message: "offline" } } : { data, error: null };
          },
        }),
      }),
      upsert: async (row: { data: Record<string, unknown>; updated_at: string }) => {
        await new Promise((done) => setTimeout(done, cloud.delay));
        cloud.row = structuredClone(row);
        cloud.writes++;
        return { error: null };
      },
    }),
  }),
}));

const T0 = Date.parse("2026-12-20T00:00:00Z");
const DAY = 86_400_000;
const NOW = T0 + DAY;

const iso = (at: number) => new Date(at).toISOString();
const account = (key: string, value: Data, at = T0) => ({
  updated_at: iso(at),
  data: { [key]: value, other: { keep: 1 }, __updatedAt: { [key]: iso(at) } },
});
/** Another device saves this app. */
const savedElsewhere = (key: string, value: Data, at = Date.now()) => {
  cloud.row = account(key, value, at);
};

let slots: Map<string, string>;
let root: Root;
let confirm: ReturnType<typeof vi.fn>;
let state: Data;
let status: string;
let edit: (change: (current: Data) => Data) => void;
let rerender: () => void;

const inAccount = (key: string) => cloud.row!.data[key] as Data;
const onDevice = (key: string) => {
  const value = JSON.parse(slots.get(SYNCED_LOCAL_KEYS[key])!);
  delete value.savedAt;
  return value as Data;
};
const isDirty = (key: string) => slots.has(`khuncool.__dirty.${key}`);
const backup = (key: string) => JSON.parse(slots.get(`khuncool.__backup.${key}`) ?? "null");
/** This device last synced `value` at `at`. */
const synced = (key: string, value: Data, at = T0) => {
  slots.set(SYNCED_LOCAL_KEYS[key], JSON.stringify({ ...value, savedAt: at }));
  slots.set(`khuncool.__syncedAt.${key}`, String(at));
};

async function render() {
  for (let i = 0; i < 4; i++) await new Promise((done) => setImmediate(done));
}

async function pass(ms: number) {
  for (let left = ms; left > 0; left -= 50) {
    await vi.advanceTimersByTimeAsync(50);
    await render();
  }
}

/** Loads, saves and pushes the way the class-record apps do. */
async function open(key: string, blank: Data = {}) {
  const nothing = () => {};
  const doc = { nodeType: 9, addEventListener: nothing, removeEventListener: nothing, activeElement: null, defaultView: globalThis };
  const box = { nodeType: 1, tagName: "DIV", namespaceURI: "http://www.w3.org/1999/xhtml", ownerDocument: doc, addEventListener: nothing, removeEventListener: nothing };
  root = createRoot(box as unknown as HTMLElement);
  const slot = SYNCED_LOCAL_KEYS[key];
  function App() {
    const [value, setValue] = useState<Data>(blank);
    const [edited, setEdited] = useState(false);
    const [hydrated, setHydrated] = useState(false);
    const sync = useCloudSync(key, value, { push: edited });
    useEffect(() => {
      const timer = setTimeout(() => {
        const saved = JSON.parse(slots.get(slot) ?? "null");
        if (saved) {
          delete saved.savedAt;
          setValue(saved);
        }
        setHydrated(true);
      }, 0);
      return () => clearTimeout(timer);
    }, [sync.pulled]);
    useEffect(() => {
      if (hydrated) slots.set(slot, JSON.stringify({ ...value, savedAt: Date.now() }));
    }, [value, hydrated]);
    useEffect(() => {
      state = value;
      status = sync.status;
      edit = (change) => {
        setEdited(true);
        setValue(change);
      };
    });
    return null;
  }
  rerender = () => root.render(createElement(App));
  rerender();
  // The page loads its saved data well before the account can answer.
  await render();
  await vi.advanceTimersByTimeAsync(1);
  await render();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: NOW });
  slots = new Map();
  confirm = vi.fn(() => true);
  Object.assign(cloud, { user: { id: "u1" }, row: null, delay: 50, failReads: 0, writes: 0 });
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", { activeElement: null, addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("HTMLIFrameElement", class {});
  vi.stubGlobal("confirm", confirm);
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => slots.get(k) ?? null,
    setItem: (k: string, v: string) => void slots.set(k, v),
    removeItem: (k: string) => void slots.delete(k),
  });
});

afterEach(async () => {
  root.unmount();
  await pass(50);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/* One class: Monday is recorded everywhere, then each device adds its own day. */
const monday = { "2026-12-14": { Ann: "present", Bee: "absent" } };
const home = { "2026-12-15": { Ann: "present", Bee: "present" } };
const school = { "2026-12-16": { Ann: "late", Bee: "present" } };
const check = (days: Data, more: Data = {}) => ({ students: ["Ann", "Bee"], room: "1/1", days, holidays: [], ...more });
const addSchoolDay = (s: Data) => ({ ...s, days: { ...(s.days as Data), ...school } });
const markMonday = (as: string) => (s: Data) => ({ ...s, days: { ...(s.days as Data), "2026-12-14": { Ann: as, Bee: "absent" } } });

describe("a tab left open while another device saves", () => {
  it.each(["attendance", "toothbrushing", "milk"])("%s keeps both devices' days", async (key) => {
    cloud.row = account(key, check(monday));
    await open(key);
    await pass(400);
    savedElsewhere(key, check({ ...monday, ...home }));
    edit(addSchoolDay);
    await pass(3000);
    expect(inAccount(key)).toEqual(check({ ...monday, ...home, ...school }));
    expect(onDevice(key)).toEqual(inAccount(key));
    expect(state).toEqual(inAccount(key));
    expect(confirm).not.toHaveBeenCalled();
    const { writes } = cloud;
    await pass(4000);
    expect(cloud.writes).toBe(writes);
    expect(isDirty(key)).toBe(false);
  });

  it("asks when both changed the same student's day, and keeps the account's on OK", async () => {
    cloud.row = account("attendance", check(monday));
    await open("attendance");
    await pass(400);
    const elsewhere = check({ "2026-12-14": { Ann: "sick", Bee: "absent" } });
    savedElsewhere("attendance", elsewhere);
    edit(markMonday("late"));
    await pass(3000);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(inAccount("attendance")).toEqual(elsewhere);
    expect(state).toEqual(elsewhere);
    expect(backup("attendance").days["2026-12-14"].Ann).toBe("late");
    expect(isDirty("attendance")).toBe(false);
    edit(addSchoolDay);
    await pass(3000);
    expect((inAccount("attendance").days as Data)["2026-12-16"]).toEqual(school["2026-12-16"]);
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("sends this device's copy on Cancel, asks once, and backs the account's up", async () => {
    confirm.mockReturnValue(false);
    cloud.row = account("attendance", check(monday));
    await open("attendance");
    await pass(400);
    savedElsewhere("attendance", check({ "2026-12-14": { Ann: "sick", Bee: "absent" } }));
    edit(markMonday("late"));
    await pass(6000);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(inAccount("attendance")).toEqual(check({ "2026-12-14": { Ann: "late", Bee: "absent" } }));
    expect(backup("attendance").days["2026-12-14"].Ann).toBe("sick");
    expect(isDirty("attendance")).toBe(false);
  });

  it("asks when the account's copy looks older than the one this tab knew", async () => {
    cloud.row = account("attendance", check(monday));
    await open("attendance");
    await pass(400);
    // A home computer whose clock runs behind.
    savedElsewhere("attendance", check({ ...monday, ...home }), T0 - DAY);
    edit(addSchoolDay);
    await pass(3000);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(inAccount("attendance")).toEqual(check({ ...monday, ...home }));
  });
});

it("an old tab closed before its edit was sent does not replace what a newer tab saved", async () => {
  cloud.row = account("attendance", check(monday));
  await open("attendance");
  await pass(400);
  // Another tab on this device saves, and moves the shared stamp.
  savedElsewhere("attendance", check({ ...monday, ...home }));
  synced("attendance", check({ ...monday, ...home }), Date.now());
  edit(addSchoolDay);
  await pass(100);
  root.unmount();
  await pass(50);
  await open("attendance");
  await pass(3000);
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(inAccount("attendance")).toEqual(check({ ...monday, ...home }));
  expect(backup("attendance")).toEqual(check({ ...monday, ...school }));
});

describe("the first pull fails, then an edit", () => {
  it("joins the edit to what the account gained since this device last synced", async () => {
    synced("attendance", check(monday));
    cloud.row = account("attendance", check({ ...monday, ...home }), T0 + 1000);
    cloud.failReads = 1;
    await open("attendance");
    await pass(200);
    expect(status).toBe("error");
    edit(addSchoolDay);
    await pass(3000);
    expect(inAccount("attendance")).toEqual(check({ ...monday, ...home, ...school }));
    expect(onDevice("attendance")).toEqual(inAccount("attendance"));
    expect(confirm).not.toHaveBeenCalled();
  });

  it("asks on a device that has never synced", async () => {
    cloud.row = account("attendance", check({ ...monday, ...home }));
    cloud.failReads = 1;
    await open("attendance", check({}));
    await pass(200);
    edit(addSchoolDay);
    await pass(3000);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(inAccount("attendance")).toEqual(check({ ...monday, ...home }));
    expect(state).toEqual(check({ ...monday, ...home }));
  });
});

describe("an edit made before a slow first pull finishes", () => {
  it("joins on a device that has synced before", async () => {
    synced("attendance", check(monday));
    cloud.row = account("attendance", check({ ...monday, ...home }), T0 + 1000);
    cloud.delay = 2500;
    await open("attendance");
    edit(addSchoolDay);
    await pass(12_000);
    expect(inAccount("attendance")).toEqual(check({ ...monday, ...home, ...school }));
    expect(state).toEqual(inAccount("attendance"));
    expect(confirm).not.toHaveBeenCalled();
    expect(isDirty("attendance")).toBe(false);
  });

  it("asks once on a new device, and writes nothing before the answer", async () => {
    cloud.row = account("attendance", check({ ...monday, ...home }));
    cloud.delay = 2500;
    await open("attendance", check({}));
    edit(addSchoolDay);
    await pass(12_000);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(cloud.writes).toBe(0);
    expect(state).toEqual(check({ ...monday, ...home }));
    expect(backup("attendance").days).toEqual(school);
  });

  it("still sends the edit when that pull then fails", async () => {
    synced("attendance", check(monday));
    cloud.row = account("attendance", check(monday));
    cloud.delay = 2500;
    cloud.failReads = 1;
    await open("attendance");
    edit(addSchoolDay);
    await pass(12_000);
    expect(inAccount("attendance")).toEqual(check({ ...monday, ...school }));
  });

  it("still pulls when the sign-in is reported twice", async () => {
    cloud.row = account("attendance", check(monday));
    cloud.delay = 500;
    await open("attendance");
    cloud.user = { id: "u1" };
    rerender();
    await pass(1500);
    expect(state).toEqual(check(monday));
    expect(status).toBe("synced");
  });
});

describe("no question when nothing newer is in the account", () => {
  /** Saved before per-app times: another app's save bumps the row's only time. */
  const oldRow = (value: Data, at: number) => ({ updated_at: iso(at), data: { attendance: value } });

  it("another app's save on an old row, then an edit", async () => {
    cloud.row = oldRow(check(monday), T0);
    await open("attendance");
    await pass(400);
    cloud.row = oldRow(check(monday), Date.now());
    edit(addSchoolDay);
    await pass(3000);
    expect(confirm).not.toHaveBeenCalled();
    expect(inAccount("attendance")).toEqual(check({ ...monday, ...school }));
  });

  it("another app's save on an old row, after a failed first pull", async () => {
    synced("attendance", check(monday));
    cloud.row = oldRow(check(monday), T0 + 5000);
    cloud.failReads = 1;
    await open("attendance");
    await pass(200);
    edit(markMonday("late"));
    await pass(3000);
    expect(confirm).not.toHaveBeenCalled();
    expect(inAccount("attendance")).toEqual(check({ "2026-12-14": { Ann: "late", Bee: "absent" } }));
  });

  it("several edits in a row from one device", async () => {
    cloud.row = account("attendance", check(monday));
    await open("attendance");
    await pass(400);
    for (const as of ["late", "sick", "present", "late"]) {
      edit(markMonday(as));
      await pass(1300);
    }
    await pass(3000);
    expect(confirm).not.toHaveBeenCalled();
    expect(inAccount("attendance")).toEqual(check({ "2026-12-14": { Ann: "late", Bee: "absent" } }));
    expect(cloud.row!.data.other).toEqual({ keep: 1 });
  });

  it("a first edit after a pull that changed nothing still reaches the account", async () => {
    synced("attendance", check(monday), T0 - 1000);
    cloud.row = oldRow(check(monday), T0);
    await open("attendance");
    await pass(400);
    edit(addSchoolDay);
    await pass(3000);
    expect(inAccount("attendance")).toEqual(check({ ...monday, ...school }));
  });
});

describe("edits made while a save is on its way", () => {
  it("are kept when that save brings in another device's work", async () => {
    cloud.row = account("attendance", check(monday));
    await open("attendance");
    await pass(400);
    cloud.delay = 600;
    savedElsewhere("attendance", check({ ...monday, ...home }));
    edit(addSchoolDay);
    await pass(1500);
    edit((s) => ({ ...s, room: "2/2" }));
    await pass(8000);
    expect(inAccount("attendance")).toEqual(check({ ...monday, ...home, ...school }, { room: "2/2" }));
    expect(state).toEqual(inAccount("attendance"));
    expect(confirm).not.toHaveBeenCalled();
  });

  it("are not undone by the older save arriving last", async () => {
    cloud.row = account("attendance", check(monday));
    await open("attendance");
    await pass(400);
    cloud.delay = 3000;
    edit(markMonday("late"));
    await pass(1500);
    cloud.delay = 50;
    edit(markMonday("sick"));
    await pass(10_000);
    expect(inAccount("attendance")).toEqual(check({ "2026-12-14": { Ann: "sick", Bee: "absent" } }));
    expect(isDirty("attendance")).toBe(false);
  });
});

/* What each of the other apps holds; `mine` and `theirs` are separate changes to `base`. */
const txn = (id: string, name: string, amt: number, type = "deposit") => ({ id, name, amt, type, ts: Number(id.slice(1)) });
const savings = (txns: ReturnType<typeof txn>[], balances: number[], lastTs: number) => ({ students: ["Ann", "Bee"], balances, txns, room: "1/1", lastTs });
const session = (id: string, more: Data = {}) => ({ id, date: `2026-12-1${id.slice(1)}`, checked: ["k1"], other: "", ...more });
const homeroom = (sessions: Data[]) => ({ school: "S", topics: [{ id: "k1", label: "a" }, { id: "k2", label: "b" }], sessions, plan: {}, students: ["Ann"] });
const room = (id: string, ...names: string[]) => ({ id, name: id, students: names.map((name) => ({ id: `${id}-${name}`, name })), createdAt: 1, updatedAt: 1 });
const rooms = (activeClassroomId: string, ...classrooms: Data[]) => ({ version: 1, activeClassroomId, classrooms });

describe.each([
  {
    key: "savings",
    base: savings([txn("t1", "Ann", 10)], [10, 0], 1),
    mine: savings([txn("t1", "Ann", 10), txn("t3", "Ann", 5)], [15, 0], 3),
    theirs: savings([txn("t1", "Ann", 10), txn("t2", "Ann", 20)], [30, 0], 2),
    joined: savings([txn("t1", "Ann", 10), txn("t2", "Ann", 20), txn("t3", "Ann", 5)], [35, 0], 3),
  },
  {
    key: "homeroom",
    base: homeroom([session("s1")]),
    mine: homeroom([session("s1", { other: "note" }), session("s3")]),
    theirs: homeroom([session("s1", { checked: ["k1", "k2"] }), session("s2")]),
    joined: homeroom([session("s1", { checked: ["k1", "k2"], other: "note" }), session("s2"), session("s3")]),
  },
  {
    key: "classrooms",
    base: rooms("a", room("a", "Ann"), room("b", "Bee")),
    mine: rooms("c", room("c", "Cat"), room("a", "Ann"), room("b", "Bee")),
    theirs: rooms("b", room("a", "Ann"), { ...room("b", "Bee", "Bob"), updatedAt: 2 }),
    joined: rooms("c", room("a", "Ann"), { ...room("b", "Bee", "Bob"), updatedAt: 2 }, room("c", "Cat")),
  },
  {
    key: "reportHeader",
    base: { school: "S", subtitle: "", logo: "" },
    mine: { school: "S", subtitle: "", logo: "L" },
    theirs: { school: "New", subtitle: "", logo: "" },
    joined: { school: "New", subtitle: "", logo: "L" },
  },
])("$key", ({ key, base, mine, theirs, joined }) => {
  it("tab left open: both devices' work is kept", async () => {
    cloud.row = account(key, base);
    await open(key);
    await pass(400);
    savedElsewhere(key, theirs);
    edit(() => mine);
    await pass(3000);
    expect(inAccount(key)).toEqual(joined);
    expect(state).toEqual(joined);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("failed first pull: both devices' work is kept", async () => {
    synced(key, base);
    savedElsewhere(key, theirs, T0 + 1000);
    cloud.failReads = 1;
    await open(key);
    await pass(200);
    edit(() => mine);
    await pass(3000);
    expect(inAccount(key)).toEqual(joined);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("slow first pull: both devices' work is kept", async () => {
    synced(key, base);
    savedElsewhere(key, theirs, T0 + 1000);
    cloud.delay = 2500;
    await open(key);
    edit(() => mine);
    await pass(12_000);
    expect(inAccount(key)).toEqual(joined);
    expect(confirm).not.toHaveBeenCalled();
  });
});
