# Stickers on the real screens (v2 — light and dark)

*Dec 5 2026. Drawn by Gemini. Pictures only. Both plans below are recorded and **on hold** (Sree, 9:17 PM: "Let's add both as separate PRs, the 3 PRs and the 5 PRs, and let's put them on hold for now"; D158).*

Sree, Dec 5 2026:

> "These are good. I like the dark one, but we have two: a dark and a light, so maybe I should see both. I also feel like the main logic in the design has not been followed. What is important should be highlighted, and what is not important should not be highlighted, even in the mockups, so we don't disturb all of the work we put in with the design: what is important, what color the active button should be, those kinds of things. It's not even the color, but what should be more prominent. Can you take another stab, keeping all of those things in mind, and give me both a light version and a dark version? I think it's okay to be a little brave ... I need a light and dark format for both. I want to see four screenshots for one screen, one with the existing one plus stickers. Also, can you find relevant stickers? The sticker for my player should probably look like friends hugging each other or something. When you do a pool, it's more like a tournament ... like how they give medals on a stand for first, second, and third. Maybe that should be pool, and then the points are just points ... Maybe we should just use the scorecard for points ... Tell me what kind of stickers we're going to use for everything ... I also noticed that the main icon, the EZ Rummy icon in dark mode, is bad because it doesn't cover the full circle ... Do you think it's also a good idea to create a sticker for that?"

**Which one should the full design follow: A (today's design with stickers) or B (the new look)? Light and dark come together.**

## What you are looking at

Each sheet shows **four phones** in a 2×2 grid, with today's real Dec 2 app in the top-right corner for reference. Every word, number, and button from today is still there.

- **Top row — A (Light & Dark):** today's Felt & Brass light and green-black dark colours, with the new stickers and quieter status labels.
- **Bottom row — B (Light & Dark):** the new look built around the stickers — warm studio paper in light, matte dark graphite in dark, one border level instead of cards inside boxes, and optional `Round N` on live cards (the round numbers in the pictures are samples; today's Home does not show the round).

## Home

![Home: A-light, A-dark, B-light, B-dark](mockups/stickers-dec6/sheet-home.png)

## Home, scrolled to Recent

![Home scrolled to Recent: A-light, A-dark, B-light, B-dark](mockups/stickers-dec6/sheet-home-recent.png)

## Scorecard, a live game

![Scorecard live: A-light, A-dark, B-light, B-dark](mockups/stickers-dec6/sheet-scorecard.png)

## Scorecard, a finished game

![Scorecard finished: A-light, A-dark, B-light, B-dark](mockups/stickers-dec6/sheet-scorecard-completed.png)

## The stickers (one sticker = one meaning)

![Sticker set v2 on light and dark](mockups/stickers-dec6/sticker-sheet.png)

| Sticker | Means | Where | Instead of |
| --- | --- | --- | --- |
| Round jester logo | EZ Score app badge | Top-left of Home | The square icon whose cream corners showed in dark mode |
| Winners podium (1st–2nd–3rd medals) | A Pool game (tournament) | Every Pool card and Pool scorecard | The yellow `P1` square |
| Scorecard & pencil | A Points game | Every Points card and Points scorecard | The yellow `S1` square |
| Trophy | Results | The Results button on Home | The small podium icon |
| Three friends hugging (men) | My players | The My players button on Home | The small people icon |
| Auto-rickshaw | Who deals | Next to `DEALS` on the Scorecard and on the "Round saved" bar | The small crown by `DEALS` (so crown means winner only) |
| Crown | The winner | Top of the winner's column on a finished Scorecard | The small flat crown icon |

**Why `Live · 6` and `Recent` have no stickers:** putting stickers on section headings repeats meanings and pulls attention away from the actual game cards. Keeping those headings quiet makes the game stickers easier to scan.

**Yes on the logo sticker:** turning the jester into a full-circle die-cut sticker fixes the cream corners in dark mode and ties the top of the app into the rest of the sticker set.

## How hard is it? (Sree, Dec 5: "Can I get an estimate on how hard this is going to be, this whole design change? … keeping both.")

I read "keeping both" as **keeping light and dark**. Both estimates include both.

**Today's design with stickers (A, the top row of each screen's four phones): three build PRs, small to medium, no migration.**

| PR | What changes | Size |
| --- | --- | --- |
| 1 | The final stickers (one clean-up pass so they match) and the round jester logo at the top of Home, Sign in and the welcome screens | small |
| 2 | Home: the game card (one shared piece, used by Live, Recent and Deleted games) gets its sticker and number tag; Active, Creator and the type become quiet grey; Results and My players get their stickers | medium |
| 3 | The Scorecard: the score pad or podium at the top, the facts as quiet text, the auto by DEALS, the crown for the winner, the auto on the "Round saved" note | medium |

The three can run at the same time. After them: the Help pictures that show Home or the Scorecard are re-cut, and later the Play screenshots (uploading them needs your yes).

- **Migration:** none. No new library: the stickers are seven small pictures (well under 1 MB in total).
- **Risks:** the stickers on the small phone with large text (each PR is checked there); keeping every word, so the device tests still find "Active", "Creator" and the rest; the sticker art looking like one set, which is the clean-up pass in PR 1.
- **Not changing:** the app icon on the phone's home screen and in Play. That is a separate step if you want it.

**The new look (B, the bottom row of each screen's four phones): about five PRs, medium to large, no migration.** It needs the same three, plus new colours for every screen in light and dark, and Home without the boxes around Live and Recent. So every screen, every Help picture and every Play screenshot has to be redone and checked. "Round N" on the cards needs no migration: each game already stores its round.

Your words, "without changing the theme too much", fit today's design with stickers. (The sticker sheet's two rows are just light and dark.)

## What is loud and what is quiet

Every frame (A and B, light and dark) follows our confirmed design rules: **D65 colour contract** (green/mint = primary action and positive scores, marigold = game identity only, red = negative/destructive, grey = everything else), **B01 one primary pill** (only one filled primary button per screen, plus the active bottom-bar tab), and **B07 totals matter** (totals lead the Scorecard).

- **Home (top & scrolled to Recent):**
  - **Loudest:** `+ New game` — the one filled green (light) / mint (dark) button (D65, B01). Never marigold.
  - **Next:** each live game's identity — the Pool podium or Points scorecard sticker, its marigold game-number tag (`P1`, `S3`), and the bold date/time.
  - **Secondary:** `Results` and `My players` sit as equal halves; in B they are outlined cards so they never compete with `+ New game`.
  - **Quiet:** `Active`, `Creator`, `Pool`/`Points`, `Completed`, `Round N`, and the `43` player count are grey text or low-contrast tags — still readable, no longer loud coloured chips. In B, removing the outer container box leaves one clean border level.
- **Scorecard (live & finished):**
  - **Loudest:** the **totals row** (`+20`, `-90`, `-50`, `+120`) in bold green (positive) and red (negative) under seat-coloured player initials (B07, D65), plus `+ Add round` as the one filled green/mint primary button (B01).
  - **Next:** round scores (soft green tint on each round's winner), the one dealer mark (`auto` + `DEALS`) on a live game, and the winner's `crown` on a finished game. `Complete` stays outlined (B01).
  - **Quiet:** `Points`, `4 players`, `Round 4` / `Completed`, the `Completed.` note, and the Creator / Admin / Game ID footer stay muted grey so non-tappable facts never look like buttons.
