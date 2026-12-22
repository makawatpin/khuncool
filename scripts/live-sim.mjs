// A classroom of pretend phones for one open live room.
//   node scripts/live-sim.mjs --url http://localhost:3000 --code 123456 --players 40 [--drop 5] [--no-realtime] [--minutes 10]
// The teacher opens the room and runs the game by hand. Ends when the game
// finishes; exits 1 on any unexpected error. --drop N: that many phones go
// silent for 60 s after their first answer, then return with the same token.
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";

const { values: o } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:3000" },
    code: { type: "string" },
    players: { type: "string", default: "40" },
    drop: { type: "string", default: "0" },
    minutes: { type: "string", default: "10" },
    "no-realtime": { type: "boolean", default: false },
  },
});
if (!/^\d{6}$/.test(o.code ?? "")) {
  console.error("ใส่รหัสห้อง 6 หลัก เช่น --code 123456");
  process.exit(1);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = Date.now() + Number(o.minutes) * 60_000;
const times = { join: [], state: [], answer: [], match: [] };
const errors = new Map();
// Right request, wrong moment: a person tapping at the buzzer gets these too.
const LATE = new Set(["late", "bad_phase", "already", "used"]);
let refused = 0;
let subscribed = 0;
let finished = 0;

const useRealtime = !o["no-realtime"];
if (useRealtime) process.loadEnvFile(".env.local");

async function send(kind, headers, body) {
  const started = performance.now();
  let status = 0;
  let data = { error: "no reply" };
  try {
    const res = await fetch(`${o.url}/api/live/play/${kind}`, { method: body ? "POST" : "GET", headers, body: body && JSON.stringify(body) });
    status = res.status;
    data = await res.json();
  } catch {}
  times[kind].push(performance.now() - started);
  if (status === 200) return data;
  if (LATE.has(data.error)) refused++;
  else errors.set(`${kind} ${status} ${data.error}`, (errors.get(`${kind} ${status} ${data.error}`) ?? 0) + 1);
  return null;
}

async function phone(n) {
  await sleep(Math.random() * 5000);
  const joined = await send("join", {}, { code: o.code, name: `ทดสอบ ${n}` });
  if (!joined) return;
  const headers = { "x-live-player": joined.playerId, "x-live-token": joined.token };
  let poked = true;
  let live = false;
  let client;
  if (useRealtime) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    await client.realtime.setAuth();
    client
      .channel(joined.state.roomTopic, { config: { private: true } })
      .on("broadcast", { event: "changed" }, () => (poked = true))
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && !live) subscribed++;
        live = status === "SUBSCRIBED";
      });
  }
  let toDrop = n <= Number(o.drop);
  let last = 0;
  while (Date.now() < until) {
    if (poked || Date.now() - last > (live ? 20_000 : 3000)) {
      poked = false;
      last = Date.now();
      await sleep(Math.random() * 300);
      const s = await send("state", headers);
      if (s?.phase === "finished") {
        finished++;
        break;
      }
      if (s?.phase === "question" && s.question.picked === null) {
        await sleep(500 + Math.random() * 6000);
        await send("answer", headers, { question: s.question.index, choice: Math.floor(Math.random() * s.question.choiceCount) });
        if (toDrop) {
          toDrop = false;
          await sleep(60_000);
          poked = true;
        }
      } else if (s?.phase === "playing" && s.matching) {
        await sleep(Math.max(0, s.startedAt - s.serverNow));
        const done = new Set(s.matching.matched.map(([left]) => left));
        for (const round of s.matching.rounds) {
          const found = new Set(s.matching.matched.map(([, right]) => right));
          for (const { id: left } of round.left.filter((c) => !done.has(c.id))) {
            // The phone does not know the answer, so it tries cards until one fits.
            for (const { id: right } of round.right.filter((c) => !found.has(c.id))) {
              await sleep(1000 + Math.random() * 1500);
              const r = await send("match", headers, { playNo: s.playNo, attempt: crypto.randomUUID(), left, right });
              if (toDrop) {
                toDrop = false;
                await sleep(60_000);
              }
              if (r?.correct) {
                found.add(right);
                break;
              }
              if (!r) break;
            }
          }
        }
        if (done.size < s.matching.total) poked = true;
      }
    }
    await sleep(100);
  }
  await client?.removeAllChannels();
}

const players = Number(o.players);
console.log(`${players} เครื่องกำลังเข้าห้อง ${o.code} ให้ครูกดเริ่มเมื่อเข้าครบ`);
await Promise.all(Array.from({ length: players }, (_, i) => phone(i + 1)));

for (const [kind, list] of Object.entries(times)) {
  if (!list.length) continue;
  list.sort((a, b) => a - b);
  const p = (q) => Math.round(list[Math.min(list.length - 1, Math.floor(list.length * q))]);
  console.log(`${kind.padEnd(7)} ${list.length} ครั้ง  p50 ${p(0.5)} ms  p95 ${p(0.95)} ms`);
}
console.log(`เล่นจนจบ ${finished}/${players}  ช้ากว่าเวลา ${refused}  ต่อ Realtime ได้ ${useRealtime ? `${subscribed}/${players}` : "ไม่ได้ใช้"}`);
for (const [what, count] of errors) console.log(`ผิดพลาด: ${what} x${count}`);
process.exit(errors.size || finished < players ? 1 : 0);
