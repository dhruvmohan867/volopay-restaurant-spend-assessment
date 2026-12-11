# Restaurant Spend Readiness Assessment

A ten-question self-assessment for finance leaders opening company-operated restaurant outlets in India. It produces a score or explains why one is withheld, lists evidence to verify, and gives up to three actions a finance team can use before the opening.

## Review without installing anything

Extract the ZIP, open `rsra/preview.html` in a modern desktop browser, and use fictional answers. The single HTML file includes the app and its styles and runs offline. Open **Print checklist** on the result to use your browser’s print dialog or save a PDF locally. For eligible results, **Review one outlet spending workflow with Volopay** previews a sample agenda. The simulation has no submission or booking step.

Answers remain in React memory and clear on reload. The app sends no answers, uses no browser storage, and has no API, account, analytics, or contact fields. If you click a Volopay documentation link, it opens that fixed URL in a new tab without including any answers.

## Run or rebuild from source

Install Node.js 20.19+ or 22.12+ on a supported release line, then open a terminal in the extracted `rsra` folder.

```text
npm ci
npm run dev
```

Open the loopback URL printed by Vite. To check the code and create a fresh build:

```text
npm test
npm run typecheck
npm run build
npm run preview
```

Open the loopback URL printed by the preview command. Use `dist/` with a local static server. For a single file you can open directly, run `node scripts/build-standalone.mjs` after the build. It writes `preview.html`.

## Tests and source

- Run `node tests/e2e/phase5.mjs` after building both outputs. It uses installed Chrome locally and checks the static build and file preview. Set `CHROME_PATH` if Chrome or Chromium is installed outside the script’s default location.
- The original `tests/e2e/screens.py` and `tests/e2e/results.py` use Python Playwright with Chromium. See [the test report](docs/TEST_REPORT.md) for the checks run in Phase 5.
- Questions and anchors live in `src/data/questions.ts`. The score and recommendation engine lives in `src/engine/`. Edit questions only against an approved specification, then rerun the test and build commands. To run the verbatim copy check, use `npm run check:copy -- "path/to/assessment-tool-specification.md"`.
- [Development log](docs/DEVLOG.md) records the Claude Phases 1–4 and the Codex Phase 5. The original assignment requests Claude. The log identifies which tool did which work.

## Fictional reviewer walkthrough

1. Choose an outlet opening planned within 180 days and confirm that your Indian entity controls the scoped spending. For this scenario, use a comparable company-operated outlet’s recent transactions.
2. Select the strongest described answer for every question except Q3 and Q8. For those two, select the first answer. Expect **16 / 20 points (80%)**, with Approvals ahead of Supplier payments.
3. Open the simulated Volopay handoff and choose Supplier payments. Confirm the agenda reflects Q8 and close it with **Done**. Use **Print checklist** to save or print the result locally.
4. Select **Edit answers** and change Q5 to **I’m unsure**. Finish again to see **14–16 / 20 points (70–80%)** and a separate Q5 verification item. Reload to return to the introduction with a new session.
