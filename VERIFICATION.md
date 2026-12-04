# Phase 1 verification · December 3, 2026

## Evidence collected before implementation

The referenced chat described the work as unconfirmed. The Documents workspace was empty. The requested Desktop directory, `C:\Users\lando\OneDrive\Desktop\Codex Folder\Crash ATS location App`, contained the following work.

| Checked item | Result |
| --- | --- |
| gods-eye-view | Clean `git --no-optional-locks status --porcelain`. Remote origin is https://github.com/bilawalsidhu/gods-eye-view.git. HEAD matches the audit at `07bde4863e135327f58462d79e8ee6bd7692fd65`. Live remote HEAD was `f89b82b36a77a92233a3a0262a60471381804417`. Kept the reviewed revision. |
| Godseye-source-and-rights-review.md | SHA-256 `ED3845E98D82C8231430151756EF65118B230232D52602829DC658A97E290012`. Inspected extraction and rights decisions, viewer source, camera constraints, distance implementation and license. |
| Crash-ATS-Stadium-Intelligence-and-Simulation-Lab-PRD.md | SHA-256 `632ED0DB7F4244F6FA6B89104F074EB23CFD83032FBE9DFDB1562C64217EEC2B`. Sections 4, 7 and 9 cover timed records, venue selection, travel, weather and acceptance. This build targets the requested stadium MVP. |
| Upstream verification | Separate dependency/build directory and 13 batch logs present. Prior audit reports 19,199 passes, 11 failures, 27 skips. These are historical upstream counts. |
| crash-ats-app | Separate unversioned prototype with fictional teams, two venues, offline fixture tests and dist. Preserved in place. |

## Implementation boundary

Create an independent local derivative in this directory. Extract the MIT viewer/camera setup and geodesy from the audited revision. Use the bundled Cesium globe with local imagery. Load only stadiums and the selected game's route. Restrict live data requests to kickoff forecasts. Record public schedule snapshot provenance and distinguish scheduled kickoffs from pending dates. Keep the desktop artifacts intact.

## Executed checks

| Command | Result |
| --- | --- |
| python scripts/import_schedule.py | Exit 0. Imported 272 games at the pinned revision, including 24 with pending dates. |
| npm test | Exit 0. 10 passed, 0 failed, skipped or cancelled. |
| npm run build | Exit 0. Produced dist/index.html with Cesium 1.138.0 and 272 games. |
| npm start | Local server responded HTTP 200 at http://127.0.0.1:4178/. |
| node tests/browser.mjs | Exit 0 on the final build. Chrome with SwiftShader rendered different route and stadium frames, entered stadium orbit and whole-globe view, and passed replay, interrupted flight, international venue, presentation, Escape, no-game, pending kickoff, reduced-motion and mobile-width checks. Only external HTTPS host observed was api.weather.gov. |
| node --test in the Desktop fixture prototype | Exit 0. 4 passed. The build test generated files in a temporary directory. |
| git --no-optional-locks status --porcelain in gods-eye-view | Exit 0, empty output after implementation. |

The browser retrieved a real NWS period for Chiefs at Rams on Dec 3. At verification it displayed 66°F, 15% precipitation, WNW 5 mph, valid from 5:00 PM PST for the 5:15 PM kickoff. This is an outdoor forecast snapshot. An intermediate browser run caught a variable shadowing the field-line drawing function. The final run followed its correction and a fresh production build.

Test scope is one desktop Chrome software WebGL renderer and an emulated mobile viewport. Device GPU performance, exact venue geometry, future schedule changes and commercial release rights remain unverified.

## Scenic arrival rollout and glass styling
All 30 domestic home venues now have 4 km surroundings and 2048-pixel stadium close-ups. The production matchup flow follows team travel with a neighborhood approach, a stadium descent and an automatic orbit. Reduced-motion users receive the close-up directly. Cancellation is checked during imagery loading and every animation stage. Buffalo retains its construction-date disclosure and illustrative bowl. International venues retain the existing schematic.
All 30 domestic venues rendered successfully through the normal week/game selectors, with their team marks loaded. The production build and 15 unit tests passed. The expanded end-to-end test passed, including saved simulation results, market settlement totals, presentation view and interruption.
The liquid-glass styling uses translucent blue gradients, backdrop blur, rounded borders and cyan/gold accents. The globe, team marks and camera sequence remain functional elements.

## M1 dated briefing · December 4, 2026

The ESPN refresh mapped all 272 fixtures to internal venue IDs and recorded the first dated revision for each. This is the baseline, not a reconstruction of changes before tracking began. A second refresh made no duplicate revisions. Snapshot status: 180 final, 68 scheduled, 24 time TBD; zero unknown venue IDs. The Pages workflow persists the revision ledger after a validated refresh.

| Check | Result |
| --- | --- |
| `npm run refresh` | Exit 0; 272 games, 24 pending, 180 finals. |
| `python -m unittest discover -s tests -p 'test_*.py'` | Exit 0; 5 tests. |
| `npm test` | Exit 0; 19 tests. |
| `npm run build` | Exit 0; Cesium 1.138.0 and 272 games. |
| `node tests/m1-browser.mjs` | Exit 0; 30 accessible domestic pins, search, no-game date, status, records, saved briefing reload and 2D fallback. |
| `APP_URL=https://landondelone-sbas.github.io/crash-ats-stadium-intelligence/ node tests/m1-browser.mjs` | Exit 0 after Pages deployment; same live checks. |
| `node tests/browser.mjs` | Exit 0; full globe flight, camera, simulation and schedule path. |
| `node tests/odds-browser.mjs` | Exit 0; source spreads/totals and Lab defaults. |
| `node tests/mobile-browser.mjs` | Exit 0; emulated mobile WebGL/touch and unavailable-WebGL fallback. |
| `git diff --check` | Exit 0; only local LF/CRLF conversion warnings. |

Three Chrome checks launched concurrently timed out during initialization. Each passed when rerun alone. Physical iPhone GPU behavior still needs the user's device check. Saved briefings use browser local storage, so cross-device sync and a server archive are outside this static release. Actual itineraries, postgame recovery time, game-time roof position, verified surface/elevation, and historic point-in-time source corrections remain unavailable; the UI labels those gaps.

## M2 experimental lab · December 4, 2026

The local browser Worker processes a frozen weighted score pool and stores completed runs with separate input, draw and settlement SHA-256 hashes. The saved run includes the seed, row IDs, score pairs, cumulative weights, cutoff, model/RNG versions and market source when present. Replay recomputes the input hash before drawing and compares the resulting histogram hash. An identical request reuses its completed run. Editing a line changes settlement but not draws; extension starts from the same RNG stream. Legacy local Lab runs remain viewable without a provenance hash or replay claim.

| Check | Result |
| --- | --- |
| `npm test` | Exit 0; 22 tests, including scenario validation, half-point settlement, canonical hash and pinned backtest equality. |
| `python -m unittest discover -s tests -p 'test_*.py'` | Exit 0; 5 ingestion tests. |
| `npm run build` | Exit 0; local Cesium 1.138.0 and 272 games. |
| `node tests/m2-browser.mjs` | Exit 0; independent worker replay, 100-to-500 extension, line resettlement, invalid/sparse hypothetical inputs, one trial, 100,000 trials, saved reload and 360 px layout. |
| `node tests/browser.mjs` | Exit 0; existing animated globe, stadium arrival, replay, simulation, presentation and date flows. |
| `node tests/odds-browser.mjs` | Exit 0; listed market and Lab defaults. |
| `node tests/m1-browser.mjs` | Exit 0; M1 search, saved briefing and 2D fallback unchanged. |
| `node tests/mobile-browser.mjs` | Exit 0; emulated mobile WebGL/touch and no-WebGL fallback. |
| `node scripts/backtest.mjs` | Exit 0; pinned report regenerated after adding source row IDs to the pool. Numeric metrics unchanged; model source hash changed. |
| `git diff --check` | Exit 0; local LF/CRLF warnings only. |

The [model card](verification/model-card-2026-v1.md) records why the public probability gate remains closed. The holdout has 335 eligible games versus the proposed 500, home-win ECE 0.0809 versus 0.05, and no reliable historical publication times for revised finals. A licensed as-of archive, locked training artifact, cutoff-time odds and independent modeling signoff are still required. The present job is a cancellable browser Worker with private local storage; the PRD's server API, durable queue, account-level replay and rate limits are not deployed.

An M2 browser rerun exposed an intermittent Cesium travel-dot error: a frame timestamp before `performance.now()` made the first path index negative. `src/globe.js` now clamps progress at zero and handles an empty path. Two consecutive M2 browser reruns passed after the fix.

## Liquid-glass layout and responsive map dock · December 4, 2026

The map image stage and control dock are separate grid rows. The venue card is inside the stage, so it cannot cover dock buttons at narrow desktop or phone widths. The map no longer stretches to the full height of the briefing on wide desktop. The header, controls, search, briefing sections, saved briefing, Lab and map dock share translucent gradients, bright edge highlights and blur; text and controls retain solid contrast on aerial imagery.

`node tests/layout-browser.mjs` passed at 1440, 1024, 900, 768, 512, 390 and 320 px: no horizontal overflow, map buttons within the viewport, venue card at least 4 px above the dock, and a usable map stage. Presentation mode retained the separation, and 2D map selection remained available. Visual captures were inspected at 1440, 1024, 390 and 320 px. Browser emulation covers layout and touch sizing, while physical phone GPU behavior still requires device verification.

After the layout change, `npm test` passed 22 tests, Python ingestion passed 5, `npm run build` passed, and `node tests/browser.mjs`, `node tests/mobile-browser.mjs`, `node tests/m1-browser.mjs`, `node tests/m2-browser.mjs` and `node tests/odds-browser.mjs` passed. The mobile touch check now starts from the measured globe rectangle so the gesture remains valid when controls above it change height. A 900 px capture was inspected and shows all five map controls below the stadium image. The installed Edge executable exited before Puppeteer could attach, including with a separate profile; automated Edge-specific rendering remains unverified.
