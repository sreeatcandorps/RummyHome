# Stickers on the real screens

*Dec 5 2026. Pictures only. Nothing is built and nothing is decided.*

Sree, Dec 5, after the five sticker ideas from the video he sent:

> "Well I like them but can you try to show it on a real screen where I'm not losing information but still making use of these stickers, and maybe a different design that matches these stickers?"

Earlier, Dec 4 (D155): "I still want an Indian design that's classy, more modern Indian. Everything I got is historical Indian."

**The one question (Q67): make the full designs from A, from B, or from neither?** Until you say, nothing more is drawn and nothing is built.

## What you are looking at

Each picture has three phones:

- **Today:** the real app on Dec 2.
- **A, today's colours with stickers:** the same screen with the stickers in place of the yellow number squares and the small icon chips.
- **B, a look made for the stickers:** dark graphite like the laptop lid in the video, cream label tags, and marigold buttons.

**Nothing is lost.** Every word, number, pill and button of today's screen is on A and B. The script that draws them stops if any word from today's screen is missing.

The Indian part comes from everyday modern things: cutting chai and an auto-rickshaw. There are no old ornaments.

## Home

![Home: today, A and B](mockups/stickers-dec5/sheet-home.png)

## Home, scrolled to Recent

![Home scrolled to Recent: today, A and B](mockups/stickers-dec5/sheet-home-recent.png)

## The Scorecard of a live game

The table is today's table. The stickers sit at the S1 square, next to "DEALS" (the auto: who deals), and on the "Round saved" bar.

![Scorecard, live: today, A and B](mockups/stickers-dec5/sheet-scorecard.png)

## The Scorecard of a finished game

The winner's crown becomes a crown sticker.

![Scorecard, finished: today, A and B](mockups/stickers-dec5/sheet-scorecard-completed.png)

## What each sticker means

One sticker always means the same thing, so a sticker is a quick way to read the screen, not decoration.

| Sticker | Means | Where | Instead of |
| --- | --- | --- | --- |
| Joker and cards | a Pool game; also "live games" | each Pool game, the Live heading | the yellow square, the cards chip |
| Score pad and pencil | a Points game | each Points game, the top of its Scorecard | the yellow square ("S1") |
| Trophy | Results | the Results button | the podium icon |
| Two chai glasses | My players | the My players button | the people icon |
| Crown | finished games, and the winner | the Recent heading, the winner's column | the history chip, the winner's small crown |
| Auto-rickshaw | who deals | next to "DEALS" in the dealer's column; the "Round 3 saved · Zed deals" bar | the small crown by "DEALS" (today the crown means both dealer and winner) |

The game number (P1, S3) sits on a small cream tag stuck to its sticker, so the number is still the first thing you read.

## Questions, each with what I do if you only say "make designs from B" (or A)

| | Question | If you do not answer |
| --- | --- | --- |
| 1 | **A light version of B?** B is dark, like the video. | Draw B in light too (cream paper, the same stickers and tags), because the app has light and dark today. |
| 2 | **Which screens next?** These are Home and the Scorecard. | Add round, Results, Awards, the shared result picture (the sticker collage, idea 4) and the "stick-on" moment when a round is won (idea 3), each as a picture first. |
| 3 | **Do these replace the theme pictures (D140, #185, #186)?** | Yes: one look, light and dark. The theme pictures stay as documents. I close neither PR until you say so. |

---

## Reference (you do not need to read this)

- **How it would be built (only after a yes):** the stickers are six small pictures in the app (about 100 KB each). The tags and colours are ordinary styles. The "stick-on" bounce uses React Native's own animation, so no new library is needed. The 16 GitHub tools listed in the video are for making videos and 3D, and the app needs none of them.
- **The stickers** were drawn by an image model on Dec 5 and cut out from a flat background (`mockups/stickers-dec5/stickers/`). Before a build they get one clean-up pass so line weight and shine match across all of them.
- **Look B's colours** are new. Page `#141619`, card `#1F2226`, text `#F3EFE6`, grey `#A9ADB3` (7.6 : 1 on the card), marigold `#F2B035` with dark text, cream tag `#F3E9D2` with near-black text, and the app's own seat colours for dark (`SEAT_COLORS_ON_DARK` in `constants/theme.ts`). Look A uses only today's colours.
- **What is not drawn:** the request cards, Deleted games, Show more and the empty Home. They keep their place and their buttons, and each gets a picture first if you pick a look.
- **Redraw:** `node docs/mockups/stickers-dec5/make.mjs` (after `npm ci`). The `today/` screenshots are from CI run 46955427794 (Dec 2).
