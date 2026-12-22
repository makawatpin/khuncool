import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { openLiveDb, seedRoom } from "@/test/liveDb";

const sql = (file: string) => readFileSync(path.resolve(import.meta.dirname, "../../supabase", file), "utf8");
// pg_cron is not in PGlite; the parts these files use are small enough to stand in.
const CRON = `
  create schema cron;
  create table cron.job (jobid bigint generated always as identity, jobname text unique, schedule text, command text, active boolean default true);
  create function cron.schedule(text, text, text) returns bigint language sql
    as $$ insert into cron.job (jobname, schedule, command) values ($1, $2, $3) returning jobid $$;
  create function cron.unschedule(bigint) returns boolean language sql as $$ delete from cron.job where jobid = $1 returning true $$;`;

it("the files the owner runs by hand install, check and undo the live rooms", async () => {
  const db = await openLiveDb();
  await db.exec(CRON);
  const results = async () => (await db.query<{ item: string; result: string }>(sql("live-room/check.sql"))).rows.map((r) => r.result);

  expect((await results())[5]).toBe("ไม่ผ่าน");
  await db.exec(sql("migrations/20261222100100_schedule_kc_live_purge.sql").replace(/create extension.*;/, ""));
  expect(await results()).toEqual(["ผ่าน", "ผ่าน", "ผ่าน", "ผ่าน", "ผ่าน", "ผ่าน", "ไม่มี"]);

  await db.exec("grant select on public.kc_live_players to anon");
  expect((await results())[3]).toBe("ไม่ผ่าน");

  await seedRoom(db);
  await db.exec(sql("live-room/rollback.sql"));
  const { rows } = await db.query(`
    select relname from pg_class where relname like 'kc\\_live%'
    union all select proname from pg_proc where proname like 'kc\\_live%'
    union all select policyname from pg_policies union all select jobname from cron.job`);
  expect(rows).toEqual([]);
}, 20_000);
