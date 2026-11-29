-- 057 (Q63 → D148, Sree Nov 27-28): the deal moves anticlockwise and the first card is the turn that matters.
-- Round 1: seat 1 deals and the highest seat gets the first card. Then the first card goes to the next player still
-- in going down, counting only players who played the round (a newcomer or a re-entry waits one round), and the
-- first player still in going up from him deals. A newcomer (or, by default, a re-entry) sits straight after the
-- player who got the last round's first card. Signatures are unchanged, so old APKs keep calling the same functions.
-- The four cases of docs/dealer-anticlockwise.md §4b: Ravi RA 1, Priya PR 2, Sunil SU 3, Kiran KI 4, Meena ME 5;
-- round 1 Ravi deals (Meena first card), round 2 Meena deals (Kiran first card). Tara TA joins.
begin;
select plan(77);

\set RA '''00000000-0000-4000-8000-000000000001'''
\set PR '''00000000-0000-4000-8000-000000000002'''
\set SU '''00000000-0000-4000-8000-000000000003'''
\set KI '''00000000-0000-4000-8000-000000000008'''
\set ME '''00000000-0000-4000-8000-000000000005'''
\set TA '''00000000-0000-4000-8000-000000000006'''
\set G6 '''10000000-0000-4000-8000-0000000057a5'''
\set GJ '''10000000-0000-4000-8000-0000000057a6'''
\set GP '''10000000-0000-4000-8000-0000000057a7'''
\set C1 '''10000000-0000-4000-8000-0000000057c1'''
\set C2 '''10000000-0000-4000-8000-0000000057c2'''
\set C3 '''10000000-0000-4000-8000-0000000057c3'''
\set C4 '''10000000-0000-4000-8000-0000000057c4'''

-- ---------- shape: same signatures, internal helpers ----------
select has_function('public', 'round_rule_dealer', array['uuid[]', 'integer']);
select has_function('public', 'round_players', array['uuid', 'integer']);
select has_function('public', 'seat_walk', array['uuid[]', 'uuid', 'uuid[]', 'integer']);
select has_function('public', 'round_first_card', array['uuid', 'integer', 'uuid']);
select has_function('public', 'dealer_after_first_card', array['uuid', 'integer', 'uuid']);
select has_function('public', 'dealer_after_round', array['uuid', 'integer', 'uuid']);
select has_function('public', 'planned_dealer', array['uuid']);
select has_function('public', 'pin_round_dealer', array['uuid', 'integer', 'integer', 'uuid']);
select ok(not exists (
  select 1 from (values ('public.round_rule_dealer(uuid[], integer)'), ('public.round_players(uuid, integer)'),
                        ('public.seat_walk(uuid[], uuid, uuid[], integer)'), ('public.round_first_card(uuid, integer, uuid)'),
                        ('public.dealer_after_first_card(uuid, integer, uuid)'), ('public.dealer_after_round(uuid, integer, uuid)'),
                        ('public.planned_dealer(uuid)'), ('public.pin_round_dealer(uuid, integer, integer, uuid)')) f(sig),
                (values ('anon'), ('authenticated')) r(role)
   where has_function_privilege(r.role, f.sig, 'execute')), 'the helpers are internal: neither anon nor signed-in users may call them');
select has_function('public', 'save_round', array['uuid', 'integer', 'jsonb', 'boolean']);
select has_function('public', 'set_seating_order', array['uuid', 'uuid[]']);
select has_function('public', 'add_seated_player', array['uuid', 'uuid', 'text']);
select has_function('public', 'reenter_player', array['uuid', 'uuid', 'integer']);
select has_function('public', 'current_dealer', array['uuid']);
select has_function('public', 'set_round_dealer', array['uuid', 'integer', 'uuid', 'boolean']);
select ok((select prosrc like '%dealer_after_round%' from pg_proc where proname = 'save_round' and pronamespace = 'public'::regnamespace), 'save_round is the 057 body');
select ok((select prosrc like '%planned_dealer%' from pg_proc where proname = 'set_seating_order' and pronamespace = 'public'::regnamespace), 'set_seating_order is the 057 body');
select ok((select prosrc like '%round_first_card%' from pg_proc where proname = 'add_seated_player' and pronamespace = 'public'::regnamespace), 'add_seated_player is the 057 body');
select ok((select prosrc like '%round_first_card%' from pg_proc where proname = 'reenter_player' and pronamespace = 'public'::regnamespace), 'reenter_player is the 057 body');
select ok((select prosrc like '%planned_dealer%' from pg_proc where proname = 'current_dealer' and pronamespace = 'public'::regnamespace), 'current_dealer is the 057 body');

-- ---------- round_rule_dealer (round k with no dealer saved before it): seat 1, N, N-1, … ----------
select is(public.round_rule_dealer(array[:RA, :PR, :SU, :KI, :ME]::uuid[], 1), :RA::uuid, 'round 1: seat 1');
select is(public.round_rule_dealer(array[:RA, :PR, :SU, :KI, :ME]::uuid[], 2), :ME::uuid, 'round 2: seat 5');
select is(public.round_rule_dealer(array[:RA, :PR, :SU, :KI, :ME]::uuid[], 6), :RA::uuid, 'round 6: seat 1 again');
select is(public.round_rule_dealer(array[]::uuid[], 3), null::uuid, 'nobody at the table: no dealer');

-- ---------- seat_walk: the first seat among a set, going down (-1) or up (+1), wrapping ----------
select is(public.seat_walk(array[:RA, :PR, :SU, :KI, :ME]::uuid[], :RA, array[:RA, :PR, :SU, :KI, :ME]::uuid[], -1), :ME::uuid, 'down from seat 1 wraps to seat 5');
select is(public.seat_walk(array[:RA, :PR, :SU, :KI, :ME]::uuid[], :SU, array[:RA, :ME]::uuid[], -1), :RA::uuid, 'down from seat 3 among seats 1 and 5: seat 1');
select is(public.seat_walk(array[:RA, :PR, :SU, :KI, :ME]::uuid[], :SU, array[:RA, :ME]::uuid[], 1), :ME::uuid, 'up from seat 3 among seats 1 and 5: seat 5');
select is(public.seat_walk(array[:RA, :PR, :SU, :KI, :ME]::uuid[], :PR, array[:PR]::uuid[], -1), :PR::uuid, 'only the start itself: the walk comes back to it');
select is(public.seat_walk(array[:RA, :PR]::uuid[], :SU, array[:RA]::uuid[], 1), null::uuid, 'a start not at the table: nothing');

insert into public.games (id, created_by, status, game_type, settings, share_code)
select g, :RA, 'active', t::public.game_type, s::jsonb, c
  from (values
    (:G6::uuid, 'stake', '{"gameType":"stake","dropAmount":-10,"mdAmount":-30,"maxCount":-80}', 'CCW571'),
    (:GJ::uuid, 'stake', '{"gameType":"stake","dropAmount":-10,"mdAmount":-30,"maxCount":-80}', 'CCW572'),
    (:GP::uuid, 'pool', '{"gameType":"pool","poolLimit":101,"dropAmount":25,"mdAmount":50,"maxCount":80}', 'CCW573'),
    (:C1::uuid, 'stake', '{"gameType":"stake","dropAmount":-10,"mdAmount":-30,"maxCount":-80}', 'CCW5C1'),
    (:C2::uuid, 'pool', '{"gameType":"pool","poolLimit":101,"dropAmount":25,"mdAmount":50,"maxCount":80}', 'CCW5C2'),
    (:C3::uuid, 'pool', '{"gameType":"pool","poolLimit":101,"dropAmount":25,"mdAmount":50,"maxCount":80}', 'CCW5C3'),
    (:C4::uuid, 'pool', '{"gameType":"pool","poolLimit":101,"dropAmount":25,"mdAmount":50,"maxCount":80}', 'CCW5C4')) x(g, t, s, c);
insert into public.game_players (game_id, profile_id, player_order, display_number, role, seated, label)
select g, x.id, x.o, x.o + 1, (case when x.o = 0 then 'game_admin' else 'player' end)::public.game_member_role, true, x.l
  from (values (:G6::uuid), (:C1::uuid), (:C2::uuid), (:C3::uuid), (:C4::uuid)) gs(g),
       (values (:RA::uuid, 0, 'RA'), (:PR::uuid, 1, 'PR'), (:SU::uuid, 2, 'SU'), (:KI::uuid, 3, 'KI'), (:ME::uuid, 4, 'ME')) x(id, o, l);
insert into public.game_players (game_id, profile_id, player_order, display_number, role, seated, label)
select g, x.id, x.o, x.o + 1, (case when x.o = 0 then 'game_admin' else 'player' end)::public.game_member_role, true, x.l
  from (values (:GJ::uuid), (:GP::uuid)) gs(g),
       (values (:RA::uuid, 0, 'RA'), (:PR::uuid, 1, 'PR'), (:SU::uuid, 2, 'SU'), (:KI::uuid, 3, 'KI')) x(id, o, l);

-- A Points round: the first id wins, the rest lose 10.
create function pg_temp.round(p_game uuid, p_round integer, p_ids uuid[]) returns uuid language sql as $$
  select public.save_round(p_game, p_round,
    (select jsonb_agg(jsonb_build_object('playerId', t.id, 'scoreType', case when t.o = 1 then 'rummy' else 'count' end,
                                         'value', case when t.o = 1 then 10 * (cardinality(p_ids) - 1) else -10 end))
       from unnest(p_ids) with ordinality t(id, o)), false);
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
create function pg_temp.seats(p_game uuid) returns text language sql as $$
  select string_agg(label, ' ' order by player_order) from public.game_players where game_id = p_game and player_order < 900;
$$;
create function pg_temp.ini(p_game uuid, p_id uuid) returns text language sql as $$
  select gp.label from public.game_players gp where gp.game_id = p_game and gp.profile_id = p_id;
$$;
-- Who gets round p_round's first card when p_dealer deals it (the helper is internal, so it runs signed out).
create function pg_temp.first_card(p_game uuid, p_round integer, p_dealer uuid) returns text language sql as $$
  select pg_temp.ini(p_game, public.round_first_card(p_game, p_round, p_dealer));
$$;

select tests.login(:RA);

-- ---------- no outs: the five-player, six-round table ----------
select pg_temp.round(:G6, r, array[:RA, :PR, :SU, :KI, :ME]::uuid[]) from generate_series(1, 6) r;
select is(pg_temp.dealers(:G6), 'RA ME KI SU PR RA', 'six rounds, nobody out: Ravi, Meena, Kiran, Sunil, Priya, Ravi');
select is(pg_temp.ini(:G6, public.current_dealer(:G6)), 'ME', 'round 7: Meena');

-- ---------- Case 1: Tara joins after round 2 (Points) ----------
select pg_temp.round(:C1, 1, array[:RA, :PR, :SU, :KI, :ME]::uuid[]);
select pg_temp.round(:C1, 2, array[:RA, :PR, :SU, :KI, :ME]::uuid[]);
select is(pg_temp.dealers(:C1), 'RA ME', 'case 1: Ravi deals round 1, Meena round 2');
select lives_ok($$ select public.add_seated_player('10000000-0000-4000-8000-0000000057c1', '00000000-0000-4000-8000-000000000006', 'TA') $$, 'case 1: Tara joins');
select is(pg_temp.seats(:C1), 'RA PR SU KI TA ME', 'case 1: Tara sits between Kiran (round 2''s first card) and Meena');
select is((select reentered_round from public.game_players where game_id = :C1 and profile_id = :TA), 3, 'case 1: her join round is kept (she played no round before 3)');
select is((select entries from public.game_players where game_id = :C1 and profile_id = :TA), 1, 'case 1: still her first entry');
select is(pg_temp.ini(:C1, public.current_dealer(:C1)), 'KI', 'case 1: Kiran deals round 3');
select is((select next_dealer_profile_id from public.games where id = :C1), null, 'case 1: nothing pinned');
select pg_temp.round(:C1, 3, array[:RA, :PR, :SU, :KI, :ME, :TA]::uuid[]);
select tests.logout();
select is(pg_temp.first_card(:C1, 3, :KI), 'SU', 'case 1: Sunil gets round 3''s first card');
select is(pg_temp.ini(:C1, public.seat_walk((select array_agg(profile_id order by player_order) from public.game_players where game_id = :C1),
                                            :KI, (select array_agg(profile_id) from public.game_players where game_id = :C1), 1)), 'TA',
          'case 1: Tara sits straight after Kiran, so going round from Sunil she gets her cards last');
select tests.login(:RA);
select is(pg_temp.dealers(:C1), 'RA ME KI', 'case 1: round 3 saved with Kiran dealing');
select is(pg_temp.ini(:C1, public.current_dealer(:C1)), 'SU', 'case 1: round 4: Priya gets the first card, Sunil deals');

-- ---------- Case 2: Kiran is out after round 2 (pool) ----------
select pg_temp.pool_round(:C2, 1, array[:RA, :PR, :SU, :KI, :ME]::uuid[], array[0, 10, 10, 60, 10]);
select pg_temp.pool_round(:C2, 2, array[:RA, :PR, :SU, :KI, :ME]::uuid[], array[0, 10, 10, 50, 10]);
select is(pg_temp.dealers(:C2), 'RA ME', 'case 2: Ravi deals round 1, Meena round 2');
select is((select out_round from public.game_players where game_id = :C2 and profile_id = :KI), 2, 'case 2: Kiran is out in round 2');
select is(pg_temp.ini(:C2, public.current_dealer(:C2)), 'ME', 'case 2: Sunil is due the first card and Kiran is out, so Meena deals round 3 again');
select pg_temp.pool_round(:C2, 3, array[:RA, :PR, :SU, :ME]::uuid[], array[0, 10, 10, 10]);
select tests.logout();
select is(pg_temp.first_card(:C2, 3, :ME), 'SU', 'case 2: Sunil gets round 3''s first card (nobody''s turn skipped)');
select tests.login(:RA);
select is(pg_temp.dealers(:C2), 'RA ME ME', 'case 2: round 3 saved with Meena dealing again');
select is(pg_temp.ini(:C2, public.current_dealer(:C2)), 'SU', 'case 2: round 4: Priya gets the first card, Sunil deals');

-- ---------- Case 3: Kiran is out and Tara joins (pool) ----------
select pg_temp.pool_round(:C3, 1, array[:RA, :PR, :SU, :KI, :ME]::uuid[], array[0, 10, 10, 60, 10]);
select pg_temp.pool_round(:C3, 2, array[:RA, :PR, :SU, :KI, :ME]::uuid[], array[0, 10, 10, 50, 10]);
select lives_ok($$ select public.add_seated_player('10000000-0000-4000-8000-0000000057c3', '00000000-0000-4000-8000-000000000006', 'TA') $$, 'case 3: Tara joins');
select is(pg_temp.seats(:C3), 'RA PR SU KI TA ME', 'case 3: Tara sits straight after Kiran''s seat');
select is(pg_temp.ini(:C3, public.current_dealer(:C3)), 'TA', 'case 3: Tara deals round 3');
select is((select next_dealer_profile_id from public.games where id = :C3), null, 'case 3: nothing pinned');
select pg_temp.pool_round(:C3, 3, array[:RA, :PR, :SU, :ME, :TA]::uuid[], array[0, 10, 10, 10, 10]);
select tests.logout();
select is(pg_temp.first_card(:C3, 3, :TA), 'SU', 'case 3: Sunil gets round 3''s first card');
select tests.login(:RA);
select is(pg_temp.dealers(:C3), 'RA ME TA', 'case 3: round 3 saved with Tara dealing');
select is(pg_temp.ini(:C3, public.current_dealer(:C3)), 'SU', 'case 3: round 4: Priya gets the first card, Sunil deals');

-- ---------- Case 4: only Priya is left; she just got the first card; Sunil comes back (pool) ----------
select pg_temp.pool_round(:C4, r, array[:RA, :PR, :SU, :KI, :ME]::uuid[], array[10, 0, 10, 10, 10]) from generate_series(1, 3) r;
select pg_temp.pool_round(:C4, 4, array[:RA, :PR, :SU, :KI, :ME]::uuid[], array[80, 0, 80, 80, 80]);
select is(pg_temp.dealers(:C4), 'RA ME KI SU', 'case 4: Ravi, Meena, Kiran, Sunil deal rounds 1-4');
select tests.logout();
select is(pg_temp.first_card(:C4, 4, :SU), 'PR', 'case 4: Priya got round 4''s first card');
select tests.login(:RA);
select is((select count(*)::integer from public.game_players where game_id = :C4 and out_round is null), 1, 'case 4: only Priya is left');
select is((public.reenter_player(:C4, :SU))->>'seat', '3', 'case 4: Sunil comes back and keeps seat 3 (already straight after Priya)');
select is(pg_temp.seats(:C4), 'RA PR SU KI ME', 'case 4: nobody moves');
select is(pg_temp.ini(:C4, public.current_dealer(:C4)), 'SU', 'case 4: Sunil deals round 5');
select is((select next_dealer_profile_id from public.games where id = :C4), null, 'case 4: nothing pinned');
select pg_temp.pool_round(:C4, 5, array[:PR, :SU]::uuid[], array[0, 10]);
select tests.logout();
select is(pg_temp.first_card(:C4, 5, :SU), 'PR', 'case 4: Priya gets the first card again (Sunil cannot in his first round back)');
select tests.login(:RA);

-- ---------- a join after round 1: straight after the first card, nobody's turn moves ----------
select pg_temp.round(:GJ, 1, array[:RA, :PR, :SU, :KI]::uuid[]);
select is(pg_temp.ini(:GJ, public.current_dealer(:GJ)), 'KI', 'round 2: seat 4 (round 1''s first card) deals');
select lives_ok($$ select public.add_seated_player('10000000-0000-4000-8000-0000000057a6', '00000000-0000-4000-8000-000000000005', 'ME') $$, 'Meena joins while Kiran deals');
select is(pg_temp.seats(:GJ), 'RA PR SU KI ME', 'Meena sits after Kiran; nobody moves');
select is(pg_temp.ini(:GJ, public.current_dealer(:GJ)), 'KI', 'Kiran still deals round 2, with nothing pinned');
select is((select next_dealer_profile_id from public.games where id = :GJ), null, 'no pin');
select pg_temp.round(:GJ, r, array[:RA, :PR, :SU, :KI, :ME]::uuid[]) from generate_series(2, 6) r;
select is(pg_temp.dealers(:GJ), 'RA KI SU PR RA ME', 'Kiran, Sunil, Priya, Ravi deal on as before; Meena deals last');
select is(pg_temp.ini(:GJ, public.current_dealer(:GJ)), 'KI', 'then Kiran again');

-- ---------- pool: the seat due the first card is out ----------
select pg_temp.pool_round(:GP, 1, array[:RA, :PR, :SU, :KI]::uuid[], array[0, 10, 60, 10]);
select pg_temp.pool_round(:GP, 2, array[:RA, :PR, :SU, :KI]::uuid[], array[0, 10, 50, 10]);
select is(pg_temp.dealers(:GP), 'RA KI', 'pool rounds 1-2: Ravi then Kiran');
select is((select out_round from public.game_players where game_id = :GP and profile_id = :SU), 2, 'Sunil is out in round 2');
select is(pg_temp.ini(:GP, public.current_dealer(:GP)), 'KI', 'round 3: Sunil got round 2''s first card and is out; Priya gets it, so Kiran deals again');

-- ---------- a Dealer-sheet pick still wins ----------
select lives_ok($$ select public.set_round_dealer('10000000-0000-4000-8000-0000000057a7', 3, '00000000-0000-4000-8000-000000000001', true) $$, 'Ravi picked for round 3, follow from here');
select is(pg_temp.ini(:GP, public.current_dealer(:GP)), 'RA', 'the pick deals round 3');
select pg_temp.pool_round(:GP, 3, array[:RA, :PR, :KI]::uuid[], array[0, 10, 10]);
select is(pg_temp.dealers(:GP), 'RA KI RA', 'round 3 saved with Ravi');
select is(pg_temp.ini(:GP, public.current_dealer(:GP)), 'KI', 'round 4 follows from Ravi: Kiran got round 3''s first card, Priya gets round 4''s and Kiran, next still in going up, deals');

select tests.logout();
select * from finish();
rollback;
