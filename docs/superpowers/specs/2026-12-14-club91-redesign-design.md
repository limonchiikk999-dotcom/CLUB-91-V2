# CLUB 91 V2 Redesign
Date: 2026-12-14

## Intent
Replace the inherited dashboard presentation with a coherent, premium, mobile-first trading education and demo-analysis workspace. The product is for learning market structure and practicing with simulated positions, not executing real orders.

## Goals
- A memorable black-and-gold visual identity with circular/orbital visual language.
- A custom welcome experience shown on every visit.
- Responsive navigation and layouts that work on narrow phones and desktop.
- Eight coherent work areas: Overview, Terminal, AI Core, Market Intelligence, Signal Journal, Performance, Academy, Strategy Lab.
- Keep market data public and visibly sourced; keep demo positions local to the browser.
- Preserve clear demo-only warnings and avoid fabricated prices, performance, or signal confidence.

## Non-goals
- Real exchange account connection or order execution.
- Cloud accounts/sync, paid subscriptions, news feeds, forex/stocks data.
- Claiming the rule-based score is a probability of profit.
- Claiming the simplified strategy lab is a full historical backtest.

## Constraints
- Existing GitHub Pages repository and vanilla HTML/CSS/JS.
- Existing Lightweight Charts CDN dependency may remain.
- Binance/OKX/Bybit public market endpoints with explicit unavailable states.
- LocalStorage demo state is device/browser-local.

## Approaches
1. Patch old CSS and add more overrides: fastest, but leaves conflicting markup and duplicated sections.
2. Replace the main page and style system while retaining a focused vanilla JS data/demo engine: recommended, removes legacy structure and keeps deployment simple.
3. Rebuild as a framework app: more setup and deployment risk on phone-managed GitHub Pages, unnecessary for this phase.

## Decision
Use approach 2. Replace index.html, styles.css, and app.js as a coordinated set. Retire the legacy experience overlay files from the active page path. Keep standalone lesson/scan/result pages untouched in this pass; they can be migrated after the core workspace is stable.
