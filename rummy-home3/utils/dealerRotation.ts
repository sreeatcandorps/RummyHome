/**
 * The deal follows the actual rotation (final launch batch, item 6).
 *
 * Who dealt each saved round is stored with the round (`rounds.dealer_profile_id`, carried
 * to the app as `Game.dealerIds`, one entry per round index). 057 (Q63 → D148, Sree Nov 27-28: "whoever
 * is supposed to get his open card should never be skipped"): the deal moves anticlockwise and the first
 * card is the turn that matters. Round 1: seat 1 deals and the last seat gets the first card. After a
 * round, the first card goes to the next player still in below whoever got it, counting only players who
 * played that round (a newcomer or a re-entry waits one round); the first player still in above him deals,
 * so the dealer can deal twice running when the player due to deal is out. A divider is drawn above each
 * round where the game's first dealer deals again: one full rotation done.
 *
 * 052 (D58, D60): a seat that is out of a pool is skipped, never removed. The Dealer sheet can name who
 * really deals the round being played (`Game.nextDealerOverride`, applied by the server to that round
 * only) or fix a played round, following from there or keeping the sequence.
 *
 * 054 (D70) → 057: a player who joins mid-game sits straight after whoever got the last round's first card
 * (`planJoin`); 056 (D139): so does a player who re-enters a pool, unless the admin picks a seat
 * (`planReentry`).
 *
 * Games saved before 031 (or old local games) have no stored dealers; those rounds are drawn with the
 * seat-order rule the server used then (`seatOrderDealer`), and the next round falls back to
 * `roundRuleDealer`, as `save_round` (057) does.
 */

import type { DealerOverride, Game } from '@/types/game';

/** The round a seat joined (first entry) or came back (re-entry) for: rounds before it are not his. */
export type Entered = { round: number; first: boolean };

type RotationGame = {
  players: string[];
  dealerIds?: (string | null | undefined)[] | null;
  /** Seats skipped by the deal (pool: out). Absent = everyone is in. */
  outIds?: ReadonlySet<string> | null;
  nextDealerOverride?: DealerOverride | null;
  /** Score columns by round index (`Game.scores`): no number for a round = did not play it. Absent = everyone in played. */
  scores?: Readonly<Record<string, readonly (number | null | undefined)[] | undefined>> | null;
  /** Pool `reentered_round`, and Points joins since 057 (`Game.joinedRounds`). */
  entered?: Readonly<Record<string, Entered>> | null;
};

/** Join and re-entry rounds from a loaded game. */
export function enteredFrom(game: Pick<Game, 'poolSeats' | 'joinedRounds'>): Record<string, Entered> {
  const entered: Record<string, Entered> = {};
  Object.entries(game.joinedRounds ?? {}).forEach(([id, round]) => {
    if (round) entered[id] = { round, first: true };
  });
  Object.entries(game.poolSeats ?? {}).forEach(([id, seat]) => {
    if (seat.reenteredRound) entered[id] = { round: seat.reenteredRound, first: seat.entries <= 1 };
  });
  return entered;
}

/** Everything the deal needs from a loaded game; `outIds` = the pool seats that are out. */
export function rotationFor(
  game: Pick<Game, 'players' | 'dealerIds' | 'nextDealerOverride' | 'scores' | 'poolSeats' | 'joinedRounds'>,
  outIds: ReadonlySet<string> | null = null,
): RotationGame & { entered: Record<string, Entered> } {
  return {
    players: game.players,
    dealerIds: game.dealerIds,
    outIds,
    nextDealerOverride: game.nextDealerOverride ?? null,
    scores: game.scores,
    entered: enteredFrom(game),
  };
}

/** The seat-order rule used before 031: who dealt a saved round whose dealer is unknown. */
export function seatOrderDealer(seats: string[], roundIndex: number): string | undefined {
  return seats.length ? seats[roundIndex % seats.length] : undefined;
}

/** Who dealt a saved round: the stored dealer when known, else the seat-order rule. */
export function dealerForRound(game: RotationGame, roundIndex: number): string | undefined {
  const stored = game.dealerIds?.[roundIndex];
  if (stored) return stored;
  return seatOrderDealer(game.players, roundIndex);
}

/** Round `roundIndex` (0-based) by the anticlockwise rule alone: seat 1, then the last seat, then the one before (057 `round_rule_dealer`). */
export function roundRuleDealer(seats: string[], roundIndex: number): string | undefined {
  const n = seats.length;
  return n ? seats[(n - (Math.max(roundIndex, 0) % n)) % n] : undefined;
}

/** The seats the deal goes round: today's order without the seats that are out. */
export function rotationOf(game: Pick<RotationGame, 'players' | 'outIds'>): string[] {
  return game.outIds ? game.players.filter((id) => !game.outIds!.has(id)) : game.players;
}

/**
 * The seat before `after` in the rotation (a round nobody has played yet, where everyone in counts).
 * When `after` is not in it (out, or gone), the next seat down that is, in the full order; below seat 1
 * wraps to the last seat. No dealer yet: seat 1.
 */
export function dealsAfter(game: Pick<RotationGame, 'players' | 'outIds'>, after: string | null | undefined): string | undefined {
  const rotation = rotationOf(game);
  if (!rotation.length) return undefined;
  if (!after) return rotation[0];
  const at = rotation.indexOf(after);
  if (at >= 0) return rotation[(at - 1 + rotation.length) % rotation.length];
  const inFull = game.players.indexOf(after);
  if (inFull < 0) return rotation[0];
  const n = game.players.length;
  for (let step = 1; step <= n; step += 1) {
    const candidate = game.players[(inFull - step + n) % n];
    if (rotation.includes(candidate)) return candidate;
  }
  return rotation[0];
}

/** The seat before `dealer` that is still in: who gets the first open card of the round he deals (D58). */
export function opensFor(game: Pick<RotationGame, 'players' | 'outIds'>, dealer: string | null | undefined): string | undefined {
  const rotation = rotationOf(game);
  if (!dealer || rotation.length < 2) return undefined;
  const at = rotation.indexOf(dealer);
  if (at < 0) return undefined;
  return rotation[(at - 1 + rotation.length) % rotation.length];
}

/**
 * The first seat among `among` going down (-1) or up (+1) from `from`, wrapping, `from` itself last
 * (057 `seat_walk`). Undefined when `from` is not at the table or `among` is empty.
 */
export function seatWalk(seats: readonly string[], from: string | null | undefined, among: readonly string[], step: -1 | 1): string | undefined {
  const n = seats.length;
  const at = from ? seats.indexOf(from) : -1;
  if (at < 0 || !among.length) return undefined;
  const set = new Set(among);
  for (let k = 1; k <= n; k += 1) {
    const seat = seats[(((at + step * k) % n) + n) % n];
    if (set.has(seat)) return seat;
  }
  return undefined;
}

/**
 * Who played round `round` (1-based; 057 `round_players`): a number in that round's column, not counting a
 * seat that joined after it (Points newcomers carry zeros for the rounds before they joined).
 */
export function playedRound(game: Pick<RotationGame, 'players' | 'scores' | 'entered'>, round: number): string[] {
  if (!game.scores) return [];
  return game.players.filter((id) => {
    if (typeof game.scores?.[id]?.[round - 1] !== 'number') return false;
    const entered = game.entered?.[id];
    return !(entered && entered.first && entered.round > round);
  });
}

/** Who played round `round`; with no score columns, everyone in who had joined by then. */
const playedOrIn = (game: RotationGame, round: number) => {
  const played = playedRound(game, round);
  if (played.length) return played;
  return rotationOf(game).filter((id) => {
    const entered = game.entered?.[id];
    return !(entered && entered.first && entered.round > round);
  });
};

/** Who got round `round`'s first card when `dealer` dealt it: the seat before him among the players of that round. */
export function firstCard(game: RotationGame, round: number, dealer: string | null | undefined): string | undefined {
  return seatWalk(game.players, dealer, playedOrIn(game, round), -1);
}

/**
 * Who deals round `round` + 1 when `first` got round `round`'s first card (D148): the next first card is the
 * next seat below him that played round `round` and is in for the next (a re-entry for it waits a round),
 * and the first seat in above that deals.
 */
export function dealerAfterFirstCard(game: RotationGame, round: number, first: string | null | undefined): string | undefined {
  if (!first) return undefined;
  const played = new Set(playedOrIn(game, round));
  const inNext = playedOrIn(game, round + 1);
  const counted = inNext.filter((id) => played.has(id) && game.entered?.[id]?.round !== round + 1);
  const nextFirst = seatWalk(game.players, first, counted.length ? counted : inNext, -1);
  return seatWalk(game.players, nextFirst, inNext, 1);
}

/** Who deals round `round` + 1 when `dealer` dealt round `round` (057 `dealer_after_round`). */
export function dealerAfterRound(game: RotationGame, round: number, dealer: string | null | undefined): string | undefined {
  return dealerAfterFirstCard(game, round, firstCard(game, round, dealer));
}

/** Who got the first card of the last saved round. */
export function lastFirstCard(game: RotationGame, roundCount: number): string | undefined {
  return roundCount > 0 ? firstCard(game, roundCount, dealerForRound(game, roundCount - 1)) : undefined;
}

/**
 * Who the rule says deals the next round (`roundCount` rounds already saved), ignoring any override
 * (057 `planned_dealer`); no rounds yet → seat 1 of the rotation. A last dealer who has left the game
 * falls back to the round rule, as the server does.
 */
export function plannedDealer(game: RotationGame, roundCount: number): string | undefined {
  const rotation = rotationOf(game);
  if (!rotation.length) return undefined;
  if (roundCount <= 0) return rotation[0];
  const last = game.dealerIds?.[roundCount - 1];
  const next = last && game.players.includes(last) ? dealerAfterRound(game, roundCount, last) : undefined;
  return next ?? roundRuleDealer(rotation, roundCount);
}

/** Who deals the next round: the Dealer-sheet override for that round when it names a seat in play, else the plan. */
export function nextDealer(game: RotationGame, roundCount: number): string | undefined {
  const override = game.nextDealerOverride;
  if (override && override.round === roundCount + 1 && rotationOf(game).includes(override.playerId)) return override.playerId;
  return plannedDealer(game, roundCount);
}

/**
 * Round indexes (0-based) that start a new rotation: every round after the first where the
 * first round's dealer deals again. The scorecard draws a divider above each of them.
 * With seats A B C and dealers A C B A C B A the result is [3, 6]; if D joined after round
 * 3 and dealers are A C B A C B D A the result is [3, 7] (the second rotation is longer).
 */
export function rotationStarts(game: RotationGame, roundCount: number): number[] {
  if (roundCount < 2) return [];
  const first = dealerForRound(game, 0);
  if (!first) return [];
  const starts: number[] = [];
  for (let round = 1; round < roundCount; round += 1) {
    if (dealerForRound(game, round) === first) starts.push(round);
  }
  return starts;
}

/** `dealerIds` after saving round `roundIndex` with `dealerId` (local games keep the list themselves). */
export function withDealer(dealerIds: (string | null | undefined)[] | null | undefined, roundIndex: number, dealerId: string | undefined): (string | null)[] {
  const next: (string | null)[] = (dealerIds ?? []).map((id) => id ?? null);
  while (next.length < roundIndex) next.push(null);
  next[roundIndex] = dealerId ?? null;
  return next;
}

// ---------- the Dealer sheet (052, D60) ----------

export type DealerChange = {
  /** 1-based round: a played one, or roundCount + 1 for the round being played. */
  round: number;
  dealerId: string;
  /** true = follow from here (every later round is re-dealt); false = this round only. */
  follow: boolean;
};

export type DealerPlan = {
  /** `dealerIds` after the change (played rounds only; the next round is not stored). */
  dealerIds: (string | null)[];
  /** The override the server keeps for the round being played, or null when nothing is pending. */
  nextDealerOverride: DealerOverride | null;
  /** The round after the one changed: who deals and who opens. */
  after: { round: number; dealer: string | undefined; opens: string | undefined };
};

/**
 * What a Dealer-sheet change does, worked out the way `set_round_dealer` and `save_round` (052) do
 * it, so the sheet can show the consequence before Done and a local game can apply it itself.
 */
export function planDealerChange(game: RotationGame, roundCount: number, change: DealerChange): DealerPlan {
  const dealerIds: (string | null)[] = Array.from({ length: roundCount }, (_, i) => dealerForRound(game, i) ?? null);
  const nextRound = roundCount + 1;
  const rotation = rotationOf(game);
  if (change.round === nextRound) {
    const planned = plannedDealer(game, roundCount);
    const nextDealerOverride: DealerOverride | null =
      change.follow && change.dealerId === planned ? null : { playerId: change.dealerId, round: nextRound, keepsSequence: !change.follow };
    const dealer = dealerAfterRound(game, nextRound, change.follow ? change.dealerId : planned);
    return { dealerIds, nextDealerOverride, after: { round: nextRound + 1, dealer, opens: opensFor(game, dealer) } };
  }
  const index = change.round - 1;
  const old = dealerIds[index];
  dealerIds[index] = change.dealerId;
  if (change.follow) {
    let prev: string | undefined = change.dealerId;
    for (let i = index + 1; i < roundCount; i += 1) {
      prev = dealerAfterRound(game, i, prev) ?? roundRuleDealer(rotation, i);
      dealerIds[i] = prev ?? null;
    }
    const dealer = dealerAfterRound(game, roundCount, prev);
    return { dealerIds, nextDealerOverride: null, after: { round: nextRound, dealer, opens: opensFor(game, dealer) } };
  }
  if (change.round === roundCount) {
    // Keep the sequence on the last round: the next round goes on from the dealer the card had.
    const dealer = dealerAfterRound(game, roundCount, old);
    const nextDealerOverride = dealer ? { playerId: dealer, round: nextRound, keepsSequence: false } : null;
    return { dealerIds, nextDealerOverride, after: { round: nextRound, dealer, opens: opensFor(game, dealer) } };
  }
  const dealer = nextDealer(game, roundCount);
  return { dealerIds, nextDealerOverride: game.nextDealerOverride ?? null, after: { round: nextRound, dealer, opens: opensFor(game, dealer) } };
}

// ---------- joining mid-game (054, D70 → 057, D148) ----------

/**
 * After a join or a re-entry (057 `pin_round_dealer`): today's seats can misread who got the last round's
 * first card once someone who played it moves next to him, so when the plan from today's seats is not the
 * dealer due from `first`, the round being played is pinned to that dealer (follow). A Dealer-sheet pick
 * for that round stays.
 */
function pinAfterSeating(after: RotationGame, roundCount: number, first: string | undefined): DealerOverride | null {
  const kept = after.nextDealerOverride ?? null;
  if (roundCount <= 0 || !first) return kept;
  if (kept && kept.round === roundCount + 1 && rotationOf(after).includes(kept.playerId)) return kept;
  const due = dealerAfterFirstCard(after, roundCount, first);
  if (due && due !== plannedDealer(after, roundCount)) return { playerId: due, round: roundCount + 1, keepsSequence: false };
  return kept;
}

export type JoinPlan = {
  /** The seat order with the newcomer in it. */
  players: string[];
  /** The newcomer's seat, 0-based. */
  seat: number;
  /** Who deals the round being played once he is seated; undefined before round 1. */
  dealer: string | undefined;
  /** Who got the last round's first card: he sits straight after this seat. */
  first: string | undefined;
  nextDealerOverride: DealerOverride | null;
  /** `entered` with the newcomer's join round. */
  entered: Record<string, Entered>;
};

/**
 * Where a player who joins sits, the way `add_seated_player` (057) does it: before round 1 the last seat;
 * after that straight after whoever got the last round's first card, still in or not (D148: "Anytime a new
 * player comes in, he comes and sits to the left of the new dealer"). That player in, he deals and the
 * newcomer gets cards last; out, the newcomer deals. Nobody's turn for the first card moves. Two joiners in
 * a row both land straight after the same seat, so the second ends up nearer it (`joinOrder` seats a pick
 * list so it reads in pick order).
 */
export function planJoin(game: RotationGame, roundCount: number, joinerId: string): JoinPlan {
  const first = lastFirstCard(game, roundCount);
  const at = first ? game.players.indexOf(first) : -1;
  const seat = at >= 0 ? at + 1 : game.players.length;
  const players = [...game.players.slice(0, seat), joinerId, ...game.players.slice(seat)];
  const entered = { ...(game.entered ?? {}) };
  if (roundCount > 0) entered[joinerId] = { round: roundCount + 1, first: true };
  const after = { ...game, players, entered };
  const nextDealerOverride = pinAfterSeating(after, roundCount, first);
  const dealer = roundCount > 0 ? nextDealer({ ...after, nextDealerOverride }, roundCount) : undefined;
  return { players, seat, dealer, first, nextDealerOverride, entered };
}

/**
 * The order to seat several joiners so they sit in `picked` order: once rounds exist each one lands
 * straight after the same seat, pushing the earlier ones along, so they are seated last pick first.
 */
export function joinOrder<T>(picked: readonly T[], roundCount: number): T[] {
  return roundCount > 0 ? [...picked].reverse() : [...picked];
}

// ---------- re-entering a pool (056, D139 → 057, D148) ----------

export type ReentryPlan = {
  /** The round being played (saved rounds + 1); everything below is for it. */
  round: number;
  /** The seat order with him in his new seat. */
  players: string[];
  /** His seat before and after, 0-based. */
  from: number;
  seat: number;
  /** Straight after whoever got the last round's first card, 0-based: where he sits unless the admin picks a seat. */
  defaultSeat: number;
  /** He ends up straight after the dealer among the seats still in: cards last this round, and he deals last. */
  dealersLeft: boolean;
  /** Who deals the round being played once he is back (him, when the seat before his is out). */
  dealer: string | undefined;
  /** Who opens the round being played once he is back (D58); never him (D148). */
  opens: string | undefined;
  /** The first round he deals if nobody else goes out. */
  firstDeal: number | undefined;
  nextDealerOverride: DealerOverride | null;
};

/**
 * Where a player who re-enters sits, the way `reenter_player` (057) does it: by default straight after
 * whoever got the last round's first card, as a newcomer sits (D148). Already there (only out seats between
 * them): he stays. `seat` (0-based) is a seat the admin picked. In any seat he is not counted for the next
 * first card until he has played a round, so he may deal but never opens his first round back.
 */
export function planReentry(game: RotationGame, roundCount: number, playerId: string, seat?: number): ReentryPlan {
  const outIds = new Set(game.outIds ?? []);
  outIds.add(playerId);
  const before = { ...game, outIds };
  const first = lastFirstCard(before, roundCount);
  const from = game.players.indexOf(playerId);
  const rest = game.players.filter((id) => id !== playerId);
  const n = game.players.length;

  let defaultSeat = from;
  if (first && from >= 0 && first !== playerId) {
    const inPlay = new Set(rotationOf(before));
    let i = game.players.indexOf(first);
    do i = (i + 1) % n; while (game.players[i] !== playerId && !inPlay.has(game.players[i]));
    if (game.players[i] !== playerId) defaultSeat = rest.indexOf(first) + 1;
  }
  if (seat !== undefined && (!Number.isInteger(seat) || seat < 0 || seat >= n)) throw new Error(`Seat must be 1 to ${n}.`);
  const target = from < 0 ? from : seat ?? defaultSeat;
  const players = from < 0 ? game.players : [...rest.slice(0, target), playerId, ...rest.slice(target)];
  const backIn = new Set(outIds);
  backIn.delete(playerId);
  const after: RotationGame = { ...game, players, outIds: backIn, entered: { ...(game.entered ?? {}), [playerId]: { round: roundCount + 1, first: false } } };
  const nextDealerOverride = pinAfterSeating(after, roundCount, first);
  const table = { ...after, nextDealerOverride };
  const dealer = nextDealer(table, roundCount);
  const opens = opensFor(table, dealer);

  let firstDeal: number | undefined = dealer === playerId ? roundCount + 1 : undefined;
  let prev = nextDealerOverride?.keepsSequence && nextDealerOverride.round === roundCount + 1 ? plannedDealer(after, roundCount) : dealer;
  for (let step = 1; !firstDeal && prev && step <= players.length; step += 1) {
    prev = dealerAfterRound(table, roundCount + step, prev);
    if (prev === playerId) firstDeal = roundCount + 1 + step;
  }
  const dealersLeft = Boolean(dealer) && dealer !== playerId && neighboursIn(after, playerId).before === dealer;
  return { round: roundCount + 1, players, from, seat: target, defaultSeat, dealersLeft, dealer, opens, firstDeal, nextDealerOverride };
}

/** The seats still in on either side of `playerId` (out seats skipped), or undefined when there is nobody else. */
export function neighboursIn(game: Pick<RotationGame, 'players' | 'outIds'>, playerId: string): { before: string | undefined; after: string | undefined } {
  const rotation = rotationOf(game);
  const at = rotation.indexOf(playerId);
  if (at < 0 || rotation.length < 2) return { before: undefined, after: undefined };
  return { before: rotation[(at - 1 + rotation.length) % rotation.length], after: rotation[(at + 1) % rotation.length] };
}
