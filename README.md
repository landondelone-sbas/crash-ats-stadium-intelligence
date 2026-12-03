# Crash ATS Stadium Intelligence
     
Run `npm ci`, `npm run build` and `npm start` here. Open http://127.0.0.1:4178 in a WebGL 2 browser. The local server uses Python 3. Node 24.18 and Chrome were used for verification. No API keys required.
     
Select a week to browse every matchup, including pending games. A date filters by the NFL’s Eastern calendar. Kickoff is displayed in venue time. Choose Globe for a whole-Earth view, Route to frame the travel estimate, Replay flight for the full approach, or Orbit stadium for an 18-second camera move. Drag to interrupt the flight. Presentation view removes schedule controls. Escape restores them.
     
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
     
Coverage is the 2026 regular season. The December 3 schedule snapshot requires editorial refresh for future flexes. The stadium geometry is a shared cutaway with approximate centroids. Roof position and team itineraries are unknown. Forecasts require a current NWS period covering kickoff. League and map data otherwise work locally. Commercial schedule redistribution and monetized video rights have not been cleared in this project.
December 3 venue update: all 30 domestic venues use dated USDA aerials over an estimated 3D stadium footprint. Buffalo uses a schematic over its construction-era aerial. International locations use the earlier schematic. Team logos come from the local sports video cache. The local server refreshes all 18 ESPN scoreboards on startup and every six hours, retrying a failed refresh after 15 minutes. Reload the page to see a newer snapshot or use npm run refresh to fetch now. Phase 2 team records and scoring totals are calculated from earlier-date completed games in the latest snapshot.

## Optional future ideas

- Historical-game simulation in the Simulation Lab. Recorded December 3, 2026 for later consideration. User decision pending. Revisit before scheduling or implementing. If approved, reconstruct pregame inputs and exclude the target result, later games and later data corrections.
