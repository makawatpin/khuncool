-- ตรวจผลหลังรันไฟล์ติดตั้งห้องเกมสด อ่านอย่างเดียว ไม่แก้อะไร
-- ข้อ 1 ถึง 6 ต้องขึ้น ผ่าน ทุกแถว ข้อ 7 เป็นข้อมูลให้ดู
with t(name) as (values ('kc_live_rooms'), ('kc_live_players'), ('kc_live_answers'), ('kc_live_matches')),
f as (
  select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname like 'kc\_live\_%'
),
r(role) as (values ('anon'), ('authenticated'))
select '1 ตารางครบ 4' as item,
  case when (select count(*) from t where to_regclass('public.' || name) is not null) = 4 then 'ผ่าน' else 'ไม่ผ่าน' end as result
union all
select '2 ฟังก์ชันครบ 16', case when (select count(*) from f) = 16 then 'ผ่าน' else 'ไม่ผ่าน' end
union all
select '3 ตารางเปิด RLS ครบ', case when (
  select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname in (select name from t) and c.relrowsecurity) = 4 then 'ผ่าน' else 'ไม่ผ่าน' end
union all
select '4 คนนอกแตะตารางและฟังก์ชันไม่ได้', case when
  not exists (select 1 from t, r where has_table_privilege(r.role, 'public.' || t.name, 'select, insert, update, delete'))
  and not exists (select 1 from f, r where f.proname <> 'kc_live_topic_open' and has_function_privilege(r.role, f.oid, 'execute'))
  then 'ผ่าน' else 'ไม่ผ่าน' end
union all
select '5 สิทธิ์ฟังห้องสด', case when exists (
  select 1 from pg_policies where schemaname = 'realtime' and tablename = 'messages' and policyname = 'listen to open live rooms')
  then 'ผ่าน' else 'ไม่ผ่าน' end
union all
select '6 งานลบห้องเก่าทุกชั่วโมง', case when (select count(*) from cron.job where jobname = 'kc-live-purge' and active) = 1
  then 'ผ่าน' else 'ไม่ผ่าน' end
union all
select '7 กติกา Realtime อื่นที่มีอยู่', coalesce((
  select string_agg(policyname, ', ') from pg_policies
  where schemaname = 'realtime' and tablename = 'messages' and policyname <> 'listen to open live rooms'), 'ไม่มี')
order by 1;
