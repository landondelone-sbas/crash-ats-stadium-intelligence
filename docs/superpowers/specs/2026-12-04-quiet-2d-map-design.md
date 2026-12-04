# Quiet 2D stadium map

## Intent

Make the fallback and optional 2D view readable at desktop and phone widths. The current pin buttons visibly print all stadium names over a compact US map, especially crowding the eastern half. The user chose a quiet map and asked to retain animation.

## Approach

Chosen: keep the existing national map and all 30 keyboard-accessible venue pins, but render pins as dots with no permanent text labels. Show a single name on hover or keyboard focus, and show the selected stadium in a clear detail card below the map graphic. The existing stadium search and game list remain available.

Considered: separate regional maps. They would give eastern pins more space but add navigation and hide the national route context. The user chose the quiet map instead.

## Behavior

- On opening 2D view, highlight the current game's venue. Draw only that matchup's visitor-home-stadium-to-game-venue route, using the same date-effective home origin as the 3D flight and travel briefing. A short moving light traces it once; the line then remains faintly visible.
- For an international venue outside the domestic map, show a clear "Venue outside this map" state and keep the venue search and briefing available. For two teams sharing a stadium, highlight that one pin without inventing a flight path.
- Selecting another pin highlights that venue, updates the detail card, and hides the matchup route until a game venue is selected again. Search selection and pin selection use the same venue state. The existing game list still lets users open a matchup.
- The detail card gives stadium name, city, roof type, and a clear route to its listed games. It sits in normal layout below the map graphic, never over the pins or map controls. The existing arrival card is hidden in 2D mode so two venue cards do not compete.
- Desktop hover and keyboard focus show one compact label near the active pin. Touch uses the detail card, with at least 44 px hit targets that do not visually enlarge all dots. Nearby eastern pins remain individually reachable by keyboard and search.
- Respect `prefers-reduced-motion`: show the final line and selected pin without tracing or pulsing. Keep the existing animated 3D globe and camera flow unchanged.

## Scope and checks

Use the existing SVG projection, venue registry, selection code, and CSS; add no map dependency. Preserve the 2D fallback when Cesium cannot load. Test that no pin text is visibly rendered by default, all 30 pins remain accessible, selecting a pin updates the card, the route has one origin and destination, and desktop/mobile layouts have no overlap or horizontal overflow. Check reduced motion and the normal 3D flight.
