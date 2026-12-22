-- ห้องเกมสด: one database call per phone request instead of two or more.
-- A whole class asks at the same moment, and the Free plan serves about 50
-- calls a second. Adds two functions; run after 20261222100000_create_kc_live.sql.

-- Everything a phone's screen needs: who it is, its room, and the rows.
create function public.kc_live_look(p_player uuid, p_token_hash text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_who jsonb := public.kc_live_player(p_player, p_token_hash);
begin
  if v_who ? 'error' then return v_who; end if;
  return v_who || public.kc_live_rows((v_who -> 'room' ->> 'id')::uuid, (v_who -> 'room' ->> 'play_no')::integer, p_player);
end;
$$;

-- One tapped pair. The verdict comes from the room's own content: each pair
-- lists the right-hand cards it accepts, decided when the room was opened.
create function public.kc_live_tap(
  p_player uuid, p_token_hash text, p_play_no integer, p_attempt uuid, p_left text, p_right text
)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_content jsonb;
  v_correct boolean;
  v_total integer;
begin
  select r.content into v_content
  from public.kc_live_players as p join public.kc_live_rooms as r on r.id = p.room_id
  where p.id = p_player and p.token_hash = p_token_hash;
  if not found then return jsonb_build_object('error', 'bad_token'); end if;
  if v_content ->> 'game' <> 'matching' then return jsonb_build_object('error', 'bad_phase'); end if;

  select coalesce(x.pair -> 'accepts' ? p_right, x.pair ->> 'right' = p_right) into v_correct
  from jsonb_array_elements(v_content -> 'rounds') as d(round), jsonb_array_elements(d.round) as x(pair)
  where x.pair ->> 'left' = p_left
    and exists (select 1 from jsonb_array_elements(d.round) as y(pair) where y.pair ->> 'right' = p_right);
  if not found then return jsonb_build_object('error', 'invalid'); end if;

  select sum(jsonb_array_length(d.round)) into v_total from jsonb_array_elements(v_content -> 'rounds') as d(round);
  return public.kc_live_match(p_player, p_token_hash, p_play_no, p_attempt, p_left, p_right, v_correct, v_total);
end;
$$;

revoke all on function
  public.kc_live_look(uuid, text),
  public.kc_live_tap(uuid, text, integer, uuid, text, text)
from public, anon, authenticated;

grant execute on function
  public.kc_live_look(uuid, text),
  public.kc_live_tap(uuid, text, integer, uuid, text, text)
to service_role;
