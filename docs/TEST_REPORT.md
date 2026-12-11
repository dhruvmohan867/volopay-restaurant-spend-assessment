# Phase 5 test report

Executed by Codex on 11 December 2026 in Windows with Node.js 22.12.0, npm 11.5.2 and Chrome 158.0.8127.108. The Claude phase records are in [DEVLOG.md](DEVLOG.md).

## Command results

- `npm ci --no-audit --no-fund --fetch-retries=0` installed 155 locked packages. The initial restricted-network attempt failed. The rerun with package-registry access completed.
- `npm test` passed **64 of 64 tests** in 3 files with 0 failures and 0 skipped. Vitest 3.2.4 ran 3 data tests, 43 engine tests and 18 presentation tests.
- `npm run typecheck` ran TypeScript 5.9.3 with `--noEmit` and exited 0 with no diagnostics.
- `npm run build` exited 0. Vite 7.1.9 transformed 42 modules and emitted `dist/index.html` (0.39 kB), the CSS bundle (4.16 kB) and the JS bundle (228.29 kB).
- `npm run check:copy -- ../../assessment-tool-specification.md` exited 0 against the original specification in the assignment workspace. All 10 areas, 10 prompts and 30 answer anchors matched. Adjust the path if running from a different folder.
- `node scripts/build-standalone.mjs` exited 0 and generated `preview.html`. The same file was opened via `file://` in Chrome.
- `node tests/e2e/phase5.mjs` exited 0. All three browser checks reported PASS.

## Browser findings

- At 320 px, the standalone preview rendered all ten questions without horizontal overflow. A fictional result with Q3 and Q8 scored zero showed 16/20 (80%) with Approvals above Supplier payments. Editing Q5 to unsure then showed 14–16/20 (70–80%) and a separate Q5 verification item. The rubric contained 30 anchors. The evidence links used descriptive names and retained their fixed targets.
- The simulated handoff opened with focus on its heading. The keyboard could change the workflow to Supplier payments and update the agenda to Q8. Done restored focus to the triggering button. There were no submission controls or contact fields.
- The print button invoked `window.print()`. Chrome's print engine produced a three-page tagged PDF (89,212 bytes) for the provisional fixture. All pages were reviewed in grayscale. The output retained the score, scope, priorities, owners, evidence gaps, product caveats and findings. Controls and the simulated handoff were hidden. Print-mode DOM checks also confirmed that the ownership-suppression wording was retained.
- At 1280 px, the static build supported Tab and Enter to start. The next heading received focus and the radio row had a visible focus outline. Missing ownership produced a visible alert. All strong answers gave 20/20 (100%) and no product suggestions or handoff.
- At 390 px, unsure ownership hid the score, ranked actions, product suggestions and handoff while retaining ten question findings. At 768 px, three unknown answers withheld the score while a verified mapping for an answered gap still permitted the handoff, as designed.
- Browser instrumentation observed no runtime requests during the standalone assessment, edit, print and simulated handoff flow, or during the strong assessment served locally after initial page load. Local and session storage and cookies were empty in the static build. Reloading returned to the introduction. Chrome recorded no page exceptions or console errors during the successful run.

## Verification limits

The Phase 5 browser checks ran in headless Chrome at emulated viewport sizes. They covered representative keyboard paths. A physical printer, the interactive system print dialog, screen readers, other browsers and real mobile devices were outside this run. Python was unavailable, so the original Python Playwright scripts were preserved and their historical results are recorded in the Claude log. Phase 5 used the included Node browser script instead. The application was reviewed locally.
