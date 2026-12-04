# M1 Dated Stadium Brief Implementation Plan

> **For agentic workers:** Use the existing test-driven workflow for each task below.

**Goal:** Complete the PRD's M1 stadium brief in the existing static Crash ATS app while retaining the globe and Lab.

**Architecture:** Preserve the current schedule JSON as the latest view and add a revision ledger for changed kickoff, status, venue and final facts. Keep briefing/travel/search logic in small pure modules. The browser uses an accessible SVG/list fallback alongside Cesium.

**Tech Stack:** Python 3 ingestion, JavaScript modules, Node tests, Cesium, HTML/CSS, GitHub Pages.

---

## Tasks

- [ ] Add synthetic ingestion tests for idempotent, moved, postponed and cancelled revisions; retain source check times and venue IDs.
- [ ] Add pure briefing tests for both teams' previous-game origin, home-base fallback, kickoff-based rest label, status and local clocks.
- [ ] Add venue search tests for names, aliases, team and city and a no-game date.
- [ ] Implement the briefing, travel and search modules and accessible 2D venue interface.
- [ ] Add missing/source labels for surface, roof state, elevation and venue fact date without guessing unverified facts.
- [ ] Verify browser selection, no-game venue search, no-WebGL fallback, schedule status and camera continuity.
- [ ] Run Python/Node tests, build, local and live browser checks; record limits, commit, push and confirm Pages deployment.
