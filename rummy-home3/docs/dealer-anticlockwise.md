# The dealer moves anticlockwise (Q63, Sree Nov 27 2026)

Status: **built on branch `cursor/dealer-anticlockwise-f877`, reworked to Sree's seating rule (D148, §4b): the deal
and the newcomer's seat follow the first card. Migration 057 edited in place, written, not applied anywhere.** Live
gets 057 only on Sree's separate yes to it, from merged `main`, after the local-DB CI suite passed (AGENTS.md).

## 1. Sree's words and how we read them

| Sree said (Nov 27, 7:20 PM PT, verbatim) | Read as |
| --- | --- |
| "Which way the dealer moves after each round? Oh yeah, the dealer always moves counterclockwise. It's always counterclockwise because whoever gets the open card gets to deal, and then when he deals, he's also dealing counterclockwise. The dealer also moves counterclockwise." | After each round the deal passes to the player who got that round's first open card: the next seat anticlockwise from the dealer, i.e. the seat **before** the dealer in seat order (seat 1 → seat N → N−1 → … → 2 → 1). Out seats (pool) are skipped, as today. |

On the circle (D138) seat N is at the top, the seats count down anticlockwise, and seat 1 is one step right of the
top. Anticlockwise from seat k is seat k − 1 (seat 1 wraps to seat N). The cards already went that way (D58: the
first open card goes to the seat before the dealer); now the dealer's job follows them.

**Supersedes:** D58's "the deal moves up one seat each round" (the next dealer is now the seat *before* the last
dealer still in; D58's open-card rule and "skipped, never removed" stand). **Changes the seat** that D70 (joins,
054) and D139 (re-entries, 056) call "the dealer's left" (section 4). The Main agent writes the D-row.

## 2. Before and after: five players, six rounds

Seats: Ravi 1 (lowest card, deals round 1), Priya 2, Sunil 3, Kiran 4, Meena 5 (highest card, at the top).

| Round | Before (D58): deals | opens | After (057): deals | opens |
| --- | --- | --- | --- | --- |
| 1 | Ravi (1) | Meena (5) | Ravi (1) | Meena (5) |
| 2 | Priya (2) | Ravi (1) | **Meena (5)** | Kiran (4) |
| 3 | Sunil (3) | Priya (2) | **Kiran (4)** | Sunil (3) |
| 4 | Kiran (4) | Sunil (3) | **Sunil (3)** | Priya (2) |
| 5 | Meena (5) | Kiran (4) | **Priya (2)** | Ravi (1) |
| 6 | Ravi (1) | Meena (5) | Ravi (1) | Meena (5) |

Both ways everyone deals once and opens once every five rounds. What changes is who follows whom: before, the
Dealer mark stepped one disc **clockwise** each round while the cards went anticlockwise; now the player who opened
round *r* deals round *r* + 1, and the mark walks anticlockwise with the cards.

Pool (D148, §4b case 2): when Kiran (4), who got round 2's first card, is out, Sunil (3) gets round 3's first card
and Meena (5), the first seat still in on Sunil's left, deals again. Nobody loses a turn at the first card.

## 3. Every place "who deals next" is worked out

| Where | What it does | Change (as built, D148) |
| --- | --- | --- |
| `round_players`, `seat_walk`, `round_first_card`, `dealer_after_first_card`, `dealer_after_round`, `planned_dealer`, `pin_round_dealer` | the rule, server side | **057, new, internal** (no grant to anon or signed-in users). **058** (Dec 1) rewrites `round_players` only, for speed: the same answers, found through the live-round index instead of reading every score of the game once per seat |
| `next_in_rotation` (052) | the dealer after p_after | no longer called by anything; left as 052 wrote it |
| `current_dealer` (052 body) | who deals the round being played | **057**: the Dealer-sheet override when valid, else `planned_dealer` |
| `set_round_dealer` (052 body) | the Dealer sheet's "Round 7: X deals", the follow chain, its log line | **057**: every "dealer after" is `dealer_after_round` |
| `save_round` (052 body) | stores each new round's dealer; the "this round only" chain | **057**: the dealer is `dealer_after_round` from the last live round; "this round only" pins the round after from the planned dealer once this round is saved; `round_rule_dealer` for a game with no stored dealer |
| `set_seating_order` (044) | `nextDealer` in its return value and Log row | **057**: `planned_dealer` in the new order |
| `add_seated_player` (054) | a joiner's seat | **057**: straight after last round's first card; a Points join records its round in `reentered_round` (entries 1) |
| `reenter_player` (056) | a re-entry's default seat, the Log's "(left of X)" | **057**: straight after last round's first card unless a seat is picked; the round is pinned when his move hides who got that card |
| `utils/dealerRotation.ts` | the app's single rule | `playedRound`, `seatWalk`, `firstCard`, `dealerAfterFirstCard`, `dealerAfterRound`, `plannedDealer`, `planDealerChange`, `planJoin`, `planReentry`, the same pin; `rotationFor` builds the input from a loaded game |
| scorecard DEALS / OPENS, rotation dividers | `nextDealer` / `opensFor` / `rotationStarts` | given the score columns and join / re-entry rounds |
| the circle's Dealer mark, "X deals round N" | `nextDealerFor` (`utils/seating.ts`) | given the same, through the Seating sheet |
| Round saved, Points note, scorecard row (D150): "X deals round 5 because Y gets the open card." | `nextDeal` (`utils/nextDeal.ts`), `nextDealLine` (`utils/reentrySeat.ts`) | "· Kiran is out." when the player due to deal is out |
| Re-entry line, hint, warning, "Back in … left of X" | `utils/reentrySeat.ts` | "Sunil keeps seat 3 and deals round 5" when he deals; the hint says who gets the first card |
| Add players notice | `joinSeatNotice` | "Tara sits at seat 5, between Kiran and Meena, and deals round 3" when she deals |
| Offline / local games | `services/games.ts` via `dealerRotation` | the same rule; a local Points join keeps its round in `Game.joinedRounds` |
| Shared scorecard page (`public/scorecard.html`), `get_game_bundle`, `public_scorecard` | stored dealers only | none |
| Help (Order of players, Who deals first?, joins, re-entries), the Players tip | copy | nobody's turn for the first open card is skipped; the dealer can deal twice running; newcomers sit after the last first card |

Played rounds keep the dealer they were saved with; only the next deal follows the new rule. Pre-031 rounds with no
stored dealer are still drawn with the old seat-order rule (`seatOrderDealer`), because that is who dealt them.

## 4. "Left of the dealer" for joins and re-entries — checked

D70 and D139 promise: the newcomer (or the player coming back) **deals last** and **nobody's turn moves**. Under the
old rotation the seat before the dealer did both, *and* got the first open card of the round being played. Under the
new rotation **those come apart**, so it cannot stay "the seat that deals last, i.e. the one that gets the first open
card":

- The seat **before** the dealer (054's seat) gets the first open card of the round being played and therefore
  **deals next**. A newcomer there would jump the queue and every other player would deal one round later.
- The seat **after** the dealer (his own left hand, sitting at the table; one disc clockwise from him on the
  screen) gets his cards **last** this round, opens the second-to-last round of the cycle and **deals last**.
  Nobody else's deal moves; only the dealer's own next open card comes one round later, after the newcomer's.

**057 uses the seat after the dealer.** It keeps D70's meaning ("deals last, nobody's turn moves") and matches Sree's
words literally: "they have to always sit to the left side of the person that is dealing" — for someone in the
dealer's chair facing the table, the clockwise neighbour is on his left. The copy keeps "left of the dealer".

Worked example (the table above, rounds 1–2 played; Kiran deals round 3). Tara joins:

| | Seats after the join | Round 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 057: after the dealer | Ravi 1, Priya 2, Sunil 3, Kiran 4, **Tara 5**, Meena 6 | Kiran deals, Sunil opens | Sunil | Priya | Ravi | Meena (Tara opens) | **Tara** (Kiran opens) | Kiran |
| 054's seat kept (not built) | …, Sunil 3, **Tara 4**, Kiran 5, Meena 6 | Kiran deals, **Tara opens** | **Tara** | Sunil | Priya | Ravi | Meena | Kiran |

The pin stays: the newcomer lands between this round's dealer and last round's (Meena), so the seat before Meena
would be Tara; the round being played is pinned to Kiran with the Dealer-sheet override (052), exactly as 054 did.

- **Joins (054 → 057):** once a round is saved, the newcomer takes the dealer's seat + 1 and everyone after moves up
  one. The old "dealer at seat 1 → the last seat" exception is gone (seat + 1 is always next to him). Before round 1
  nothing changes: the last seat (see question 2).
- **Several newcomers at once:** each call sits its player straight after the dealer, so the app seats the picks in
  reverse order; they end up in pick order going round from the dealer, and "R K and C D sit at seats 4–5" stays true.
- **Re-entries (056 → 057):** the default is the seat after the dealer among the seats still in, worked out with him
  out of his old seat. "Already there" means only out seats (or none) between the dealer and him going *up*. The
  pin is unchanged. The Log line's "(left of X)" names the seat still in just before him. A tap on a name in the
  strip sits him straight after that person.

On the circle the newcomer used to appear between the dealer and the top (§11.2 item 3); now he appears one disc
clockwise from the dealer (with seat 1 dealing, between Ravi and Priya, below Ravi on the right).

**Since D148 (§4b) the anchor is last round's first card, not the dealer.** While that player is still in he is the
dealer, so nothing above changes. A newcomer has not played a round, so the seats still show who got that card and
nothing is pinned. Only a re-entry who played the last round and moves next to that player pins the round (§4b).

## 4b. Where a newcomer sits: Sree's rule (Nov 28, Q65 → D148)

Sree (Nov 28, 7:44 PM PT, verbatim), first: "No, let's talk about where the newcomer sits". Then:

> "Okay, usually what decides where a person sits is more about who's supposed to get the open card. Whoever gets
> dealt first shouldn't change. That should be the main theme, no matter what. Everybody gets a fair chance at
> getting the cards first. Whoever deals to the right is the person that gets the first cards, the first chance to
> play. That is the most important guiding principle in this game. […] Anytime a new player comes in, he comes and
> sits to the left of the new dealer. This is the basic case, but there can be a case where, let's say, the person
> that was dealing quits the game. He's supposed to deal, but he quit. What happens is the person to the left is
> going to be the new dealer now. […] where that dealer, whoever was supposed to deal, is gone, this new guy comes
> in, and he takes that seat and starts dealing. […] only one person's left. Let's say he already had his open card,
> […] If I rejoin, I will still have to deal […] When you rejoin, you're not supposed to get an open, and you can't
> get the first card, so you have to sit down and deal. […] Whoever is rejoining will have the lesser preference for
> who gets the open card. Whoever is already in the game gets a higher preference, but the most important thing is
> whoever is supposed to get the actual open card based on whoever is left in the game. […] Whoever is supposed to
> get his open card should never be skipped."

### The rules, as we would write them

1. **The first card is the turn that matters.** It goes round anticlockwise, one player at a time, among the players
   still in. Nobody's turn for it is ever skipped. A shrinking table can give someone an extra one; it never costs
   anyone one (D58's principle, restated).
2. **Who gets it next round:** the next player still in, anticlockwise from whoever got it this round. Only players
   who played this round count. A newcomer or a player coming back is not counted until he has played one round.
3. **Who deals:** the first player still in on that person's left. Normally that is whoever got the first card last
   round ("whoever gets the open card gets to deal", D142). If that player is out, the next one on his left deals,
   even if he dealt last round too.
4. **A newcomer sits on the left of the player who got this round's first card** (the "new dealer"). If that player
   is still in, he deals and the newcomer gets his cards last. If he is out, the newcomer is now the first player on
   the next first card's left, so the newcomer deals (rule 3).
5. **A pool player coming back in** sits by rule 4 by default. The group can still tap another seat or keep his old
   one, with a warning rather than a refusal (D50, D139). Whatever the seat, rule 2 means he never gets the first card
   in his first round back.
6. **Unchanged:** played rounds keep their dealers; the Dealer sheet still overrides ("this round only" / "follow from
   here"); before round 1 a newcomer takes the last seat.

### Four cases, five players

Seats Ravi 1, Priya 2, Sunil 3, Kiran 4, Meena 5 (Meena at the top). Round 1: Ravi deals, Meena gets the first card.
Round 2: Meena deals, Kiran gets the first card.

| Case after round 2 | Rule says, round 3 | Live app today (052 / 054 / 056; the dealer moves clockwise) | #189 before the rework | #189 as built now (057, D148) |
| --- | --- | --- | --- | --- |
| **1. Tara joins** | Tara sits on Kiran's left. Kiran deals, Sunil gets the first card, Tara gets hers last. | Tara sits on the dealer's right and gets the first card ✗ | ✓ same | ✓ Tara seat 5; Kiran deals, Sunil gets the first card; Sunil deals round 4 |
| **2. Kiran is out** (pool) | Sunil is due the first card; Kiran is out, so Meena, next on his left, deals again. | nobody loses a first card ✓ (but the dealer moves clockwise) | Sunil deals, Priya gets the first card: Sunil loses his ✗ | ✓ Meena deals again, Sunil gets the first card |
| **3. Kiran is out and Tara joins** | Tara sits in Kiran's place, on his left, and deals; Sunil gets the first card. | Tara gets the first card ✗ | Sunil deals, Tara sits on his left and gets cards last; Sunil loses his first card ✗ | ✓ Tara seat 5, deals; Sunil gets the first card |
| **4. Only Priya is left; she just got the first card; Sunil comes back** | Priya gets the first card again; Sunil deals. | Sunil sits on the dealer's right and can get the first card ✗ | Priya deals, Sunil gets the first card ✗ | ✓ Sunil keeps seat 3 and deals; Priya gets the first card |

### What was built (all inside #189; 057 is applied nowhere yet, so it was edited, not a new migration)

- **Who played a round.** A score row in that round, not counting a player who joined after it. A pool's rows are
  already sparse (an out player has none). A Points newcomer gets zeros for the rounds before he joined, so his join
  round is now kept in `game_players.reentered_round` (entries 1), as a pool late join's already was. The app reads
  the same facts from the score columns, `poolSeats` and `Game.joinedRounds`.
- **The rule (server `dealer_after_round`, app `dealerAfterRound`).** Round *r*'s first card is the seat before its
  dealer among the players of round *r*. The next first card is the next seat below that played round *r* and is
  in for *r* + 1, not counting a re-entry for *r* + 1. The first seat in above it deals. `current_dealer`,
  `set_round_dealer`, `save_round` and `set_seating_order` all use it; the Dealer sheet's overrides and the 054 pin
  work as before.
- **Joins and re-entries.** The seat straight after last round's first card, in or out. A re-entry who is already
  there (only out seats between) stays; a picked seat is honoured. Several newcomers read in pick order going up.
- **One pin.** The seats are today's, so a re-entry who played the last round and moves next to its first-card player
  would read as that player. When the plan worked out from today's seats differs from the dealer due, the round being
  played is pinned to that dealer (Dealer-sheet override, follow), as 054 / 056 did. A newcomer never needs it.
- **Copy.** Round saved: "Next: round 3 · Meena deals again: Kiran is out". Join notice: "Tara sits at seat 5,
  between Kiran and Meena, and deals round 3" when she deals; otherwise "— left of the dealer" as before. Re-entry:
  "Sunil keeps seat 3 and deals round 5" with the hint "… Priya gets the first card". Help › Order of players, Who
  deals first?, adding players and re-entries; the Players tip.
- **Tests.** The four cases above in pgTAP 46 and `tests/dealer-anticlockwise-057.test.ts`; `smoke/16` (Zed out:
  Sree deals round 2 again, Priya gets the first card; back in, Zed deals it); `smoke/16b` re-checked against game U's
  real scores (no change to what it asserts).
- No new screens, no signature changes, so old APKs keep working as §5 says.

## 5. Old APKs

No signature changes: `save_round`, `set_round_dealer`, `current_dealer`, `add_seated_player`, `reenter_player` (two
or three arguments) and `set_seating_order` keep their arguments and return shapes. An old APK keeps working: saved
rounds get their dealer from the server, so the scorecard's per-round dealers are right. Until it is updated, its own
"deals next" mark, Round saved line, join notice and re-entry line use the old rule and can name a different player
than the server then stores — a wrong label, not a wrong score, and it corrects itself on the next refresh after the
round is saved. Ship 057 and the APK together.

## 6. Rollback

`supabase/rollback/rollback_057_dealer_anticlockwise.sql` puts back 052's `next_in_rotation`, `current_dealer`,
`set_round_dealer` and `save_round`, 044's `set_seating_order`, 054's `add_seated_player`, 056's `reenter_player` and
041's comment on `reentered_round`, and drops the eight 057 helpers. Safe to run twice; checked to restore every
function body byte for byte. Rounds already saved keep the dealer they were saved with; seats already given stay
where they are; a pin for the round being played is used once, as before. A Points player who joined while 057 was
live keeps his join round in `reentered_round`; nothing before 057 reads it outside a pool. CI's rollback replay rolls 057 back first, checks the old bodies, then
re-applies 057.

058 (speed only) has its own `rollback_058_dealer_speed.sql`: 057's `round_players` body again, the same answers at
the old cost. The replay rolls 058 back first, then 057, and re-applies them in order.

## 7. Tests

- pgTAP `46_dealer_anticlockwise_057.sql` (77 tests): the helpers' shape and grants, `round_rule_dealer`, `seat_walk`,
  the six-round table, **the four cases of §4b** (each checks the seats, who deals round 3, who gets its first card,
  and who deals round 4), a join after round 1 with nothing pinned, a pool skip (the dealer deals again), a Dealer-
  sheet pick followed through, same signatures. The older files are moved to the rule where they assert who deals or
  where someone sits: 21 (rounds 4–6 now score everyone, so the newcomer has played), 32, 35, 38, 43, 44 (joins:
  seat after the first card, two joins in a row, pool) and 45 (re-entries: the default move with the pin, Keep seat,
  a picked seat, the first card at the last seat, already in place with an out seat between).
- pgTAP `47_dealer_speed_058.sql` (40 tests): 058's `round_players` against 057's body on every round of every
  game, after a join, an edited round, an undone round, a short round, an expense row, a viewer's score, a pool out,
  late join and re-entry; and, in a 40-round game, one lookup reads one round row and no more score rows than
  seats × seats (057's body fails that). The timings themselves are the nightly volume cases 107–110
  (`ci/volume/run-volume.mjs`, the 20-player × 500-round pool).
- Unit: `tests/dealer-anticlockwise-057.test.ts` (the table, the four cases through the same functions the screens
  use, the re-entry pin, the copy, the migration files) plus the D70 join, D139 re-entry and Dealer-sheet tests moved
  to the rule; the game U test now runs on the seed's real scores.
- Seeds keep their saved dealers (played rounds never change); only the next deal follows 057. Game U
  (`seed-e2e.sql`) was dealt Sree, Alpha, Bravo, so Alpha deals round 4; with Alpha..Charlie out after it, Foxtrot
  gets round 5's first card and Sree deals. Game F's round 30 was dealt by seat 10, so seat 9 deals round 31.
- Maestro: `smoke/16` (Zed out: "Next: round 2 · Sree deals again: Zed is out"; Zed keeps seat 4 and deals round 2
  once back in), `smoke/16b` (Sree deals round 5; Charlie keeps seat 4; Golf seat 8 → 2; the strip tap is Echo →
  seat 7, then Sree; Hotel from Standings to seat 2), `full/32` (seat 3 got round 1's first card, so the newcomers take
  seats 4–5), `full/51` (Test Hotel deals round 31: seat 9, then seat 10 after the reorder). `smoke/19`, `smoke/24`,
  `full/52` assert round 1 only (seat 1 deals) and do not change; `smoke/23` asserts the sheet with patterns, not
  names. `ci/volume/run-volume.mjs` checks the chain on a race with nobody out, where both rules agree.

## 8. Questions for Sree (each with the default built)

1. **A newcomer sits on the dealer's own left hand (one disc clockwise from him on the circle), gets his cards last
   and deals last; he does not get the first open card straight away. Right?** Default: yes, as built (D70's "deals
   last, nobody's turn moves").
2. **A player added after Start but before round 1 is saved still takes the last seat** — the new top, who gets the
   first open card of round 1 and deals round 2. Default: unchanged (the order is still being set; the admin can move
   him in Order of players).
3. **A Dealer-sheet pick for the round being played, then a newcomer joins.** Default: he still sits after last
   round's first card (rule 4 as written), and the picked dealer deals.
4. **Two re-entries between the same rounds, the first of whom moved.** Default: the second sits straight after the
   first (both after the first-card player, the later one further round), and the first one's pin stays.
5. **Undo of a re-entry.** Default: his seat stays where the re-entry put it (no seat history, D50); the pin set by
   the re-entry stays for the round being played.
