-- ห้องเกมสด: a teacher opens a room, students join with a 6-digit code.
-- Design: docs/superpowers/specs/2026-12-22-live-room-design.md
--
-- No student name is stored here, on purpose. A name travels from the phone
-- through an API route to the teacher's private Realtime channel and is kept
-- only in those two browsers. Do not add one, and do not send one with
-- realtime.send(), which keeps messages for 3 days.
--
-- Clients never touch these tables. Every read and write goes through
-- /api/live/* with the service-role key, and every write is one function
-- below, so 40 phones answering at once cannot interleave.

create table public.kc_live_rooms (
  id             uuid primary key default gen_random_uuid(),
  code           text not null check (code ~ '^[0-9]{6}$'),
  owner_id       uuid not null references auth.users (id) on delete cascade,
  title          text not null default '',
  game           text not null check (game in ('quiz', 'matching')),
  phase          text not null default 'lobby'
                 check (phase in ('lobby', 'question', 'reveal', 'playing', 'finished', 'closed')),
  locked         boolean not null default false,
  content        jsonb not null,
  settings       jsonb not null,
  question_index integer not null default 0,
  started_at     timestamptz,
  deadline       timestamptz,
  room_topic     text not null unique,
  host_topic     text not null unique,
  reserved_seats integer not null check (reserved_seats between 1 and 50),
  play_no        integer not null default 1,
  version        integer not null default 1,
  host_seen_at   timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  closed_at      timestamptz
);

-- A code points at one room while that room is open, and is free afterwards.
create unique index kc_live_rooms_open_code_idx on public.kc_live_rooms (code) where phase <> 'closed';
create unique index kc_live_rooms_open_owner_idx on public.kc_live_rooms (owner_id) where phase <> 'closed';
create index kc_live_rooms_owner_idx on public.kc_live_rooms (owner_id);

create table public.kc_live_players (
  id           uuid primary key default gen_random_uuid(),
  room_id      uuid not null references public.kc_live_rooms (id) on delete cascade,
  seat         integer not null,
  token_hash   text not null,
  score        integer not null default 0,
  finished_at  timestamptz,
  last_seen_at timestamptz not null default now(),
  removed      boolean not null default false,
  unique (room_id, seat)
);

create table public.kc_live_answers (
  room_id        uuid not null references public.kc_live_rooms (id) on delete cascade,
  player_id      uuid not null references public.kc_live_players (id) on delete cascade,
  play_no        integer not null,
  question_index integer not null,
  choice         integer not null,
  correct        boolean not null,
  points         integer not null,
  primary key (player_id, play_no, question_index)
);
create index kc_live_answers_room_idx on public.kc_live_answers (room_id, play_no);

create table public.kc_live_matches (
  room_id    uuid not null references public.kc_live_rooms (id) on delete cascade,
  player_id  uuid not null references public.kc_live_players (id) on delete cascade,
  play_no    integer not null,
  -- Chosen by the phone, so a tap sent twice over a bad network counts once.
  attempt_id uuid not null,
  left_card  text not null,
  right_card text not null,
  correct    boolean not null,
  primary key (player_id, attempt_id)
);
create index kc_live_matches_room_idx on public.kc_live_matches (room_id, play_no);

alter table public.kc_live_rooms enable row level security;
alter table public.kc_live_players enable row level security;
alter table public.kc_live_answers enable row level security;
alter table public.kc_live_matches enable row level security;

revoke all on table public.kc_live_rooms, public.kc_live_players, public.kc_live_answers, public.kc_live_matches
  from anon, authenticated;
grant select, insert, update, delete
  on table public.kc_live_rooms, public.kc_live_players, public.kc_live_answers, public.kc_live_matches
  to service_role;

-- Open, and not abandoned: 30 minutes without the teacher or 3 hours in all
-- ends a room even when nobody pressed "ปิดห้อง".
create function public.kc_live_is_open(r public.kc_live_rooms)
returns boolean language sql stable set search_path = '' as $$
  select r.phase <> 'closed'
    and r.host_seen_at > now() - interval '30 minutes'
    and r.created_at > now() - interval '3 hours';
$$;

create function public.kc_live_online_count(p_room uuid)
returns integer language sql stable set search_path = '' as $$
  select count(*)::int from public.kc_live_players
  where room_id = p_room and not removed and last_seen_at > now() - interval '45 seconds';
$$;

-- Devices a room takes from the shared limit: the teacher's screen plus the
-- booking (or the real number, once higher). When the teacher's screen has
-- been gone for 3 minutes, only the phones still there.
create function public.kc_live_room_seats(r public.kc_live_rooms)
returns integer language sql stable set search_path = '' as $$
  select case
    when not public.kc_live_is_open(r) then 0
    when r.host_seen_at > now() - interval '3 minutes'
      then 1 + greatest(r.reserved_seats, public.kc_live_online_count(r.id))
    else public.kc_live_online_count(r.id)
  end;
$$;

create function public.kc_live_used_seats()
returns integer language sql stable set search_path = '' as $$
  select coalesce(sum(public.kc_live_room_seats(r)), 0)::int
  from public.kc_live_rooms as r where r.phase <> 'closed';
$$;

create function public.kc_live_open(
  p_owner uuid, p_code text, p_game text, p_title text, p_content jsonb, p_settings jsonb,
  p_reserved integer, p_room_topic text, p_host_topic text, p_capacity integer, p_replace boolean
)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_old public.kc_live_rooms;
  v_left integer;
  v_id uuid;
begin
  -- Openings take turns, so two teachers cannot both book the last seats.
  perform pg_advisory_xact_lock(hashtext('kc_live_open'));

  update public.kc_live_rooms as r set phase = 'closed', closed_at = now(), version = r.version + 1
  where r.phase <> 'closed' and not public.kc_live_is_open(r);

  select * into v_old from public.kc_live_rooms where owner_id = p_owner and phase <> 'closed' for update;
  if found and not p_replace then
    return jsonb_build_object('error', 'has_open_room', 'room_id', v_old.id);
  end if;

  if exists (select 1 from public.kc_live_rooms where code = p_code and phase <> 'closed') then
    return jsonb_build_object('error', 'code_taken');
  end if;

  -- The room being replaced gives its seats back; check before closing it.
  v_left := p_capacity - public.kc_live_used_seats() - 1;
  if v_old.id is not null then
    v_left := v_left + public.kc_live_room_seats(v_old);
  end if;
  if v_left < p_reserved then
    return jsonb_build_object('error', 'no_space', 'left', greatest(v_left, 0));
  end if;

  if v_old.id is not null then
    update public.kc_live_rooms set phase = 'closed', closed_at = now(), version = version + 1 where id = v_old.id;
  end if;

  insert into public.kc_live_rooms
    (owner_id, code, game, title, content, settings, reserved_seats, room_topic, host_topic)
  values (p_owner, p_code, p_game, p_title, p_content, p_settings, p_reserved, p_room_topic, p_host_topic)
  returning id into v_id;
  return jsonb_build_object('room_id', v_id);
end;
$$;

-- One teacher command. `p_version` is the version the teacher's screen was
-- showing: a second click or a second tab arrives with an old one and does
-- nothing.
create function public.kc_live_command(
  p_owner uuid, p_room uuid, p_version integer, p_command text, p_player uuid
)
returns jsonb language plpgsql set search_path = '' as $$
declare
  r public.kc_live_rooms;
begin
  select * into r from public.kc_live_rooms where id = p_room and owner_id = p_owner for update;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if not public.kc_live_is_open(r) then return jsonb_build_object('error', 'closed'); end if;
  if r.version <> p_version then return jsonb_build_object('error', 'stale'); end if;

  case p_command
    when 'start' then
      if r.phase <> 'lobby' then return jsonb_build_object('error', 'bad_phase'); end if;
      if public.kc_live_online_count(r.id) = 0 then return jsonb_build_object('error', 'empty'); end if;
      r.question_index := 0;
      if r.game = 'quiz' then
        r.phase := 'question';
        r.started_at := now();
        r.deadline := r.started_at + make_interval(secs => (r.settings ->> 'seconds')::int);
      else
        -- Three seconds for the 3-2-1 every phone shows together.
        r.phase := 'playing';
        r.started_at := now() + interval '3 seconds';
        r.deadline := r.started_at + make_interval(mins => (r.settings ->> 'minutes')::int);
      end if;
    when 'reveal' then
      if r.phase <> 'question' then return jsonb_build_object('error', 'bad_phase'); end if;
      r.phase := 'reveal';
    when 'next' then
      if r.phase <> 'reveal' then return jsonb_build_object('error', 'bad_phase'); end if;
      if r.question_index + 1 >= jsonb_array_length(r.content -> 'questions') then
        r.phase := 'finished';
      else
        r.phase := 'question';
        r.question_index := r.question_index + 1;
        r.started_at := now();
        r.deadline := r.started_at + make_interval(secs => (r.settings ->> 'seconds')::int);
      end if;
    when 'finish' then
      if r.phase not in ('question', 'reveal', 'playing') then return jsonb_build_object('error', 'bad_phase'); end if;
      r.phase := 'finished';
    when 'replay' then
      if r.phase <> 'finished' then return jsonb_build_object('error', 'bad_phase'); end if;
      r.phase := 'lobby';
      r.play_no := r.play_no + 1;
      r.question_index := 0;
      r.started_at := null;
      r.deadline := null;
      update public.kc_live_players set score = 0, finished_at = null where room_id = r.id;
    when 'lock' then r.locked := true;
    when 'unlock' then r.locked := false;
    when 'kick' then
      update public.kc_live_players set removed = true where id = p_player and room_id = r.id;
    when 'close' then
      r.phase := 'closed';
      r.closed_at := now();
    else return jsonb_build_object('error', 'bad_command');
  end case;

  update public.kc_live_rooms set
    phase = r.phase, locked = r.locked, question_index = r.question_index, started_at = r.started_at,
    deadline = r.deadline, play_no = r.play_no, closed_at = r.closed_at, host_seen_at = now(), version = r.version + 1
  where id = r.id;
  return jsonb_build_object('version', r.version + 1, 'phase', r.phase);
end;
$$;

-- The teacher's open room, or null. Asking for it also says "I am here".
create function public.kc_live_touch_host(p_owner uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_room jsonb;
begin
  update public.kc_live_rooms as r set host_seen_at = now()
  where r.owner_id = p_owner and public.kc_live_is_open(r)
  returning to_jsonb(r) into v_room;
  return v_room;
end;
$$;

-- Used by the Realtime policy below, so it runs as its owner: the browser's
-- role cannot read the rooms table. Topics are long random strings, so
-- knowing one is what proves membership.
create function public.kc_live_topic_open(p_topic text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.kc_live_rooms as r
    where (r.room_topic = p_topic or r.host_topic = p_topic) and public.kc_live_is_open(r)
  );
$$;

-- Everything about a room is gone within a day (scheduled hourly).
create function public.kc_live_purge()
returns integer language plpgsql set search_path = '' as $$
declare
  v_count integer;
begin
  delete from public.kc_live_rooms
  where closed_at < now() - interval '1 hour' or created_at < now() - interval '12 hours';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Browsers may listen to an open room's channels. There is no insert policy,
-- so only the server can send.
create policy "listen to open live rooms"
  on realtime.messages for select
  to anon, authenticated
  using (extension = 'broadcast' and public.kc_live_topic_open((select realtime.topic())));

revoke all on function
  public.kc_live_is_open(public.kc_live_rooms),
  public.kc_live_online_count(uuid),
  public.kc_live_room_seats(public.kc_live_rooms),
  public.kc_live_used_seats(),
  public.kc_live_open(uuid, text, text, text, jsonb, jsonb, integer, text, text, integer, boolean),
  public.kc_live_command(uuid, uuid, integer, text, uuid),
  public.kc_live_touch_host(uuid),
  public.kc_live_topic_open(text),
  public.kc_live_purge()
from public, anon, authenticated;

grant execute on function
  public.kc_live_is_open(public.kc_live_rooms),
  public.kc_live_online_count(uuid),
  public.kc_live_room_seats(public.kc_live_rooms),
  public.kc_live_used_seats(),
  public.kc_live_open(uuid, text, text, text, jsonb, jsonb, integer, text, text, integer, boolean),
  public.kc_live_command(uuid, uuid, integer, text, uuid),
  public.kc_live_touch_host(uuid),
  public.kc_live_purge()
to service_role;

grant execute on function public.kc_live_topic_open(text) to anon, authenticated, service_role;
