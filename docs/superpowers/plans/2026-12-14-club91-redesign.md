# CLUB 91 V2 Redesign Plan
Spec: docs/superpowers/specs/2026-12-14-club91-redesign-design.md

## Global constraints
- Preserve demo-only behavior; never add real order execution.
- No fake market prices or fake performance claims.
- Mobile-first, accessible controls, reduced-motion support.
- Keep all eight product sections and honest unavailable states.

## Tasks
1. Replace index.html with semantic shell, recurring welcome, responsive navigation, and eight clean section surfaces.
2. Replace styles.css with one cohesive responsive black/gold design system, circular HUD components, responsive navigation, and motion fallbacks.
3. Replace app.js with a compact market-data, analysis, chart, demo-position, journal, and section-navigation engine matching the new IDs.
4. Remove experience.css/experience.js from the active index page to avoid conflicting legacy behavior; leave files in repo but unused.
5. Verify HTML structure, JavaScript syntax, CSS media breakpoints, required IDs, no live-order endpoints, and mobile overflow constraints.

## Verification
- Run static parser/syntax checks against the exact generated files where local execution is available.
- Inspect GitHub-fetched committed content and check page links/cache-busting.
- Browser verification only if live browser automation has available wallet balance; do not claim device testing otherwise.
