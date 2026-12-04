# Crash ATS Stadium Intelligence
     
Run `npm ci`, `npm run build` and `npm start` here. Open http://127.0.0.1:4178 in a WebGL 2 browser. The local server uses Python 3. Node 24.18 and Chrome were used for verification. No API keys required.
     
Select a week to browse every matchup, including pending games. A date filters by the NFL’s Eastern calendar. Kickoff is displayed in venue time. Choose Globe for a whole-Earth view, Route to frame the travel estimate, Replay flight for the full approach, or Orbit stadium for an 18-second camera move. Drag to interrupt the flight. Presentation view removes schedule controls. Escape restores them.

Each matchup now includes any ESPN-listed home spread and game total, the listed provider, and the schedule snapshot check time. Missing lines display as unavailable. The Simulation Lab starts its scenario fields at the listed lines when present; they remain editable. The local preview refreshes ESPN data every six hours, and GitHub Pages rebuilds on a six-hour schedule. These are source snapshots, not live odds at the moment of viewing.

## M1 dated briefing

Search by stadium, city or current team, then open a venue and its listed games. The quiet 2D map has keyboard-focusable dot pins for the 30 active domestic venues, a selected-stadium card, and one animated visitor-home-to-game route. It appears automatically if the 3D engine fails; reduced-motion settings show a static route. International venues remain available through search and the briefing, with an explicit outside-map label. The normal view still starts with the animated Cesium flight. Dates with no game at a searched venue say so explicitly.

The game card shows ESPN schedule status, revision number and source check time; venue and viewer-local kickoff times; date-effective venue; home-stadium-to-game straight-line distance and timezone shift for both teams; previous completed game venue and its straight-line distance to the game as context; kickoff-to-kickoff rest; season scoring rates and last-five results; and roof type/position, surface and elevation with missing-data labels. The animated visitor flight uses the visiting team's date-effective home stadium. Travel estimates are not team itineraries. Kickoff-to-kickoff rest is not actual recovery time. Unknown roof state, surface or elevation is not guessed.

"Save current briefing" freezes the displayed facts in this browser's local storage, with a save time and schedule check time. It is private to that device/browser and is not a server archive. The schedule revision ledger begins with the first tracked December 4 snapshot; earlier changes cannot be reconstructed. The six-hour Pages refresh persists revisions when schedule facts change.

## M2 experimental lab

The Simulation Lab now runs the paired-score sampler in a browser Worker. Select a scheduled game or a hypothetical future 2026 regular-season NFL matchup with two different teams, venue and neutral flag. The latest schedule check is the cutoff. Sparse neutral pools, unsupported seasons, past kickoffs and invalid combinations show a reason instead of a prediction. Trials 1–100,000 and unsigned 32-bit starting numbers are accepted. Cancel stops an active worker without saving a partial result.

The glass interface keeps the venue card within the map image and places map controls in a separate dock beneath it. The map uses a fixed useful height on wide screens instead of stretching to the entire briefing column. Desktop, split-window, tablet, 200%-equivalent narrow and phone widths are checked with `node tests/layout-browser.mjs`; the 2D and presentation views use the same non-overlapping dock.

Completed runs save a frozen pool, scenario, sorted score histogram and SHA-256 input/draw hashes on this device. Replay checks both hashes and draws again; 100-to-500 extension with the same starting number preserves the first 100. Changing a signed home spread or total resettles the same draws and produces a separate settlement hash. The card shows exact counts, expected score, median, central 80% score interval, 95% Wilson sampling intervals and paired score distribution. Listed ESPN lines are distinguished from edited scenario lines. Older locally saved Lab results remain visible as legacy runs without the new replay provenance.

This is an experimental local worker, not a durable API/queue or an approved probability model. The [model card](verification/model-card-2026-v1.md) and [pinned audit](verification/backtest.json) explain the failed historical publication gates and unavailable point-in-time inputs. The Lab remains separate from the verified stadium briefing.
     
## Files
     
| Files | Purpose |
|---|---|
| index.html, style.css | Sports dashboard, controls and presentation layout |
| src/app.js | Selection, forecast request lifecycle and presentation state |
| src/brief.js, src/weather.js | Date-effective venues, distance, kickoff offsets, roof interpretation and NWS hourly matching |
| src/globe.js, src/stadium.js | Local imagery, league markers, animated routes, camera and original stadium schematic |
| src/upstream/viewer.js, src/upstream/geoDistance.js | Reviewed viewer/camera adaptations and original upstream distance functions |
| data/league.js, data/games.json, data/boundaries.json | Team/venue registry, regular-season schedule snapshot and Natural Earth map lines |
| scripts/import_schedule.py, scripts/build.mjs | Reproduce the pinned schedule and assemble the static site |
| package.json, package-lock.json, .gitignore | Commands, dependency versions and generated directory exclusions |
| tests/brief.test.mjs, tests/weather.test.mjs, tests/browser.mjs | Domain checks, provider checks and browser acceptance flow |
| notices/sources.md, notices/gods-eye-view-LICENSE.txt | Source register and upstream license |
| VERIFICATION.md, README.md | Prerequisite evidence, command results and run instructions |
| dist/ | Generated site with local Cesium engine, imagery, workers and notices |
     
Run `npm test` for deterministic checks. With the local server running, use `node tests/browser.mjs` for Chrome verification. Set CHROME_PATH if Chrome is installed elsewhere. Optional CAPTURE_DIR saves rendered frames.

For a mobile-sized touch check, run `node tests/mobile-browser.mjs`. Coarse-pointer devices use Cesium's default-power WebGL context, a non-preserved drawing buffer, reduced antialiasing and a 30 fps target. If WebGL initialization fails, the accessible 2D stadium map appears with the browser's error reason and a retry button while the text briefing remains available. Desktop mobile emulation cannot confirm behavior on an iPhone GPU; a physical iPhone check is still needed.

The globe flight now shows Globe, Route and Stadium stages and keeps a matchup/venue card over the arrival scene. Both team marks remain visible in presentation view. All 30 domestic venue close-ups were rendered in Chrome; the 32 teams share those 30 home venues. Aerials are dated source imagery on estimated relief, not venue-specific engineering models.

The Simulation Lab evaluation runs offline with `node scripts/backtest.mjs` from `data/backtest-finals.json`; `python scripts/backtest_input.py` is the explicit source refresh path. `verification/backtest.json` records source/model hashes, per-season results, calibration deciles, paired game-level bootstrap ranges, and release gates. On the 2024–25 holdout, 335 games qualify, home-win ECE is 0.0809, and the model-versus-Elo Brier difference is -0.0035 with a descriptive 95% interval of [-0.0233, 0.0159]. The sample, calibration and point-in-time input gates remain unmet. Simulation draws show sampling variation separately from unmeasured model uncertainty.
     
Coverage is the 2026 regular season. The stadium geometry is a shared cutaway with approximate centroids. Roof position and team itineraries are unknown. Forecasts require a current NWS period covering kickoff. League and map data otherwise work locally. Commercial schedule redistribution and monetized video rights have not been cleared in this project.
December 3 venue update: all 30 domestic venues use dated USDA aerials over an estimated 3D stadium footprint. Buffalo uses a schematic over its construction-era aerial. International locations use the earlier schematic. Team logos come from the local sports video cache. The local server refreshes all 18 ESPN scoreboards on startup and every six hours, retrying a failed refresh after 15 minutes. Reload the page to see a newer snapshot or use npm run refresh to fetch now. Phase 2 team records and scoring totals are calculated from earlier-date completed games in the latest snapshot.

## Optional future ideas

- Historical-game simulation in the Simulation Lab. Recorded December 3, 2026 for later consideration. User decision pending. Revisit before scheduling or implementing. If approved, reconstruct pregame inputs and exclude the target result, later games and later data corrections.
