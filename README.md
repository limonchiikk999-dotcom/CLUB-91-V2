# CLUB 91 V2

Premium black-and-gold market intelligence workspace for crypto learning and demo trading.

## Open the site
https://limonchiikk999-dotcom.github.io/CLUB-91-V2/

## Current experience
- Recurring CLUB 91 welcome screen with animated orbital rings.
- Mobile-first workspace with swipeable bottom navigation on phones and sidebar navigation on wider screens.
- Eight areas: Overview, Terminal, AI Core, Market Intelligence, Signal Journal, Performance, Academy, Strategy Lab.
- Public spot market data with Binance first and OKX / Bybit fallbacks.
- Candlestick chart powered by Lightweight Charts.
- Rule-based EMA / RSI / ATR analysis with explicit explanation and source labels.
- Browser-local demo positions with Entry / Stop / Target levels.
- Local signal journal and simulated performance history.
- No exchange API keys, no real order execution, no real-money trading.

## Important limitations
- AI Core is a rule-based indicator engine, not an LLM and not a prediction guarantee.
- The confluence score is not a probability of profit.
- Demo balances, positions, and history are stored in localStorage on this browser/device only.
- Public exchange endpoints may be unavailable, rate-limited, or delayed.
- The Strategy Lab currently applies indicator parameters to the latest candle set. It is not a full historical backtest and does not model fees, slippage, or execution quality.
- Market data is crypto spot only. Forex, equities, news, macro and on-chain data are not included.

## Main files
- `index.html` — app shell and all eight sections.
- `styles.css` — responsive visual system and motion.
- `app.js` — public market data, analysis, chart, demo positions, journal and performance.
- `lesson.html`, `scan.html`, `result.html` — compatibility redirects into the redesigned Academy, Terminal and AI Core sections.

## Deployment
GitHub Pages deploys from the repository root. Changes may take a short time to appear; refresh the page after deployment. If a browser keeps the old version, reopen the page or clear the site cache.
