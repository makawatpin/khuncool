-- ถอนห้องเกมสดออกทั้งหมด ใช้เมื่อต้องการยกเลิกเท่านั้น
-- ลบเฉพาะของที่ไฟล์ติดตั้งสร้างไว้ ห้องสดที่เปิดอยู่และคะแนนในห้องจะหายถาวร
select cron.unschedule(jobid) from cron.job where jobname = 'kc-live-purge';
begin;
drop policy if exists "listen to open live rooms" on realtime.messages;
drop function if exists
  public.kc_live_look(uuid, text), public.kc_live_tap(uuid, text, integer, uuid, text, text),
  public.kc_live_purge(), public.kc_live_topic_open(text), public.kc_live_rows(uuid, integer, uuid),
  public.kc_live_match(uuid, text, integer, uuid, text, text, boolean, integer),
  public.kc_live_answer(uuid, text, integer, integer), public.kc_live_player(uuid, text),
  public.kc_live_join(text, text), public.kc_live_touch_host(uuid),
  public.kc_live_command(uuid, uuid, integer, text, uuid),
  public.kc_live_open(uuid, text, text, text, jsonb, jsonb, integer, text, text, integer, boolean),
  public.kc_live_used_seats(), public.kc_live_room_seats(public.kc_live_rooms),
  public.kc_live_online_count(uuid), public.kc_live_is_open(public.kc_live_rooms);
drop table if exists public.kc_live_matches, public.kc_live_answers, public.kc_live_players, public.kc_live_rooms;
commit;
