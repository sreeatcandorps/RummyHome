import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { HELP_TOPICS } from '../constants/helpTopics';
import type { Game, PoolSeat } from '../types/game';
import { joinSeatNotice } from '../utils/addPlayers';
import {
  dealsAfter,
  dealerAfterRound,
  firstCard,
  nextDealer,
  opensFor,
  planJoin,
  planReentry,
  playedRound,
  roundRuleDealer,
  rotationFor,
  withDealer,
} from '../utils/dealerRotation';
import { nextDealLine, reentrySeatHint, reentrySeatLine, reentrySeatWarning } from '../utils/reentrySeat';
import { SEATING_STEPS } from '../utils/tutorials';

// Q63 (Sree, Nov 27): "the dealer always moves counterclockwise … whoever gets the open card gets to deal".
// Q65 → D148 (Sree, Nov 28): "Whoever is supposed to get his open card should never be skipped."
const read = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');
const SEATS = ['Ravi', 'Priya', 'Sunil', 'Kiran', 'Meena'];
const name = (id: string) => id;

type SeatGame = Pick<Game, 'players' | 'scores' | 'dealerIds' | 'nextDealerOverride' | 'poolSeats' | 'joinedRounds'>;

/** Score columns for `rounds` rounds; a player listed in `outAfter` has no score after that round (pool). */
function columns(players: string[], rounds: number, outAfter: Record<string, number> = {}): Record<string, number[]> {
  return Object.fromEntries(players.map((id) => [id, Array.from({ length: Math.min(rounds, outAfter[id] ?? rounds) }, () => 10)]));
}

const seat = (outRound: number | null, entries = 1, reenteredRound: number | null = null): PoolSeat => ({ outRound, reenteredRound, reentryScore: null, entries });

/** A pool after round 2: Ravi then Meena dealt, Kiran out in round 2 (case 2 and case 3). */
const kiranOut: SeatGame = {
  players: SEATS,
  scores: columns(SEATS, 2),
  dealerIds: ['Ravi', 'Meena'],
  nextDealerOverride: null,
  poolSeats: { Ravi: seat(null), Priya: seat(null), Sunil: seat(null), Kiran: seat(2), Meena: seat(null) },
};
const poolTable = (game: SeatGame) =>
  rotationFor(game, new Set(Object.entries(game.poolSeats ?? {}).filter(([, s]) => s.outRound).map(([id]) => id)));

/** Six rounds dealt by the app's rule, nobody out, with who gets the first open card in each. */
function sixRounds(players: string[]) {
  let game: SeatGame = { players, scores: {}, dealerIds: [], nextDealerOverride: null };
  const opens: string[] = [];
  for (let round = 0; round < 6; round += 1) {
    const table = rotationFor(game);
    const dealer = nextDealer(table, round);
    opens.push(opensFor(table, dealer)!);
    game = { ...game, scores: columns(players, round + 1), dealerIds: withDealer(game.dealerIds, round, dealer) };
  }
  return { deals: game.dealerIds, opens };
}

test('057: the 5-player × 6-round table of docs/dealer-anticlockwise.md (nobody out)', () => {
  const { deals, opens } = sixRounds(SEATS);
  assert.deepEqual(deals, ['Ravi', 'Meena', 'Kiran', 'Sunil', 'Priya', 'Ravi']);
  assert.deepEqual(opens, ['Meena', 'Kiran', 'Sunil', 'Priya', 'Ravi', 'Meena']);
  for (let round = 1; round < 6; round += 1) assert.equal(deals[round], opens[round - 1], `round ${round + 1} is dealt by round ${round}'s first open card`);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((r) => roundRuleDealer(SEATS, r)), deals, 'the round rule gives the same table');
  const doc = read('docs/dealer-anticlockwise.md');
  assert.match(doc, /Ravi[^\n]*Meena[^\n]*Kiran[^\n]*Sunil[^\n]*Priya[^\n]*Ravi/, 'the doc shows the same deal order');
});

test('D148 case 1: Tara joins after round 2 (Points) — she sits between Kiran and Meena; Kiran deals, Sunil gets the first card, Tara cards last', () => {
  const game: SeatGame = { players: SEATS, scores: columns(SEATS, 2), dealerIds: ['Ravi', 'Meena'], nextDealerOverride: null };
  const tara = planJoin(rotationFor(game), 2, 'Tara');
  assert.deepEqual(tara.players, ['Ravi', 'Priya', 'Sunil', 'Kiran', 'Tara', 'Meena']);
  assert.equal(tara.first, 'Kiran', 'Kiran got round 2\'s first card');
  assert.equal(tara.dealer, 'Kiran');
  assert.equal(tara.nextDealerOverride, null, 'nothing pinned');
  assert.equal(joinSeatNotice(rotationFor(game), 2, [{ id: 'Tara', name: 'Tara' }], name), 'Tara sits at seat 5, between Kiran and Meena — left of the dealer.');
  // She is saved with zeros for rounds 1-2 and her join round (as add_seated_player writes it), then plays round 3.
  const joined: SeatGame = { ...game, players: tara.players, scores: { ...columns(SEATS, 2), Tara: [0, 0] }, joinedRounds: { Tara: 3 } };
  const table = rotationFor(joined);
  assert.equal(nextDealer(table, 2), 'Kiran', 'the zeros are not rounds she played');
  assert.equal(opensFor(table, 'Kiran'), 'Sunil', 'Sunil gets round 3\'s first card');
  assert.equal(tara.players[tara.players.indexOf('Kiran') + 1], 'Tara', 'going round from Sunil, Tara (straight after Kiran) gets her cards last');
  const after3 = rotationFor({ ...joined, scores: columns(tara.players, 3), dealerIds: ['Ravi', 'Meena', 'Kiran'] });
  assert.deepEqual(playedRound(after3, 3), tara.players, 'everyone played round 3');
  assert.equal(firstCard(after3, 3, 'Kiran'), 'Sunil');
  assert.equal(nextDealer(after3, 3), 'Sunil', 'round 4: Priya gets the first card, Sunil deals');
});

test('D148 case 2: Kiran is out after round 2 (pool) — Sunil is due the first card, so Meena deals again', () => {
  const table = poolTable(kiranOut);
  assert.equal(firstCard(table, 2, 'Meena'), 'Kiran', 'Kiran got round 2\'s first card');
  assert.equal(nextDealer(table, 2), 'Meena');
  assert.equal(opensFor(table, 'Meena'), 'Sunil', 'nobody\'s turn is skipped');
  assert.equal(nextDealLine(kiranOut, name), 'Meena deals round 3 because Sunil gets the open card · Kiran is out.');
  const after3 = poolTable({ ...kiranOut, scores: columns(SEATS, 3, { Kiran: 2 }), dealerIds: ['Ravi', 'Meena', 'Meena'] });
  assert.equal(firstCard(after3, 3, 'Meena'), 'Sunil');
  assert.equal(nextDealer(after3, 3), 'Sunil', 'round 4: Priya gets the first card, Sunil deals');
});

test('D148 case 3: Kiran is out and Tara joins (pool) — Tara sits right after Kiran\'s seat and deals; Sunil gets the first card', () => {
  const tara = planJoin(poolTable(kiranOut), 2, 'Tara');
  assert.deepEqual(tara.players, ['Ravi', 'Priya', 'Sunil', 'Kiran', 'Tara', 'Meena']);
  assert.equal(tara.dealer, 'Tara');
  assert.equal(tara.nextDealerOverride, null, 'nothing pinned');
  assert.equal(joinSeatNotice(poolTable(kiranOut), 2, [{ id: 'Tara', name: 'Tara' }], name), 'Tara sits at seat 5, between Kiran and Meena, and deals round 3.');
  const joined: SeatGame = { ...kiranOut, players: tara.players, poolSeats: { ...kiranOut.poolSeats, Tara: seat(null, 1, 3) } };
  const table = poolTable(joined);
  assert.equal(nextDealer(table, 2), 'Tara');
  assert.equal(opensFor(table, 'Tara'), 'Sunil');
  assert.equal(nextDealLine(joined, name), 'Tara deals round 3 because Sunil gets the open card · Kiran is out.', 'Kiran, due to deal, is out; Tara took his left');
});

test('D148 case 4: only Priya is left after she got the first card; Sunil comes back — Priya gets it again, Sunil deals', () => {
  const outs = { Ravi: 4, Sunil: 4, Kiran: 4, Meena: 4 };
  const game: SeatGame = {
    players: SEATS,
    scores: columns(SEATS, 4),
    dealerIds: ['Ravi', 'Meena', 'Kiran', 'Sunil'],
    nextDealerOverride: null,
    poolSeats: { Ravi: seat(4), Priya: seat(null), Sunil: seat(4), Kiran: seat(4), Meena: seat(4) },
  };
  const table = poolTable(game);
  assert.equal(firstCard(table, 4, 'Sunil'), 'Priya', 'Priya got round 4\'s first card');
  const plan = planReentry(table, 4, 'Sunil');
  assert.equal(plan.seat, 2, 'he keeps seat 3: already straight after Priya');
  assert.deepEqual(plan.players, SEATS);
  assert.equal(plan.dealer, 'Sunil');
  assert.equal(plan.opens, 'Priya', 'he cannot get the first card in his first round back');
  assert.equal(plan.firstDeal, 5);
  assert.equal(plan.nextDealerOverride, null);
  const outIds = new Set(Object.keys(outs));
  assert.equal(reentrySeatLine(plan, 'Sunil', outIds, name), 'Sunil keeps seat 3 and deals round 5.');
  assert.equal(reentrySeatHint(plan, 'Sunil', outIds, 0, name), 'Sunil comes back at 0 and deals round 5; Priya gets the first card. Tap a name to sit on that person\'s left instead.');
  assert.equal(reentrySeatWarning(plan, 'Sunil', name), null);
  const back: SeatGame = { ...game, poolSeats: { ...game.poolSeats, Sunil: seat(null, 2, 5) } };
  const after5 = poolTable({ ...back, scores: { ...game.scores, Priya: [10, 10, 10, 10, 0], Sunil: [10, 10, 10, 10, 10] }, dealerIds: [...game.dealerIds!, 'Sunil'] });
  assert.equal(firstCard(after5, 5, 'Sunil'), 'Priya');
});

test('057: a re-entry who played the last round and moves pins the round to the dealer due (054\'s pin)', () => {
  // Priya went out in round 2 (she played it); Kiran got its first card. She moves next to Kiran.
  const game: SeatGame = {
    players: SEATS,
    scores: columns(SEATS, 2),
    dealerIds: ['Ravi', 'Meena'],
    nextDealerOverride: null,
    poolSeats: { Ravi: seat(null), Priya: seat(2), Sunil: seat(null), Kiran: seat(null), Meena: seat(null) },
  };
  const back = planReentry(poolTable(game), 2, 'Priya');
  assert.deepEqual(back.players, ['Ravi', 'Sunil', 'Kiran', 'Priya', 'Meena'], 'straight after Kiran');
  assert.equal(back.dealer, 'Kiran');
  assert.deepEqual(back.nextDealerOverride, { playerId: 'Kiran', round: 3, keepsSequence: false }, 'today\'s seats would read Priya as round 2\'s first card');
  assert.equal(back.opens, 'Sunil');
  assert.equal(back.dealersLeft, true);
});

test('057: dealsAfter (a round nobody has played yet) still skips a seat that is out, going down', () => {
  const pool = { players: SEATS, outIds: new Set(['Kiran']) };
  assert.equal(dealsAfter(pool, 'Kiran'), 'Sunil', 'after an out seat, the next seat down that is in');
  assert.equal(dealsAfter({ players: SEATS, outIds: new Set(['Meena']) }, 'Ravi'), 'Kiran', 'below seat 1 wraps to the highest seat still in');
  assert.equal(dealerAfterRound({ players: SEATS }, 1, 'Ravi'), 'Meena', 'with no score columns everyone in counts');
});

test('057: help and the seating tutorial say the deal follows the open card', () => {
  const help = JSON.stringify(HELP_TOPICS);
  assert.doesNotMatch(help, /moves up one seat/, 'D58\'s "up one seat" is gone');
  assert.match(help, /The open card leads\. Nobody.s turn for the first open card is ever skipped/);
  assert.match(help, /this person deals because that person gets the open card/);
  assert.match(help, /Kiran deals round 4 because Sunil gets the open card\./);
  assert.match(help, /If the player due to deal is out of a pool, the next player still in on his left deals/);
  assert.match(help, /title: 'When someone joins or leaves'|"title":"When someone joins or leaves"/);
  assert.match(help, /sits on the left of whoever got the last round.s first open card/);
  assert.match(help, /He never gets the first open card in his first round back/);
  assert.equal(SEATING_STEPS[0].line, 'One card each. The lowest card deals; the highest card gets the first open card and deals next.');
});

test('057: several joiners are seated last pick first, so they read in pick order', () => {
  const screen = read('app/(screens)/games/new.tsx');
  assert.match(screen, /for \(const pickRow of joinOrder\(staged\.filter\(\(p\) => !savedIds\.has\(p\.id\)\), playedRounds\(game\.scores\)\)\)/);
  assert.match(read('utils/addPlayers.ts'), /for \(const joiner of joinOrder\(joiners, roundCount\)\)/, 'the notice plans them the same way');
});

test('057: migration, rollback and replay — written, not applied; same signatures', () => {
  const sql = read('supabase/migrations/057_dealer_anticlockwise.sql');
  assert.match(sql, /Written, not applied to live/);
  assert.match(sql, /create or replace function public\.round_rule_dealer\(p_rotation uuid\[\], p_round integer\)/);
  for (const helper of ['round_rule_dealer(uuid[], integer)', 'round_players(uuid, integer)', 'seat_walk(uuid[], uuid, uuid[], integer)', 'round_first_card(uuid, integer, uuid)', 'dealer_after_first_card(uuid, integer, uuid)', 'dealer_after_round(uuid, integer, uuid)', 'planned_dealer(uuid)', 'pin_round_dealer(uuid, integer, integer, uuid)']) {
    assert.ok(sql.includes(`revoke all on function public.${helper} from public, anon, authenticated;`), `${helper} is internal`);
  }
  assert.ok(!sql.includes('function public.next_in_rotation('), 'next_in_rotation (052) is left as it is');
  for (const fn of ['current_dealer(p_game_id uuid)', 'set_round_dealer(p_game_id uuid, p_round_number integer, p_dealer uuid, p_follow boolean default true)', 'save_round(\n  p_game_id uuid', 'set_seating_order(p_game_id uuid, p_profile_ids uuid[])', 'add_seated_player(p_game_id uuid, p_profile_id uuid, p_label text default null)', 'reenter_player(p_game_id uuid, p_profile_id uuid, p_seat integer default null)']) {
    assert.ok(sql.includes(`create or replace function public.${fn}`), fn);
  }
  assert.ok(!/drop\s+table|delete\s+from|alter\s+table|drop\s+function/i.test(sql), 'functions only, nothing dropped');
  assert.match(sql, /update public\.game_players set reentered_round = v_round \+ 1 where game_id = p_game_id and profile_id = p_profile_id;/, 'a Points join records its round');
  const rollback = read('supabase/rollback/rollback_057_dealer_anticlockwise.sql');
  for (const helper of ['round_rule_dealer\\(uuid\\[\\], integer\\)', 'planned_dealer\\(uuid\\)', 'round_first_card\\(uuid, integer, uuid\\)', 'pin_round_dealer\\(uuid, integer, integer, uuid\\)']) {
    assert.match(rollback, new RegExp(`drop function if exists public\\.${helper};`), helper);
  }
  for (const fn of ['next_in_rotation', 'current_dealer', 'set_round_dealer', 'save_round', 'set_seating_order', 'add_seated_player', 'reenter_player']) {
    assert.match(rollback, new RegExp(`create or replace function public\\.${fn}\\(`), fn);
  }
  assert.match(rollback, /comment on column public\.game_players\.reentered_round is 'Pool only \(041\)/);
  const hook = read('../ci/db/replay-rollbacks.sh');
  assert.ok(hook.includes('rollback_057_dealer_anticlockwise.sql') && hook.includes('057_dealer_anticlockwise'));
  assert.ok(read('supabase/tests/46_dealer_anticlockwise_057.sql').includes('select plan('));
});
