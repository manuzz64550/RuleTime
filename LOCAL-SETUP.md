# RuleTime — Windows / VS Code local setup

This working copy retains the existing React/Vite architecture, original synthetic baseline, authentication model, reasoning engine and visual design. Targeted source fixes and local dataset/test assets are documented in `LOCAL-EXECUTION-REPORT.txt`; no backend or production authentication service was added.

1. Install Node.js 24 LTS (https://nodejs.org/) and VS Code. Reopen VS Code after installing Node.
2. Extract this ZIP and open the RuleTime folder containing package.json.
3. Double-click start-local.cmd or use Terminal > Run Task > RuleTime: Start local. The first launch downloads the locked dependencies. Keep the terminal open and visit http://localhost:5173.
4. To verify the build separately, run verify-local.cmd, or select the RuleTime: Verify task.

Manual commands in the VS Code terminal:

```sh
npm.cmd ci
node local-tools/check-engine.cjs
npm.cmd run lint
npm.cmd run build
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Stop the server with Ctrl+C. If port 5173 is occupied, stop the existing server or change the port in the manual command. Browser localStorage is scoped to the URL origin. No backend or database has been added. The original login is a prototype. `index.html` still contains DesignArena tracking/recording scripts and external font links; they are preserved, but the isolated-preview proxy strips/blocks them during tests. Direct development/preview access can still attempt those requests. Do not enter real credentials or confidential data into this prototype.

## Supplemental synthetic demonstrations

The original dataset remains the default. To regenerate the independent, fixed-seed extension pack and validate its links and formats:

```powershell
node local-tools\generate-sample-datasets.cjs
node local-tools\validate-sample-datasets.cjs
node local-tools\check-sample-datasets.cjs
```

In the app, open **Settings > Data > Import state** and select `sample-datasets\supplemental-bundle.json`. This merges documents, clauses and 500 profiles into the current local demo data, skips IDs already loaded, and leaves account data intact. Re-importing is safe and does not add duplicates. **Reset demo data** removes the merged extension and restores the baseline. All added records are synthetic; their scenario files are inputs to tests, not precomputed legal outcomes.

The generated pack includes 30 documents, 150 clauses, 500 profiles, 25 conflict scenarios, 50 question cases, 30 eligibility cases, 15 amendment cases, 10 administrative resolution cases and 10 comparison cases. There are also 30 TXT, 30 Markdown and 10 text-based PDF sample documents. The upload reader supports PDF, TXT and Markdown/text; scanned PDFs have no OCR support and yield no recognized text.

For production preview, build first and run:

```powershell
npm.cmd run preview -- --host localhost --port 4173 --strictPort
```

For browser testing without the original external tracker/font requests, leave the preview running and start a second terminal:

```powershell
node local-tools\isolated-preview-proxy.cjs
```

Open `http://localhost:4174`; the local proxy adds a restrictive Content Security Policy that blocks the DesignArena tracking call, remote rrweb loader and external fonts while keeping app assets local. The browser's storage for `localhost:4174` is separate from development and direct-preview origins. Authentication remains simulated browser-side authentication, not production security. Email codes are simulated and are not sent.

## Verification limitations

The supplementary test runner exercises the existing reasoning, eligibility, amendment, comparison and impact algorithms, but it does not replace comprehensive manual verification of every administrative/authentication workflow. Read `LOCAL-EXECUTION-REPORT.txt` for the checks completed in this environment and their limits. Dependencies are locked; do not run broad or major-version upgrades for this prototype.

Production-browser screenshots are saved in `verification-screenshots\`. The current mobile and tablet overview screenshots were captured after checking for horizontal page overflow.
