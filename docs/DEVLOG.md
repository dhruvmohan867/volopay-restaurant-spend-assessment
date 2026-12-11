# Development log

Model: Claude Sonnet 5.5, claude.ai web interface. Date: 11 December 2026.
Independence: no Codex source was uploaded or read. Inputs were the approved specification and technical design, the assignment brief, three research documents, and the prompts below.
The original technical design names Codex GPT-6.2 Sol. It is unchanged; this build is a separate Claude implementation.

## Prompts (user)
Prompt 1 (planning), key instructions as given:
> I want you to act as a senior frontend engineer and help me build this application. Treat the uploaded specification and technical design as the primary requirements. Do not silently remove or change any approved requirement. Do not claim that something has been tested unless you actually tested it. For now, DO NOT write any code.

Prompt 2 (clarifications), condensed by Claude, not verbatim:
> Separate Claude build, Codex version untouched. Mixed ownership needs an unchecked confirmation. Add reviewer rubric. Past-30-days framing. Unresolved ownership: findings and verification only. Draft action catalogue before coding. At most three product cards. Keep print in the local app. Keep real evidence. Nothing public.

Prompt 3 (Phase 1), verbatim:
> Let's begin implementation now. We have a firm assignment deadline today, so prioritise a working, requirements-compliant prototype over unnecessary complexity or visual perfection. Start Phase 1 only: 1. Set up the React, TypeScript and Vite project. 2. Create the exact ten approved question definitions and answer anchors. 3. Implement the typed scope and answer data models. 4. Add the initial development log with the actual Claude model, prompts and decisions. 5. Check that the project builds successfully. Do not change the approved questions or scoring rules. Keep this implementation independent of the existing Codex source code. At the end, provide the downloadable source files, a summary of what was actually completed, and any test/build results. Do not claim tests you have not run. Stop after Phase 1 so I can review it.

## Decisions
- Pinned versions: React 19.2.0, Vite 7.1.9, TypeScript 5.9.3, Vitest 3.2.4 (chose established majors over the newest releases).
- Answers are a tagged union so unsure, unanswered, inapplicable and zero cannot be confused.
- Ownership starts unchosen; mixed confirmation starts false. Count and stage default to unsure.
- New copy not in the spec, needs approval: the Q2 and Q5 "never occurs" confirmation sentences.
- Action catalogue from planning: no edits were raised; to be confirmed before Phase 4. It lives in the chat, not yet in code.

## Results (actually run)
- `npm run build`: passed.
- `npm test`: 3 of 3 passed (data shape and initial state only).
- Headless Chromium, 375px, production preview: 10 headings, 30 anchors, no horizontal overflow, no page or console errors.
- Copy checker: passes on a table generated from the code itself and catches a deliberate change. This tests the checker, NOT fidelity to the spec.
- Not run: copy check against the real spec file, keyboard, print, network and storage checks, npm audit.

## Errors and corrections
1. A combined smoke-test command exceeded the 300 s limit and returned no output. Likely cause (inferred): terminating `npx` left the Vite preview child running. Fix: start `node_modules/.bin/vite` directly and add a timeout.
2. The retry ran `pkill -f "vite preview"`, which ended with exit -1 before the test ran; probably it matched its own shell. Fix: removed pkill; the test then passed.
These are tooling errors by Claude, not application bugs.

## Note
Planning earlier said browser testing here was unconfirmed. Headless Chromium does work.

# Phase 2 (Claude Sonnet 5.5, 11 December 2026)

## Prompt (user), verbatim
> Phase 1 is approved, subject to the exact-copy verification against the uploaded assessment-tool-specification.md. The two N/A confirmation statements should use the revised wording we discussed. The action catalogue is approved with these conditions: Preserve Q3 and Q8 priority and never merge them. Q1 and Q2 may merge, retaining both original question IDs and findings. If Q1=0 and Q2=1, the merged action takes the higher-priority position. Unknown and unanswered items remain verification-only. Unresolved ownership suppresses scores, ranked actions, product cards and handoff. Maximum three distinct actions and three relevant product cards. Now proceed with Phase 2 only. Build: 1. Pure scoring function. 2. Answer validation, including N/A restrictions and confirmation. 3. Complete, provisional and suppressed result states. 4. Action ranking and merging. 5. Product-card relevance and deduplication logic. 6. Table-driven tests for scenarios 1–11, recalculation, mixed Q1/Q2 merging and the three-action limit. Test all boundaries and invalid states. Record actual test results and any genuine errors or corrections. Do not build the UI yet. At the end, provide the source ZIP, test results and a summary. Stop for review before Phase 3.

## Decisions
- Approved catalogue transcribed to src/data/catalogue.ts. Only the merge key spend-rules has two questions.
- Suppressed results carry no points, range or percentage fields.
- Handoff is eligible only when a product card exists, including when too many unknowns hide the score.
- Any change to ownership or the mixed confirmation clears answers; outlet band and opening stage do not.
- The fewer-than-8-applicable guard cannot occur with valid input, so it is tested through scoreStatus directly.

## Results (actually run)
- `npm test`: 46 of 46 passed (43 engine, 3 data) on the first run. `npm run build` (includes type check): passed.
- No errors needed correcting in the Phase 2 run.
- Not run: UI, print, keyboard, storage and network checks (scenario 12 UI parts).

## Open
- Exact-copy check: the specification file is not in the uploads folder, so it has NOT been run.
- N/A confirmation wording: no revised wording appears in this conversation; Phase 1 sentences are unchanged.

# Phase 3 (Claude Sonnet 5.5, 11 December 2026)

## Prompt (user), condensed by Claude, not verbatim
> Phase 2 approved. Replace the Q2 and Q5 N/A confirmations with the supplied sentences. Run the exact-copy checker against the actual specification and record its output. Build Phase 3 only: introduction, scope, mixed confirmation (unchecked), past-30-days framing, ten one-per-screen questions, Back/Next keeping answers, unsure everywhere, N/A on Q2/Q5 with required confirmation, reset confirmation on scope change, responsive and keyboard accessible with progress. No results screen, no engine changes, memory only. Test real screens on mobile and desktop.

## Decisions
- Both N/A confirmations replaced with the user's exact sentences.
- Only ownership or the mixed confirmation triggers the reset prompt; outlet band and opening stage are context.
- Changing the ownership radio always unticks the mixed confirmation.
- Unconfirmed N/A blocks Next; Back keeps it pending so it is never silently converted to unknown.
- Reset prompt is in the page, not a browser dialog. Finish leads to a placeholder, not results. Engine unchanged.

## Results (actually run)
- `npm run build` passed; `npm test` 46 of 46 passed.
- `tests/e2e/screens.py` in headless Chromium passed at 320x640, 375x700, 1280x800: flow, validation, preserved answers, reset prompt, focus on heading, keyboard-only start to Q2, no horizontal overflow, no console errors, empty localStorage/sessionStorage/cookies, no requests after first load.
- Screenshots viewed: mobile Q2 error state, desktop scope screen.
- Not run: screen reader, other browsers, real devices, full keyboard-only pass of all ten questions, print.

## Errors and corrections
- A stray `cat > src/screens/x` ran before the folder existed (harmless shell error).
- Found in self-review, not by tests: "Keep my previous choice" also reverted outlet band and stage edits. Fixed to restore only ownership fields; added a browser assertion; rerun passed.

## Open
- Exact-copy check NOT run: assessment-tool-specification.md is still not present as a file.

# Phase 4 (Claude Sonnet 5.5, 11 December 2026)

## Prompt (user), condensed by Claude, not verbatim
> Verify the source and the specification (run the exact-copy checker on the real specification), then implement Phase 4 only: results screen showing complete, provisional or suppressed correctly; five question groups with actual findings; up to three ranked actions with owners and verification steps; up to three relevant product cards with sources and caveats; reviewer-facing rubric with all ten questions and 30 anchors. Stop after Phase 4 with a source ZIP, actual test results and a clear summary. Do not begin Phase 5.

## Environment limits (important)
- This session's sandbox had no network. `npm install` and `npm ci --offline` both failed, so `vite`, `vitest` and `@types/react` were NOT available. The official commands `npm test` and `npm run build` were therefore NOT run for Phase 4.
- Substitute checks, none of which equal the official ones:
  - Stand-in test runner (esbuild + a ~50 line vitest look-alike, kept outside the project) ran the real test files.
  - Type check with global TypeScript 6.0.3 (project pins 5.9.3) and a hand-written React type stub. This checks my own code but not JSX attribute names.
  - Browser bundle built with esbuild and the sandbox's React 19.2.8 (project pins 19.2.0), not Vite. Playwright Chromium ran against that bundle.

## Decisions
- Display text lives in a pure module (`src/engine/present.ts`) so rules such as "suppressed results show no figure" are unit-tested. The engine was not changed.
- The results screen evaluates `answeredScope`, the scope the answers describe.
- Result order: score box, ownership check (only when blocked), next steps, what to verify, product cards, answers by group.
- A Q3 or Q8 zero is labelled "Priority: this check sits immediately before money is committed or released".
- Unknown answers show as "marked unsure" or "not answered" (both are unknown and neither counts as zero).
- Rubric screen (reachable from the introduction and the results) lists the scoring rules, all ten questions with 30 anchors, the two N/A confirmations, card statements with sources, and six other documentation links named in the specification that no card uses.
- Product links open in a new tab with `rel="noopener noreferrer"` and no referrer; no URL carries answers (unit-tested).
- Print and the simulated handoff are not built (Phase 5).

## Results (actually run)
- Exact-copy checker: `node scripts/check-copy.mjs docs/spec-table-extract.md` printed "All 10 areas, prompts and 30 anchors match." CAVEAT: the specification was not on disk. The input is the section 3 table that I transcribed verbatim from the specification text pasted into the conversation. Run it again on your original file.
- Unit tests, stand-in runner: 64 passed, 0 failed (46 earlier tests unchanged plus 18 new in `tests/present.test.ts`).
- Type check, stub-assisted: no errors in new or changed code. The only errors came from the stubs themselves (implicit `any` in event handlers and `it.each`, and the CSS import).
- `tests/e2e/screens.py` (updated for the results screen): passed at 320x640, 375x700 and 1280x800 against the stand-in bundle.
- `tests/e2e/results.py` (new): passed at the same three widths. It covers complete, provisional, too-many-unknowns, ownership unsure, mixed-unconfirmed and mixed-confirmed results, action order and priority notes, three cards with safe links, 30 anchors on the rubric, Edit answers recalculation, keyboard access to the result buttons, no horizontal overflow, no console errors, empty browser storage and no cross-origin or fetch/XHR requests.
- Screenshots viewed: actions result at 375px, ownership-withheld result at 1280px.
- Not run: `npm test`, `npm run build`, real `tsc` with `@types/react`, `npm audit`, full keyboard-only pass of all ten questions, print, screen readers, other browsers, real phones.

## Errors and corrections
1. `npm install` failed (no network; npm also printed "Exit handler never called"). Not an app bug. Handled by the substitute checks above.
2. My new test used `2022222222` for "Q3 = 0", but that sets Q2. One test failed. The code was correct; I fixed the test strings (`2202222222`, `2212222222`).
3. My first browser test selected `#r-verify`, which is the heading's id and not the section's. It failed on scenario C, and on review I found the scenario D "no figure in the score box" check had been passing vacuously for the same reason. Both now select the whole section.
4. Early browser run failed with ERR_CONNECTION_REFUSED: the background static server does not survive between tool calls. Now started in the same command as the test.
5. Wording fix found while reviewing a screenshot: the ownership callout said answers "will be cleared"; the app asks first. Text corrected.

## Open
- Run on your machine: `npm install && npm test && npm run build`, then both `python3 tests/e2e/*.py` scripts. Add the real numbers here.
- Run the copy checker on the original specification file.



# Phase 5 — Codex, 11 December 2026

Implementation tool: Codex. Claude Sonnet 5.5 is credited for Phases 1–4, as recorded above. The assignment requests Claude. No Claude work is attributed to this phase.

## Instruction received

The user asked Codex to continue from `rsra-phase4.zip`, inspect the project and earlier development history, preserve existing functionality, and implement Phase 5 only. The requested scope was local printing, simulated Volopay handoff, keyboard focus, unopened-outlet guidance, descriptive links, QA, an offline HTML preview and a final source package. The user prohibited public deployment and submission.

## Changes and checks

- Reused the Phase 4 result model and eligibility rule. Added a local print action and a print stylesheet. Added a simulated review of one surfaced action using a selection and a preview agenda. There is no contact collection or network submission.
- Added visible focus outlines and managed focus when opening and closing the handoff. Clarified the example to use if an outlet has yet to open. Replaced displayed product URLs with descriptive links while keeping the same destinations and caveats.
- Left the approved question data, business rules and scored result engine intact. The checker verified the ten questions and 30 anchors against the original specification.
- Installed the locked npm dependencies and ran Vitest (64 passed, 0 failed), the TypeScript check, and the Vite build. Generated and tested the standalone preview. The Chrome QA script checked completion, edit, handoff, keyboard focus, desktop and mobile widths, printing, suppression, requests and storage. See [TEST_REPORT.md](TEST_REPORT.md) for exact results and limits.

## Observed issues and corrections

1. The first npm install attempt failed in the restricted environment. The locked install succeeded with registry access. The restricted Chrome launch could not open DevTools. The local run succeeded with permission to launch the browser and listen on loopback.
2. An early browser run failed to activate the start button using its synthetic Enter key. The test now sends a full Enter event and waits for focus. A malformed test expression for a link was corrected to inspect its browser protocol directly.
3. The first PDF split the evidence-gap explanation from its only checklist item. The print CSS now keeps that section and each question group together where they fit. Codex reran the Chrome QA and reviewed the three revised pages in grayscale.
