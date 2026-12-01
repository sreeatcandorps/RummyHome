-- 058 (speed only, no rule change): round_players finds the game's live round once, through the live-round index,
-- and reads that round's scores; 057 read every score of the game once per seat (about 200 ms a call in a
-- 20-player × 500-round game: the nightly volume reds of Nov 30). The answers must be 057's, so this file keeps
-- 057's body as pg_temp.round_players_057 and compares the two on every round of every game, after each thing
-- that changes who played a round: a Points join (zeros for the rounds before it), an edited round (the old row
-- parked at 1000 + n), an undone round, a round some seats sat out, an expense row, a viewer with a stray score,
-- a pool out and re-entry, a pool late join. Then a 40-round game: one lookup reads one round row and no more
-- score rows than that round has, however long the game is.
-- Ravi RA 1, Priya PR 2, Sunil SU 3, Kiran KI 4; Meena ME and Tara TA join or watch.
begin;
select plan(40);

\set RA '''00000000-0000-4000-8000-000000000001'''
\set PR '''00000000-0000-4000-8000-000000000002'''
\set SU '''00000000-0000-4000-8000-000000000003'''
\set KI '''00000000-0000-4000-8000-000000000008'''
\set ME '''00000000-0000-4000-8000-000000000005'''
\set TA '''00000000-0000-4000-8000-000000000006'''
\set GS '''10000000-0000-4000-8000-0000000058a1'''
\set GP '''10000000-0000-4000-8000-0000000058a2'''
\set GL '''10000000-0000-4000-8000-0000000058a3'''

-- ---------- shape: the same internal helper, a new body, no new index ----------
select has_function('public', 'round_players', array['uuid', 'integer']);
select is((select pg_get_function_result(p.oid) from pg_proc p where p.oid = 'public.round_players(uuid, integer)'::regprocedure), 'uuid[]', 'it still returns the seats as uuid[]');
select ok((select p.prosecdef and p.provolatile = 's' and p.prolang = (select l.oid from pg_language l where l.lanname = 'sql')
             from pg_proc p where p.oid = 'public.round_players(uuid, integer)'::regprocedure), 'still sql, stable, security definer');
select is((select p.proconfig from pg_proc p where p.oid = 'public.round_players(uuid, integer)'::regprocedure),
          array['search_path=public, pg_temp'], 'still pinned to search_path public, pg_temp');
select ok(not has_function_privilege('anon', 'public.round_players(uuid, integer)', 'execute')
          and not has_function_privilege('authenticated', 'public.round_players(uuid, integer)', 'execute'),
          'still internal: neither anon nor signed-in users may call it');
select ok((select prosrc like '%r.game_id = p_game_id and r.round_number = p_round and r.undone_at is null%'
                  and prosrc not like '%join public.rounds%'
             from pg_proc where oid = 'public.round_players(uuid, integer)'::regprocedure),
          'round_players is the 058 body: the round is looked up once, by game and number');
select ok((select i.indisunique and pg_get_indexdef(i.indexrelid) like '%(game_id, round_number) WHERE (undone_at IS NULL)'
             from pg_index i where i.indexrelid = 'public.rounds_live_number_uidx'::regclass),
          'the index it relies on (035): at most one live round per game and number');
select has_index('public', 'scores', 'scores_round_idx', array['round_id'], 'the index it reads a round''s scores through (001)');

-- ---------- 057's body, kept here to compare against ----------
create function pg_temp.round_players_057(p_game_id uuid, p_round integer)
returns uuid[]
language sql
stable
as $$
  select coalesce(array_agg(gp.profile_id order by gp.player_order), '{}'::uuid[])
    from public.game_players gp
   where gp.game_id = p_game_id and gp.role <> 'spectator' and coalesce(gp.seated, true) and gp.player_order < 900
     and exists (select 1 from public.scores s join public.rounds r on r.id = s.round_id
                  where s.game_id = p_game_id and s.profile_id = gp.profile_id and s.score_type <> 'expense'
                    and r.undone_at is null and r.round_number = p_round)
     and not (coalesce(gp.reentered_round, 0) > p_round and gp.entries = 1);
$$;
-- How many (game, round) lookups answer differently from 057: every game, round 0 to two past its last live
-- round, and every number a retired row is parked at. (Security definer: the helper is internal, and most of
-- this file runs signed in.)
create function pg_temp.differences() returns integer language sql security definer as $$
  with probes as (
    select g.id as game_id, n as round_number
      from public.games g
      cross join lateral generate_series(0, 2 + coalesce((select max(r.round_number) from public.rounds r
                                                         where r.game_id = g.id and r.undone_at is null), 0)) n
    union
    select r.game_id, r.round_number from public.rounds r)
  select count(*)::integer from probes p
   where public.round_players(p.game_id, p.round_number) is distinct from pg_temp.round_players_057(p.game_id, p.round_number);
$$;
-- Who played a round, as initials in seat order.
create function pg_temp.played(p_game uuid, p_round integer) returns text language sql security definer as $$
  select coalesce(string_agg(gp.label, ' ' order by t.o), '')
    from unnest(public.round_players(p_game, p_round)) with ordinality t(id, o)
    join public.game_players gp on gp.game_id = p_game and gp.profile_id = t.id;
$$;
-- A Points round: the first id wins, the rest lose 10.
create function pg_temp.round(p_game uuid, p_round integer, p_ids uuid[], p_replace boolean default false) returns uuid language sql as $$
  select public.save_round(p_game, p_round,
    (select jsonb_agg(jsonb_build_object('playerId', t.id, 'scoreType', case when t.o = 1 then 'rummy' else 'count' end,
                                         'value', case when t.o = 1 then 10 * (cardinality(p_ids) - 1) else -10 end))
       from unnest(p_ids) with ordinality t(id, o)), p_replace);
$$;
-- A pool round from (player, hand) pairs; a 0 is the winner.
create function pg_temp.pool_round(p_game uuid, p_round integer, p_ids uuid[], p_values integer[]) returns uuid language sql as $$
  select public.save_round(p_game, p_round,
    (select jsonb_agg(jsonb_build_object('playerId', t.id, 'scoreType', case when t.v = 0 then 'rummy' else 'count' end, 'value', t.v))
       from unnest(p_ids, p_values) t(id, v)), false);
$$;
create function pg_temp.dealers(p_game uuid) returns text language sql as $$
  select string_agg(coalesce(gp.label, '?'), ' ' order by r.round_number)
    from public.rounds r left join public.game_players gp on gp.game_id = r.game_id and gp.profile_id = r.dealer_profile_id
   where r.game_id = p_game and r.undone_at is null and r.round_number < 1000;
$$;

select is(pg_temp.differences(), 0, 'the seeded games: every round answers as 057 did');

insert into public.games (id, created_by, status, game_type, settings, share_code)
select g, :RA, 'active', t::public.game_type, s::jsonb, c
  from (values
    (:GS::uuid, 'stake', '{"gameType":"stake","dropAmount":-10,"mdAmount":-30,"maxCount":-80}', 'SPD581'),
    (:GP::uuid, 'pool', '{"gameType":"pool","poolLimit":101,"dropAmount":25,"mdAmount":50,"maxCount":80}', 'SPD582'),
    (:GL::uuid, 'stake', '{"gameType":"stake","dropAmount":-10,"mdAmount":-30,"maxCount":-80}', 'SPD583')) x(g, t, s, c);
insert into public.game_players (game_id, profile_id, player_order, display_number, role, seated, label)
select g, x.id, x.o, x.o + 1, (case when x.o = 0 then 'game_admin' else 'player' end)::public.game_member_role, true, x.l
  from (values (:GS::uuid), (:GP::uuid), (:GL::uuid)) gs(g),
       (values (:RA::uuid, 0, 'RA'), (:PR::uuid, 1, 'PR'), (:SU::uuid, 2, 'SU'), (:KI::uuid, 3, 'KI')) x(id, o, l);

select tests.login(:RA);

-- ---------- Points: a join, an edited round, an undone round, a round two seats sat out ----------
select pg_temp.round(:GS, r, array[:RA, :PR, :SU, :KI]::uuid[]) from generate_series(1, 3) r;
select is(pg_temp.played(:GS, 3), 'RA PR SU KI', 'round 3: the four seats, in seat order');
select is(pg_temp.played(:GS, 4), '', 'round 4 is not played yet: nobody');
select is(pg_temp.played(:GS, 0), '', 'round 0 does not exist: nobody');
select lives_ok($$ select public.add_seated_player('10000000-0000-4000-8000-0000000058a1', '00000000-0000-4000-8000-000000000006', 'TA') $$, 'Tara joins after round 3');
select is((select count(*)::integer from public.scores where game_id = :GS and profile_id = :TA), 3, 'she has a zero in each of the three rounds');
select is(pg_temp.played(:GS, 3), 'RA PR SU KI', 'her zeros are not rounds she played');
select pg_temp.round(:GS, 4, array[:RA, :PR, :SU, :KI, :TA]::uuid[]);
select is(pg_temp.played(:GS, 4), 'RA PR TA SU KI', 'round 4: Tara played, in her seat after Priya (round 3''s first card)');
select is(pg_temp.differences(), 0, 'after the join: every round answers as 057 did');

select pg_temp.round(:GS, 2, array[:PR, :RA, :SU]::uuid[], true);
select is((select count(*)::integer from public.rounds where game_id = :GS and round_number = 1002 and undone_at is not null), 1, 'round 2 edited: the old row is parked at 1002');
select is(pg_temp.played(:GS, 2), 'RA PR SU', 'round 2 as edited: Kiran and Tara have no score in it');
select is(pg_temp.played(:GS, 1002), '', 'the parked row is nobody''s round');
select pg_temp.round(:GS, 5, array[:SU, :RA, :TA]::uuid[]);
select is(pg_temp.played(:GS, 5), 'RA TA SU', 'round 5: only the three who were scored');
select is(pg_temp.differences(), 0, 'after the edit and the short round: every round answers as 057 did');

select is((public.undo_last_round(:GS))->>'roundNumber', '5', 'round 5 undone');
select is(pg_temp.played(:GS, 5), '', 'an undone round is nobody''s round');
select is(pg_temp.differences(), 0, 'after the undo: every round answers as 057 did');
select pg_temp.round(:GS, 5, array[:KI, :PR, :SU]::uuid[]);
select is(pg_temp.played(:GS, 5), 'PR SU KI', 'round 5 saved again: the new three, not the undone three');

-- An expense row and a viewer's stray score do not make a round played (set by the owner; clients cannot).
select tests.logout();
insert into public.scores (round_id, game_id, profile_id, score_type, value)
select r.id, :GS, :RA, 'expense', -10 from public.rounds r where r.game_id = :GS and r.round_number = 5 and r.undone_at is null;
insert into public.game_players (game_id, profile_id, player_order, display_number, role, seated, label)
values (:GS, :ME, 5, 6, 'spectator', false, 'ME');
insert into public.scores (round_id, game_id, profile_id, score_type, value)
select r.id, :GS, :ME, 'count', -10 from public.rounds r where r.game_id = :GS and r.round_number = 5 and r.undone_at is null;
select is(pg_temp.played(:GS, 5), 'PR SU KI', 'an expense row (Ravi) and a viewer''s score (Meena) are not counted');
select is(pg_temp.differences(), 0, 'after the undo, the re-save, the expense and the viewer: every round answers as 057 did');
select is(pg_temp.dealers(:GS), 'RA KI SU PR RA', 'the dealers saved along the way are the rule''s (057)');
select tests.login(:RA);

-- ---------- pool: out, a late join, a re-entry ----------
select pg_temp.pool_round(:GP, 1, array[:RA, :PR, :SU, :KI]::uuid[], array[0, 10, 10, 60]);
select pg_temp.pool_round(:GP, 2, array[:RA, :PR, :SU, :KI]::uuid[], array[0, 10, 10, 50]);
select is((select out_round from public.game_players where game_id = :GP and profile_id = :KI), 2, 'pool: Kiran is out in round 2');
select lives_ok($$ select public.add_seated_player('10000000-0000-4000-8000-0000000058a2', '00000000-0000-4000-8000-000000000006', 'TA') $$, 'pool: Tara joins late');
select pg_temp.pool_round(:GP, 3, array[:RA, :PR, :SU, :TA]::uuid[], array[0, 10, 10, 10]);
select is(pg_temp.played(:GP, 2) || ' / ' || pg_temp.played(:GP, 3), 'RA PR SU KI / RA PR SU TA', 'pool: Kiran played round 2 and not round 3; Tara played round 3');
select isnt((public.reenter_player(:GP, :KI))->>'seat', null, 'pool: Kiran re-enters');
select pg_temp.pool_round(:GP, 4, array[:RA, :PR, :SU, :KI, :TA]::uuid[], array[0, 10, 10, 10, 10]);
select is(pg_temp.played(:GP, 4) || ' / ' || pg_temp.played(:GP, 2), 'RA PR KI SU TA / RA PR KI SU',
          'pool: all five played round 4 (Kiran back, seated after Priya), and his re-entry (entries 2) keeps him in the rounds he played before it');
select is(pg_temp.differences(), 0, 'after the out, the late join and the re-entry: every round answers as 057 did');

-- ---------- a long game: the lookup does not grow with it ----------
select count(pg_temp.round(:GL, r, array[:RA, :PR, :SU, :KI]::uuid[])) from generate_series(1, 40) r;
select tests.logout();
select is(pg_temp.dealers(:GL), 'RA KI SU PR RA KI SU PR RA KI SU PR RA KI SU PR RA KI SU PR RA KI SU PR RA KI SU PR RA KI SU PR RA KI SU PR RA KI SU PR',
          'forty rounds, four seats: the deal goes round anticlockwise ten times');
-- Rows read by this transaction so far, per table (the test database is too small for the planner to bother
-- with an index on its own, so sequential scans are switched off for the measured lookups).
create function pg_temp.rows_read(p_table text) returns bigint language sql as $$
  select coalesce(seq_tup_read, 0) + coalesce(idx_tup_fetch, 0) from pg_stat_xact_user_tables where schemaname = 'public' and relname = p_table;
$$;
set local enable_seqscan = off;
create temp table reads as select 0 as step, pg_temp.rows_read('rounds') as rounds, pg_temp.rows_read('scores') as scores;
select is(cardinality(public.round_players(:GL, 40)), 4, 'round 40 of 40: the four seats');
insert into reads select 1, pg_temp.rows_read('rounds'), pg_temp.rows_read('scores');
select is(cardinality(public.round_players(:GL, 41)), 0, 'round 41 is not played yet: nobody');
insert into reads select 2, pg_temp.rows_read('rounds'), pg_temp.rows_read('scores');
reset enable_seqscan;
select ok((select b.rounds - a.rounds <= 1 and b.scores - a.scores <= 16 from reads a, reads b where a.step = 0 and b.step = 1),
          'a played round in a 40-round game: one round row read, and no more score rows than seats × seats (057 read all 160 of the game''s scores once per seat)');
select ok((select b.rounds - a.rounds = 0 and b.scores - a.scores = 0 from reads a, reads b where a.step = 1 and b.step = 2),
          'a round not played yet: no round and no score is read (057 read every score of the game once per seat)');

select * from finish();
rollback;
