# Presentation and model follow-up, December 3, 2026

## Presentation

- Added an on-globe Globe → Route → Stadium sequence and a liquid-glass arrival card with the two team marks, venue and location.
- Corrected the manual orbit label so aerial venues say “aerial” and illustrative international venues say “schematic.”
- The camera, route and stadium mesh remain the existing Cesium implementation. The close-up uses estimated relief from dated USDA aerials; this does not certify the architecture or current roof state of each venue.
- The 30 domestic venues provide home close-ups for all 32 teams. International locations remain illustrative.

## Simulation Lab

- Pinned the 1,359 historical 2021–25 finals locally so reruns use the same input. Source revision and SHA-256 hashes are in `backtest.json`.
- Added ten equal-count calibration bins, a deterministic paired game-level bootstrap comparison against Elo and league baselines, and explicit validation gates.
- 2024–25 evaluation has 335 eligible games. Home-win ECE is 0.0809. Mean Brier difference versus Elo is -0.00355 with descriptive 95% interval [-0.02334, 0.01586]. The interval spans zero.
- Release gates remain false: 500 eligible holdout games, home-win ECE below 0.05, and point-in-time inputs. Revised finals have no original publication or correction timestamps. This audit cannot validate predictive or ATS accuracy.
- The Lab now separates finite-trial sampling variation from unmeasured model uncertainty.

## Verification

| Command | Result |
|---|---|
| `npm test` | Exit 0; 16 tests passed, 0 failed. |
| `npm run build` | Exit 0; local Cesium build with 272 games. |
| `node tests/browser.mjs` | Exit 0; automatic animated flight, route/stadium stages, visible venue card, 500-trial settlement, reload, presentation, international venue, reduced motion and 390-pixel layout. |
| `node tests/scenic-browser.mjs` | Exit 0; all 30 domestic venue close-ups rendered without page errors. |
| `git diff --check` | Exit 0; no whitespace errors. |

The original browser test tried to run the Lab on the December 3 matchup after its kickoff. The pregame-only Lab correctly disabled that action. The test now selects an upcoming Week 14 game for the simulation path and uses December 3 for the stadium flight. Physical-phone performance and commercial rights are still separate release checks.
