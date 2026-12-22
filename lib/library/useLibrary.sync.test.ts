import { createElement } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EMPTY_LIBRARY, LIBRARY_STORAGE_KEY } from "./storage";
import type { LibraryStore } from "./types";
import { useLibrary } from "./useLibrary";

/* The real hooks against a pretend account, one browser at a time. */

const cloud = vi.hoisted(() => ({
  user: { id: "u1" } as null | { id: string },
  row: null as null | { data: Record<string, unknown>; updated_at: string },
  delay: 50,
  failReads: 0,
  writes: 0,
}));

vi.mock("@/lib/auth/AuthProvider", () => ({ useAuth: () => ({ ready: true, user: cloud.user }) }));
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
        cloud.row = structuredClone(row);
        cloud.writes++;
        return { error: null };
      },
    }),
  }),
}));

const T0 = Date.parse("2026-12-20T00:00:00Z");
const lib = (...ids: string[]): LibraryStore => ({
  ...EMPTY_LIBRARY,
  sets: ids.map((id) => ({
    id, name: id, labelA: "a", labelB: "b", items: [{ id: `i-${id}`, a: "q", b: "" }],
    createdAt: 1, updatedAt: 1, templateConfig: {},
  })),
});
const account = (store: LibraryStore, at = T0) => ({
  updated_at: new Date(at).toISOString(),
  data: { library: store, attendance: { keep: 1 }, __updatedAt: { library: new Date(at).toISOString() } },
});
const idsOf = (store: LibraryStore) => store.sets.map((s) => s.id).sort();
const inAccount = () => idsOf(cloud.row!.data.library as LibraryStore);
const onDevice = () => idsOf(JSON.parse(slots.get(LIBRARY_STORAGE_KEY)!));

let slots: Map<string, string>;
let api: ReturnType<typeof useLibrary>;
let root: Root;
let confirm: ReturnType<typeof vi.fn>;

async function pass(ms: number) {
  for (let left = ms; left > 0; left -= 50) {
    await vi.advanceTimersByTimeAsync(50);
    for (let i = 0; i < 4; i++) await new Promise((done) => setImmediate(done));
  }
}

async function open() {
  const nothing = () => {};
  const doc = { nodeType: 9, addEventListener: nothing, removeEventListener: nothing, activeElement: null, defaultView: globalThis };
  const box = { nodeType: 1, tagName: "DIV", namespaceURI: "http://www.w3.org/1999/xhtml", ownerDocument: doc, addEventListener: nothing, removeEventListener: nothing };
  root = createRoot(box as unknown as HTMLElement);
  function Page() {
    const library = useLibrary();
    api = library;
    return null;
  }
  root.render(createElement(Page));
  await pass(50);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: T0 + 86_400_000 });
  slots = new Map();
  confirm = vi.fn(() => true);
  Object.assign(cloud, { user: { id: "u1" }, row: null, delay: 50, failReads: 0, writes: 0 });
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", { activeElement: null, addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("HTMLIFrameElement", class {});
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("removeEventListener", () => {});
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

const create = () => api.createSet({ name: "new", items: [{ id: "x", a: "new", b: "" }] })!;

it("a set made before a slow first pull joins the account's", async () => {
  cloud.row = account(lib("c1", "c2"));
  cloud.delay = 2500;
  await open();
  const id = create();
  await pass(9000);
  expect(inAccount()).toEqual(["c1", "c2", id].sort());
  expect(onDevice()).toEqual(["c1", "c2", id].sort());
  expect(confirm).not.toHaveBeenCalled();
});

it("an edit after a failed pull keeps the account's other sets", async () => {
  cloud.row = account(lib("c1", "c2"));
  slots.set(LIBRARY_STORAGE_KEY, JSON.stringify(lib("c1")));
  cloud.failReads = 2;
  await open();
  await pass(200);
  api.updateSet("c1", { name: "renamed" });
  await pass(2500);
  expect(inAccount()).toEqual(["c1", "c2"]);
  expect((cloud.row!.data.library as LibraryStore).sets.find((s) => s.id === "c1")!.name).toBe("renamed");
});

it("an edit in a tab left open keeps sets added on another device", async () => {
  cloud.row = account(lib("c1"));
  await open();
  await pass(400);
  cloud.row = account(lib("c1", "home1"), T0 + 2 * 86_400_000);
  api.updateSet("c1", { name: "renamed" });
  await pass(3000);
  expect(inAccount()).toEqual(["c1", "home1"]);
  expect(onDevice()).toEqual(["c1", "home1"]);
  const writes = cloud.writes;
  await pass(4000);
  expect(cloud.writes).toBe(writes);
});

it("a set deleted here is deleted in the account and stays so", async () => {
  cloud.row = account(lib("c1", "c2"));
  await open();
  await pass(400);
  api.removeSet("c1");
  await pass(3000);
  expect(inAccount()).toEqual(["c2"]);
  expect(onDevice()).toEqual(["c2"]);
});

it("a guest's sets join the account on sign-in, without a question", async () => {
  cloud.row = account(lib("c1"));
  slots.set(LIBRARY_STORAGE_KEY, JSON.stringify(lib("guest1")));
  slots.set("khuncool.__dirty.library", "1");
  await open();
  await pass(3000);
  expect(inAccount()).toEqual(["c1", "guest1"]);
  expect(onDevice()).toEqual(["c1", "guest1"]);
  expect(confirm).not.toHaveBeenCalled();
  expect(slots.has("khuncool.__dirty.library")).toBe(false);
});

it("a broken copy on this device is restored from the account", async () => {
  cloud.row = account(lib("c1", "c2"));
  slots.set(LIBRARY_STORAGE_KEY, "{oops");
  slots.set("khuncool.__syncedAt.library", String(T0));
  await open();
  await pass(400);
  expect(idsOf(api.store)).toEqual(["c1", "c2"]);
  expect(slots.get(`${LIBRARY_STORAGE_KEY}.corrupt`)).toBe("{oops");
  expect(cloud.writes).toBe(0);
});

it("a failed read while saving never wipes the other apps' data", async () => {
  cloud.row = account(lib("c1"));
  await open();
  await pass(400);
  cloud.failReads = 1;
  api.updateSet("c1", { name: "renamed" });
  await pass(2500);
  expect(cloud.row!.data.attendance).toEqual({ keep: 1 });
  expect(api.cloudStatus).toBe("error");
  expect(slots.get("khuncool.__dirty.library")).toBe("1");
});

it("opening a page writes nothing to the account", async () => {
  cloud.row = account(lib("c1"));
  await open();
  await pass(3000);
  expect(cloud.writes).toBe(0);
});

it("a new device waits for the account before saying there are no sets", async () => {
  cloud.row = account(lib("c1"));
  cloud.delay = 1000;
  await open();
  await pass(100);
  expect([api.hydrated, api.checking]).toEqual([false, true]);
  await pass(1200);
  expect([api.hydrated, api.checking, idsOf(api.store)]).toEqual([true, false, ["c1"]]);
});

it("sets already here show at once, and a stuck connection stops the wait", async () => {
  slots.set(LIBRARY_STORAGE_KEY, JSON.stringify(lib("c1")));
  cloud.delay = 60_000;
  await open();
  await pass(100);
  expect([api.hydrated, api.checking]).toEqual([true, true]);
  await pass(8200);
  expect(api.checking).toBe(false);
});

it("a guest never waits", async () => {
  cloud.user = null;
  await open();
  await pass(100);
  expect([api.hydrated, api.checking]).toEqual([true, false]);
});
