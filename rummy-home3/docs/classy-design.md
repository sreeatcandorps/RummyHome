# Classy and quieter: Home without scores, one calm palette

*Dec 2 2026. Pictures and a spec. Nothing is built and nothing is decided.*

Sree, Dec 2, 7:27 PM PT:

> "I'm still not very happy with the design, though. The designs that came back, I think, are overly Indian. Can you cut out the Indian and make it more?
>
> I feel like I don't know why you have too much information in the design. For example, for the games, why are you showing scores? It just looks too busy. I don't think that's even a functionality decision to show scores for the live games. Maybe the round number is a good idea. Showing score makes it look too busy right now, so it kind of ruins the design, I feel like.
>
> What is Claude's suggestion, and how do we make it more classy or"

**The one question (Q66): build this look?** Until you say yes, nothing is built.

**About the scores.** The app has never shown scores on Home. They were in the theme pictures of Nov 27, which added a line of scores to each game. Today's Home is busy in another way: a yellow square, two pills, a type, an icon and an arrow on every game. Both are in the close-up below. The classy look drops all of it and keeps your idea, the round number.

## The suggestion, in three rules

1. **Classy, not themed.** No Indian motifs: no Haveli, Mehfil, truck-art or Pushpa patterns, no ornament borders, no gold. One calm palette: warm off-white paper, near-black ink, the app's deep green as the only accent, and one dark version of the same. Size, weight and space show what matters, not boxes, badges and colours.
2. **Less information.** Each card says one thing. A live game: which game, which round, how many players, when it started. A finished game: which game, who won, when. No scores, no totals, no leader. Fewer borders and pills, grey for what matters less, at most two lines under a name.
3. **Every function stays.** Nothing is removed from the app, only from the Home cards and the top of the Scorecard. Scores stay on the Scorecard and in Results.

## Home: today, and the classy look

The left phone is the real app on Dec 2. The right phone is a drawing of the same six live games.

![Home today beside the classy look, light](mockups/classy-dec2/sheet-home-light.png)

The whole page, top to bottom: live games are white cards; finished games are a plain list under them.

<img src="mockups/classy-dec2/home-light-5-live-whole-page.png" alt="The whole Home page in the classy look" width="360">

![Home today beside the classy look, dark](mockups/classy-dec2/sheet-home-dark.png)

## The two cards, up close

![The live card and the finished card, today and in the classy look](mockups/classy-dec2/sheet-cards.png)

## No live game, one, and five

![Home with no live game, one and five, light](mockups/classy-dec2/sheet-home-states-light.png)

![Home with no live game, one and five, dark](mockups/classy-dec2/sheet-home-states-dark.png)

## The top of the Scorecard

Only the bar changes. The table under it in these pictures is today's real table.

![The top of the Scorecard, today and in the classy look](mockups/classy-dec2/sheet-scorecard-top.png)

## The small phone, with large text

![Home and the Scorecard top on the small phone](mockups/classy-dec2/sheet-small.png)

## Three small questions, each with what I do if you only say "yes, build it"

| | Question | If you do not answer |
| --- | --- | --- |
| 1 | **Players on a live card: a count ("13 players") or initials ("HT · PT · RK · ZZ +9")?** Both are in the close-up. | A count. It is the same length for every game, and four initials out of thirteen say little. |
| 2 | **Keep the dark version?** | Yes. The app has light and dark today (Profile › Appearance); dark gets the same quiet treatment. |
| 3 | **Does this replace the themes people would pick from (D140) and the two Gold themes (#185, #186)?** | Yes: one look, light and dark, and no theme picker. The theme pictures stay as documents. I close neither PR until you say so. |

---

## Reference (you do not need to read this)

### 1. The palette: no new colour, fewer of the ones the app has

Every colour in the pictures is already in `rummy-home3/constants/theme.ts`; `make.mjs` checks each value against that file and stops if one differs. The look is the result of using ten of them and leaving the rest out of these two screens.

| Role | Token in `constants/theme.ts` | Light | Dark | Used for |
| --- | --- | --- | --- | --- |
| Paper | `background` | `#F5F2E8` | `#0C120E` | the page |
| Card | `surface` | `#FFFFFF` | `#141B16` | a live game, Results and My players, the bottom bar |
| Ink | `onSurface` | `#1A1F1B` | `#ECEBE4` | names, headings, labels |
| Grey | `onSurfaceVariant` | `#5A615B` | `#B6BDB4` | the line under a name, dates, counts, ⓘ |
| Hairline | `outlineVariant` | `#E6E1D3` | `#2A322C` | between finished games; the edge of a tile |
| Green, the one accent | `primary` | `#0E4D2A` | `#7FD39F` | New game, the Home button, "Round N", text buttons |
| On green | `onPrimary` | `#FFFFFF` | `#063019` | the label on a green button |
| Button edge | `primaryEdge` | `#083820` | `#3FAF6E` | the 4 dp edge under a green button (as today) |
| Quiet fill | `surfaceSunken` | `#ECE7DA` | `#101712` | the profile button (as today) |
| Red, a warning and not an accent | `error` | `#B4231B` | `#FF978E` | the word "Deleted" |

Left out of Home and the top of the Scorecard (they stay in the file; the table, Add round and Results still use them): `secondaryContainer` and `gameTypes.*.container` (the brass tiles and the yellow number square), `leaderContainer` (the count bubble, the Creator pill), `primaryContainer` (the Active and Round pills, the icon chip beside "Live"), `tertiaryContainer` (the Completed and Admin pills), `surfaceVariant` (the grey box behind Recent, the players pill).

Dark stays the green-black Sree chose on Nov 23 (D71). Lowest text contrast in the pictures: 5.47 : 1 in light (the initials on the profile disc, unchanged from today; grey on paper is 5.69), 8.11 : 1 in dark.

### 2. Type, spacing, corners: the tokens the app has

| Use | Paper variant (`theme.ts`) | Size / line | Weight | Colour |
| --- | --- | --- | --- | --- |
| "Hi Sree" | `headlineSmall` | 24 / 32 | 800 | ink |
| "EZ Score: Rummy", "Scorecard · S1" | the header title, as today | 22 | 800 / 700 | ink |
| A game's name; "Live", "Recent" | `titleMedium` | 18 / 24 | 700 | ink |
| The one line under a name; the Scorecard's line; "No live game." | `bodyMedium` | 16 / 24 | 400, the first word 600 | grey; "Round N" green |
| New game, Results, My players | `labelLarge` | 16 / 20 | 800 on green, 700 on a tile | on green; ink |
| Date and time | `bodySmall` | 14 / 20 | 400 | grey |

Four sizes on Home (24, 18, 16, 14). Nothing under 14; the app's rule is nothing under 13.

| | Token | dp | Where |
| --- | --- | --- | --- |
| Spacing | `spacing.lg` | 16 | page gutter; inside a card, left and right |
| | `spacing.md` | 12 | inside a card, top and bottom; between finished games; under "Hi Sree" and New game |
| | `spacing.sm` | 8 | between cards; between a heading and its games; between the two tiles |
| | `spacing.xl` | 24 | above "Live" and "Recent" (today the boxes do this job) |
| | `spacing.xxs` | 2 | between a name and its line |
| Corners | `radius.lg` | 16 | a live game |
| | `radius.full` | 999 | buttons and tiles (as today) |

No new token. Nothing is a different size from today except the title of a card (the date was the title; now the game is).

### 3. Home: what changes

| On Home today | In the classy look |
| --- | --- |
| The logo on a brass disc, "EZ Score: Rummy", Help | The logo alone; the rest the same |
| "Hi Sree" (D137) | Same |
| New game, green, full width | Same |
| Results and My players: brass pills with icons, the count in a yellow bubble on the corner | White pills, equal halves (D147), words only. The count is a grey number after "My players" |
| "Live · 6" inside a white box, with an icon chip and ⓘ | "Live · 6" on the paper, ⓘ stays. No box, no chip |
| A live game: yellow square with the number, the date as the title, Active pill, Creator or Admin pill, ×N chip, Points / Pool, a people icon and count, an arrow | Line 1: the game ("Pool · P1"), with the date and time at the right. Line 2: "Round 4" in green, then "13 players". "· ×2" in grey when the game is not ×1 |
| "No live game." in the white box | The same words in grey, on the paper |
| Recent: a grey box with an icon chip; cards with Completed, Closed, Awarded and Creator pills | A plain list on the paper, a hairline between games. Line 1: the game and the date. Line 2: who won |
| Show more | Same |
| Requests to link or claim, "Player update", Deleted games | Not drawn. They keep their place and their buttons; they get the same quiet treatment in the build, with their own picture first |
| Bottom bar: Home and your initials | Same |

What a card says in each case:

| Case | The line under the name |
| --- | --- |
| A live game, no round saved yet | "Round 1 · 4 players" (the Scorecard says Round 1 too) |
| 13 to 20 players | "Round 7 · 20 players"; with initials (question 1): the first four, then "+16" |
| A Points game past ×1 | "Round 7 · 20 players · ×2" |
| A finished game, one winner | "Priya won". Points: the highest total. Pool: the lowest score among the players still in, as on Awards |
| A tie | "Sree and Cora tied"; three or more: "3 players tied" |
| A finished game with no rounds | "No rounds" |
| A reopened game | Back under Live, with its round |
| A game in a saved Result (Closed) | In Recent, like any finished game; the Results picker still marks it |
| Someone who can only look | The same card. Today's Home has no "View only" tag either |
| A long number, a date from another year, large text | The date drops under the name; nothing is cut (in the close-up) |
| Offline | Drawn from what the phone already has, as today |

Where each thing that leaves the card can still be found:

- **Active / Completed / Closed / Awarded:** the heading a game sits under says live or finished; the Scorecard's line says "Completed" or "Completed and awarded"; the Results picker still marks Closed and "Give awards first".
- **Creator / Admin:** the foot of the Scorecard ("Creator: …", "Admin: …") and Players · Admins.
- **The arrow:** the whole card is the button, as today. The date now sits where the arrow was.
- **Scores:** never on Home. The Scorecard, the Final screen, Results.

### 4. The top of the Scorecard: what changes

The rule: **a pill is something you can tap; a fact is text.**

| Today | In the classy look |
| --- | --- |
| Back, "Scorecard · S1", Share, Help, ⋮ | Same |
| The yellow square "S1" | Gone. The title already says S1 |
| Pills: Points / Pool, "4 players", "Round 4" | One line: "Round 4 · Points · 4 players", the round in green |
| The Completed / Awarded pill and, under it, a second line "Completed." | One line: "Completed · Points · 4 players" (or "Completed and awarded"). It said the same thing twice |
| The View only pill | "· View only" at the end of the line |
| The Deleted pill | "Deleted" in red at the start of the line; the banner under it is unchanged |
| The ×N chip | Stays a pill: it is a button (it opens the exact points) |
| The Actual / Entered switch under the pills (only past ×1) | Same; not drawn |
| "One player is left in…" under the pills of a pool | Same; not drawn |
| Sideways: no bar at all (D89) | Same |

In the pictures the table starts 8 dp higher on the Pixel 6 (36 dp on a finished game, which had the second line). On the small phone with large text the pills take two rows today and the line takes one, so the table starts about 45 dp higher. Both game types use the same line; a pool reads "Round 2 · Pool · 4 players".

### 5. What does not change

- Every screen other than Home and the top of the Scorecard. The table, Standings, Add round, Results, Awards, Players · Admins, Profile, Sign in, the share pages and the PDFs are as they are. If you like this look, each of them gets its own picture before it is touched.
- Every button, word and place to tap on Home: New game, Results, My players, Help, the two ⓘ tips, Show more, the bottom bar, the request cards, Deleted games.
- The date format (A06), the game numbers (S1, P1), "Hi Sree" and the logo (D137), the equal tiles (D147), Home sideways (D147), the screen titles (A02).
- Light and dark and where you switch them (Profile › Appearance; new installs start on Light, D137).
- No new font. No new colour. No new library.

### 6. What I would change about the brief, and why

- **"When it was last played" is drawn as when the game started.** That is the date the card shows today and the app's one date format (A06); the time is what tells two games of one evening apart. The app does not keep a "last played" time, and adding one is bookkeeping for little gain (D50).
- **The winner on a finished game needs one small server change.** Home does not load scores (that is what keeps it fast), so it cannot work out who won. The build adds the winner to what Home already asks the server for: a migration, written in the build PR and applied to the live app only on Sree's separate yes (D145). Until it is on live, the line reads "7 players".
- **The round number is free.** Home already receives it.
- **The games have no names.** The app knows a game by its type and number, so the card says "Pool · P1". The number stops being a yellow square.

### 7. Decisions this would change, if the answer is yes

Nothing is marked superseded until Sree answers Q66.

| Decision | What happens to it |
| --- | --- |
| D135 (premium Indian colours for Home), D136 (themes from the Pushpa 2 and truck pictures), D140 (users pick two light and two dark themes), Q60, Q61 | Superseded: one look, no theme picker (question 3). #185 and #186 stay open until Sree says to close them |
| D11 ("Games are yellow, results are green") | Bent on Home and the top of the Scorecard: a game is no longer yellow there. Results stay green; inside a result the game columns stay yellow until that screen has its picture |
| D65 (Palette B, Felt & Brass) | Kept, minus the brass on these two screens. The paper, the ink and the green are D65's |
| D71 (dark is green-black) | Kept |
| Sree, Nov 14: Recent sits on a grey surface so Live reads as the thing to tap | Same aim, another way: live games are white cards, finished games a plain list |
| The My players count as a bubble on the corner of the tile | The count stays; the bubble becomes a grey number |
| The ×N chip on a Home card (M18) | The ×N stays, as grey text |

### 8. What building it would touch

- **Home:** a quiet card of its own for Home; the Results picker keeps today's `GameListItem` (it needs the checkbox, the lock and "Give awards first") until it has its own picture. `app/(tabs)/index.tsx` loses the two `SectionCard` boxes; `HomeTile` and the logo disc lose the brass.
- **Scorecard:** the info strip in `app/(screens)/games/[id].tsx` becomes one line of text; the ×N chip, the Actual switch and the deleted banner stay.
- **Server:** the winner of each finished game in `get_home_bundle` (a migration; see §6).
- **Words:** the two Home tips mention "[Active]", "the yellow square" and "the tag"; they and the Help pictures of Home are re-cut.
- **Tests:** the test IDs stay (`game-card-…`, `home-results`, `home-my-players`, `status-tag`, `completed-line`). The device flows read "Round N" and "N players" off the Scorecard's pills in many places, so the build keeps each as its own piece of text or updates the flows; the unit test of the count bubble changes with it.
- **Not in the build:** any other screen, any new colour, any theme switch.

### 9. Where the pictures come from

- **Today:** real screenshots of `main` from CI run [46955427794](https://github.com/sreeatcandorps/RummyHome/actions/runs/46955427794) (Dec 2; the Pixel 6 and the small phone, every job green), kept in `mockups/classy-dec2/today/`. Home in dark has five live games in that run and light has six.
- **The Nov 27 theme picture** in the close-up: `home-premium-v2/gemini/royal-darbar-light.png` (#186).
- **The classy look:** drawn by `mockups/classy-dec2/make.mjs` from `src/mock.html`, in headless Chrome, at each phone's real size: the Pixel 6 at 1080 × 2400 and the small phone at 1080 × 2340 (360 dp wide, text size 1.3, with Android 14's rule that big text grows less than small text). The script stops if a colour is not in `constants/theme.ts`, if any text is under 4.5 : 1, or if any text is cut.
- **The Scorecard pictures** are the new bar drawn above today's real table, cut from the same CI screenshots.

Every picture, in `mockups/classy-dec2/`:

| Picture | Files |
| --- | --- |
| Sheets (today beside the look) | `sheet-home-light`, `sheet-home-dark`, `sheet-cards`, `sheet-home-states-light`, `sheet-home-states-dark`, `sheet-scorecard-top`, `sheet-small` |
| Home, Pixel 6, 1080 × 2400 | `home-light-0-live`, `home-light-1-live`, `home-light-5-live`, `home-light-6-live`, `home-dark-0-live`, `home-dark-1-live`, `home-dark-5-live`, `home-light-5-live-initials`, `home-light-5-live-whole-page` (taller) |
| Home, small phone, 1080 × 2340 | `home-small-light-0-live`, `home-small-light-1-live`, `home-small-light-5-live`, `home-small-dark-0-live`, `home-small-dark-1-live`, `home-small-dark-5-live` |
| Scorecard top over today's table | `scorecard-top-light`, `scorecard-top-dark`, `scorecard-top-completed-light`, `scorecard-top-small-light` |
| The bar alone | `scorecard-bar-viewonly-light`, `scorecard-bar-x10-light`, `scorecard-bar-awarded-light`, `scorecard-bar-deleted-light`, `scorecard-bar-small-dark` |
| One card alone | `card-live-light`, `card-live-dark`, `card-done-light`, `card-done-dark`, `card-live-initials-light`, `card-live-x2-light`, `card-done-tie-light`, `card-live-wrap-small-light` |
