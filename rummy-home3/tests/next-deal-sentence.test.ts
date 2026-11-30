import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { Game, PoolSeat } from '../types/game';
import { rotationFor } from '../utils/dealerRotation';
import { nextDeal, nextDealNote, nextDealSentence } from '../utils/nextDeal';
import { nextDealLine } from '../utils/reentrySeat';
import { roundSavedNote } from '../utils/roundSavedNote';

// Sree (Nov 29): "Wherever someone looks for the next dealer, the app names both people: who deals, and who
// gets the open card." `{Dealer} deals round {N} because {Opens} gets the open card.` (· {Due} is out.)
const src = (p: string) => readFileSync(path.join(process.cwd(), p), 'utf8');
const SEATS = ['Ravi', 'Priya', 'Sunil', 'Kiran', 'Meena'];
const name = (id: string) => id;
const columns = (players: string[], rounds: number, outAfter: Record<string, number> = {}) =>
  Object.fromEntries(players.map((id) => [id, Array.from({ length: Math.min(rounds, outAfter[id] ?? rounds) }, () => 10)]));
const seat = (outRound: number | null): PoolSeat => ({ outRound, reenteredRound: null, reentryScore: null, entries: 1 });

type SeatGame = Pick<Game, 'players' | 'scores' | 'dealerIds' | 'nextDealerOverride' | 'poolSeats' | 'joinedRounds'> & { isComplete?: boolean };
const points = (rounds: number, dealerIds: string[]): SeatGame => ({ players: SEATS, scores: columns(SEATS, rounds), dealerIds, nextDealerOverride: null });

test('normal: Kiran deals round 3 because Sunil gets the open card', () => {
  const game = points(2, ['Ravi', 'Meena']);
  const deal = nextDeal(rotationFor(game), 2);
  assert.deepEqual(deal, { round: 3, dealer: 'Kiran', opens: 'Sunil', due: null });
  assert.equal(nextDealSentence(deal!, name), 'Kiran deals round 3 because Sunil gets the open card.');
  assert.equal(nextDealLine(game, name), 'Kiran deals round 3 because Sunil gets the open card.');
  assert.doesNotMatch(nextDealLine(game, name)!, /deals before/, 'it never says "deals before"');
});

test('due dealer out: Meena deals round 3 because Sunil gets the open card · Kiran is out', () => {
  const game: SeatGame = {
    ...points(2, ['Ravi', 'Meena']),
    poolSeats: { Ravi: seat(null), Priya: seat(null), Sunil: seat(null), Kiran: seat(2), Meena: seat(null) },
  };
  assert.equal(nextDealLine(game, name), 'Meena deals round 3 because Sunil gets the open card · Kiran is out.');
  const deal = nextDeal(rotationFor(game, new Set(['Kiran'])), 2)!;
  assert.equal(deal.due, 'Kiran');
  assert.equal(nextDealNote(deal, name), ' · Meena deals, Sunil opens · Kiran is out');
});

test('a player who is out but not due to deal is not named', () => {
  const game: SeatGame = {
    ...points(2, ['Ravi', 'Meena']),
    poolSeats: { Ravi: seat(2), Priya: seat(null), Sunil: seat(null), Kiran: seat(null), Meena: seat(null) },
  };
  assert.equal(nextDealLine(game, name), 'Kiran deals round 3 because Sunil gets the open card.');
});

test('one player left: the "Only … is left" line stays instead of the sentence', () => {
  const game: SeatGame = {
    ...points(2, ['Ravi', 'Meena']),
    poolSeats: { Ravi: seat(2), Priya: seat(2), Sunil: seat(null), Kiran: seat(2), Meena: seat(2) },
  };
  assert.equal(nextDealLine(game, name), 'Only Sunil is left. Complete the pool, or re-enter someone to keep playing.');
  assert.equal(nextDeal(rotationFor(game, new Set(['Ravi', 'Priya', 'Kiran', 'Meena'])), 2), null, 'the scorecard row stays empty');
});

test('round 1: seat 1 deals and the last seat gets the open card', () => {
  const game = points(0, []);
  assert.equal(nextDealLine(game, name), 'Ravi deals round 1 because Meena gets the open card.');
});

test('completed game: no line', () => {
  assert.equal(nextDealLine({ ...points(2, ['Ravi', 'Meena']), isComplete: true }, name), null);
  const screen = src('app/(screens)/games/[id].tsx');
  assert.match(screen, /const deal = game\.isComplete \? null : nextDeal\(rotation, maxRounds\);/);
  assert.match(screen, /nextDealLine=\{deal \? nextDealSentence\(deal, shortName\) : undefined\}/);
});

test('Points note: "Round 3 saved · Kiran deals, Sunil opens"; Undo stays for 5 seconds', () => {
  const deal = nextDeal(rotationFor(points(2, ['Ravi', 'Meena'])), 2)!;
  assert.equal(roundSavedNote({ savedRound: 2, roundCount: 2, isComplete: false, canScore: true, next: nextDealNote(deal, name) }), 'Round 2 saved · Kiran deals, Sunil opens');
  const screen = src('app/(screens)/games/[id].tsx');
  assert.match(screen, /next: !pool && deal \? nextDealNote\(deal, shortName\) : undefined,/, 'Points only: the pool has its Round saved sheet');
  assert.match(screen, /durationMs=\{ROUND_SAVED_NOTE_MS\}/);
});

test('Scorecard: the sentence sits in the row above the footer; OPENS is never the grey icon', () => {
  const table = src('components/game/ScoreTable.tsx');
  assert.match(table, /testID="score-next-deal"/);
  assert.match(table, /testID=\{hugging \? 'score-table-spacer-row' : 'score-table-next-deal-row'\}/);
  assert.ok(table.indexOf('score-next-deal') < table.indexOf('testID="score-table-footer"'), 'above the footer');
  assert.doesNotMatch(table, /cards-outline/, 'no grey cards icon for OPENS');
  assert.match(table, /color: colors\.onSurface \}\]\}\s*accessibilityLabel="Gets the first open card"/);
  assert.match(src('components/game/RoundSavedSheet.tsx'), /\{nextDealLine\(game, short\)\}/);
});
