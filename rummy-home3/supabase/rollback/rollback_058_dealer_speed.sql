-- Rollback 058: round_players is 057's body again. The answers are the same either way (058 changed how the
-- round is found, not who played it); only the cost comes back: the lookup reads the whole game's scores once
-- per seat, about 200 ms a call in a 20-player × 500-round game. Nothing else was touched by 058, so nothing
-- else is put back. Safe to run twice.

-- ---------- round_players (057) ----------
-- Who played live round p_round, in seat order.
create or replace function public.round_players(p_game_id uuid, p_round integer)
returns uuid[]
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(array_agg(gp.profile_id order by gp.player_order), '{}'::uuid[])
    from public.game_players gp
   where gp.game_id = p_game_id and gp.role <> 'spectator' and coalesce(gp.seated, true) and gp.player_order < 900
     and exists (select 1 from public.scores s join public.rounds r on r.id = s.round_id
                  where s.game_id = p_game_id and s.profile_id = gp.profile_id and s.score_type <> 'expense'
                    and r.undone_at is null and r.round_number = p_round)
     and not (coalesce(gp.reentered_round, 0) > p_round and gp.entries = 1);
$$;
revoke all on function public.round_players(uuid, integer) from public, anon, authenticated;
