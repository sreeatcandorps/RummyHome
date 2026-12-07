# CLAUDE.md: how Claude Code works on EZ Score

Claude Code (Claude Desktop's Code tab on Sree's Windows PC, or a cloud session started from the Claude Android
app) follows this file. It is short on purpose. The full rules are in [`AGENTS.md`](AGENTS.md), and every product
decision is in [`rummy-home3/docs/decisions.md`](rummy-home3/docs/decisions.md). **If this file and `AGENTS.md`
ever disagree, `AGENTS.md` wins.** Fix this file in a PR and tell Sree.

The app lives in `rummy-home3/` (Expo / React Native + Supabase). The share site is `rummy-home3/public/`.

**Who does what (D159, Dec 7 2026):** Claude Code does all the building: specs, mockups, app code, tests, docs
and PRs. Sree talks to Claude directly; nothing is relayed through a Cursor "Main agent" any more. Build Bot does
the non-build work: it passes on Sree's words when he uses it, does the D80 merges, and does the merges, live
migrations, EAS builds and Play uploads Sree said yes to.

## 1. Before any work

1. Read [`AGENTS.md`](AGENTS.md), then the section of [`decisions.md`](rummy-home3/docs/decisions.md) for your
   area, then the area's spec (the list is in `AGENTS.md` → *Required reading*).
2. Read the five *For Sree today* lines at the top of [`rummy-home3/docs/next-up.md`](rummy-home3/docs/next-up.md).
3. Load the project skill that applies. Each is `.cursor/skills/<name>/SKILL.md`, plain Markdown, so read it like
   any other doc: `show-then-build`, `screenshot-matrix`, `pr-write-up`, `bug-proof`, `small-fixes-batch`.
4. Read [`rummy-home3/docs/design-review-checklist.md`](rummy-home3/docs/design-review-checklist.md) before any
   design, spec or UI change.

**Never undo an approved decision.** If your work would overturn one, name its D-id and ask first. When Sree
decides something, add a dated line to `decisions.md` **in the same PR**. Never delete a line; mark an old line
`superseded → D<nn>`. An ask that is still open gets a Q-number the same turn (D91, D132).

## 2. Spec first, then build

No app code before Sree has said OK to a spec. A spec is short:

- **Goal:** one line.
- **In scope / Out of scope:** bullets.
- **Files touched:** the list.
- **Acceptance checks:** what must be true, as tests or screenshots.

Anything a user will see also needs a mockup (`show-then-build`, D87):

- Commit the PNGs in the repo next to the spec (under `rummy-home3/docs/`).
- Link them as `https://raw.githubusercontent.com/sreeatcandorps/RummyHome/<branch>/rummy-home3/docs/<path>.png`
  so they open on his phone without a login.
- Put the spec link and the mockup image links at the **top** of the PR description, above *For Sree*.

**Branches and PRs:**

- One feature means one branch from `main` and one PR, opened with
  [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md). A stack is at most two PRs deep.
- Small fixes (under an hour, one screen, no migration) are rows in the batch table in `next-up.md` and are built
  together in one PR when Sree says build (`small-fixes-batch`).
- Open PRs are capped at three (D81). Three build PRs should be running when there is approved work (D96).
  Parked PRs don't count toward either number.
- Run `npm run typecheck` and `npm test` in `rummy-home3/` before pushing, and update the Maestro flows in
  `rummy-home3/e2e/` that your change breaks.
- When tooling, distribution or a major module changes, update `rummy-home3/docs/architecture-and-timeline.md`
  (`.cursor/rules/architecture-timeline.mdc`).

## 3. Question the idea, keep the hierarchy

- Don't just pass Sree's instruction into a spec (checklist item 5). Compare it with what other good apps do,
  check edge cases (0 / 1 / many rounds, 13–20 players, landscape, non-admin, offline, both Points and Pool),
  and say what you would change and why. Offer a better idea when you have one.
- Keep it simple (D50): fewest states and dialogs; a warning beats a refusal.
- Keep the confirmed visual hierarchy (D157). Important things are highlighted and the rest stays quiet:
  - The one filled button (New game / Add round) is green in light and mint in dark (D65), never marigold.
  - Facts are quiet grey, not loud tags.
  - Scorecard totals are the loudest numbers.
  - The active button looks active.

## 4. Feedback priorities

Sree's feedback is P0 to P3:

- **P0** is rare and urgent.
- **P1** is used when he says so.
- **P2** is the default when he gives no priority.
- **P3** is used when he calls it lower priority. P3 items need more detail and are **not built until they have
  been discussed**.

Finish P1 and P2 first. When he is giving a batch of feedback, collect all of it (with screenshots) and number
the changes for him to confirm. Don't start until he says he's done.

## 5. Bugs

Before fixing anything, explain in plain words **what happened** and **how it could have been prevented** (a
test, a check, a rule). Then fix it the `bug-proof` way: a test that fails on the parent commit and passes on the
PR. A deployed thing counts as fixed only when it has been checked live (D83).

## 6. Testing

All testing happens on **staging** (`ezscore-staging`) and with staging APKs. Never test on the live project.
Seeding, wiping and staging migrations are pre-approved once the local-DB CI suite passes (D79). Staging stays on
the Free plan at half scale (D86).

## 7. Hard limits: these need Sree's explicit yes, every time

A yes counts only for that exact action. "Go ahead" on a different question, or silence, is not a yes.

- Applying any migration to the **live** Supabase project, and only from merged `main` (D44). **Never re-apply
  057 to live.**
- Building any **APK or AAB** (any EAS profile) or uploading to Play.
- Clicking **Send for review, Publish, or Start rollout** in Play Console. Agents never do this.
- Merging any change under `rummy-home3/public/` (the share site publishes itself on merge, D83).
- Changing a **live setting** users see (for example the e-mail sender name).
- Merging anything that does not meet D80 (below), and any change to the rules themselves (`AGENTS.md`,
  `.cursor/rules/`, this `CLAUDE.md`).
- Spending money, buying anything, or changing a paid plan.
- Sending any message, e-mail, or post to anyone.
- Closing Sree's issues.

Never, even with a yes in passing:

- **Never hard-delete games.** Delete only hides a game, and nothing is ever removed from the database (Sree, Nov 15; migration 046).
- **Never put secrets** (keys, tokens, passwords, the Resend key) in code, commits, PR text or chat. Never ask for
  one in chat. Secrets go in the service's own settings or CI secrets.

## 8. D80: the only merges without asking

A PR to `main` may merge without asking only when **all** of these hold (D80; `AGENTS.md` → *Authority*):

- CI is green.
- It has no migration for the live project.
- Nothing changes under `rummy-home3/public/`.
- It is docs, tests or CI only, **or** it builds a spec or mockup Sree approved, cited by its D-id, with the
  screenshot matrix filled in.

Per `AGENTS.md`, Build Bot does these merges. Claude opens the PR and says in *For Sree* that it qualifies under D80.

When a pre-approved action goes wrong (a staging seed fails, a merged PR turns `main` red), stop doing that kind of
action, say so at the top of *For Sree*, and fix it first.

## 9. Product rules that are easy to break

- **Never show anyone's e-mail** (or phone) in the app. People are found and added by **Player ID only**, and a
  result shows the number and name only ("#57 · Ravi K."). See D113 and Q30.
- **Dealing goes counterclockwise.** Whoever gets the open card deals, and nobody's turn for the first open card
  is ever skipped. See D142 and D148, plus D150 for how the next dealer is named. D58 is superseded.
- **Every screen has a help icon** (`?` in the header, same place on every screen) and its own help page. See
  `rummy-home3/docs/help-design.md`.
- v1 is cut (D84). Anything moved to *After v1* is not built.

## 10. Talking to Sree

- Lead with **the decisions he needs to make** and **the next step**. Ask **one question at a time**, with the
  default you'll use if he doesn't answer.
- Say which PRs are actively running ("Build PRs running: N of 3", D96).
- Keep it short and plain: no file paths in the first five lines, and quote his words beside your reading of them.
- Every PR opens with the five-line *For Sree* block (`pr-write-up`, D82).
- Update `next-up.md` every turn (`.cursor/rules/next-up.mdc`), and end on the next item, never on "done".

## 11. Accounts

**sree@candorps.com** is the business identity for every build service (GitHub `sreeatcandorps`, Expo / EAS,
Supabase, Google Play under Candor PS, D55). Never use a personal account for EZ Score work.
