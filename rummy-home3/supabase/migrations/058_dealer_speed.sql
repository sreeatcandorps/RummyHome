-- 058 — Dealer lookups fast again at 500 rounds. No rule change: the same dealers, first cards and seats as 057
-- (D142, D148), the same signatures, grants and security definer settings. One function body changes: round_players.
--
-- What was slow (nightly of Nov 30, the 20-player × 500-round pool of ci/volume/run-volume.mjs): add_seated_player
-- 1174 ms (31 ms before 057), save_round 603 ms, set_round_dealer 2481 ms, set_seating_order 830 ms. Every "who
-- deals" in 057 asks round_players who played a round, three times for each dealer it works out (round_first_card
-- once, dealer_after_first_card twice). 057's body asked, seat by seat, "is there a score of this game, joined to
-- its round, whose round is live and has this number": as the function runs it, that read every score of the game
-- once per seat and looked each one's round up by id (20 seats × 9,501 scores = 190,000 round lookups, about
-- 200 ms a call). The cost grew with seats × scores in the game, so a short game never showed it.
--
-- The fix: a game has at most one live round with a given number (rounds_live_number_uidx, 035), so that round's
-- id is looked up once, through that index, and the seats are matched against that one round's scores through
-- scores_round_idx (001): at most twenty score rows, about 0.2 ms a call however long the game is. Both indexes
-- are already on live; no new index is needed.
--
-- The same answer as 057 for every score whose round belongs to the score's own game, which is every score: only
-- save_round and add_seated_player write scores (clients cannot since 036), each with the round and the score in
-- one game. To check on a database before applying; it returns 0:
--   select count(*) from public.scores s join public.rounds r on r.id = s.round_id where r.game_id <> s.game_id;
--
-- Written, not applied to live or staging; each gets it only on Sree's yes to this migration. Safe to run twice.
-- Running 057 again after this puts 057's slow body back (the same answers); run 058 after it.
-- Rollback: supabase/rollback/rollback_058_dealer_speed.sql (057's round_players body).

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
     and exists (select 1 from public.scores s
                  where s.round_id = (select r.id from public.rounds r
                                       where r.game_id = p_game_id and r.round_number = p_round and r.undone_at is null)
                    and s.profile_id = gp.profile_id and s.score_type <> 'expense')
     and not (coalesce(gp.reentered_round, 0) > p_round and gp.entries = 1);
$$;
revoke all on function public.round_players(uuid, integer) from public, anon, authenticated;
