import { lastFirstCard, nextDealer, opensFor } from '@/utils/dealerRotation';

type Table = Parameters<typeof nextDealer>[0];

/** Who deals the next round and who gets its open card; `due` is the player due to deal when he is out. */
export type NextDeal = { round: number; dealer: string; opens: string; due: string | null };

/**
 * The next deal as the app already computes it (`nextDealer`, `opensFor`, D148). Null when nobody can be
 * named: fewer than two players in, or no seats.
 */
export function nextDeal(table: Table, roundCount: number): NextDeal | null {
  const dealer = nextDealer(table, roundCount);
  const opens = opensFor(table, dealer);
  if (!dealer || !opens) return null;
  const last = lastFirstCard(table, roundCount);
  const due = last && last !== dealer && table.outIds?.has(last) ? last : null;
  return { round: roundCount + 1, dealer, opens, due };
}

/** "Kiran deals round 4 because Sunil gets the open card." (· Ravi is out, when the player due to deal is out). */
export function nextDealSentence(deal: NextDeal, name: (id: string) => string): string {
  const out = deal.due ? ` · ${name(deal.due)} is out` : '';
  return `${name(deal.dealer)} deals round ${deal.round} because ${name(deal.opens)} gets the open card${out}.`;
}

/** The Points note's tail: " · Kiran deals, Sunil opens" (· Ravi is out). */
export function nextDealNote(deal: NextDeal, name: (id: string) => string): string {
  const out = deal.due ? ` · ${name(deal.due)} is out` : '';
  return ` · ${name(deal.dealer)} deals, ${name(deal.opens)} opens${out}`;
}
