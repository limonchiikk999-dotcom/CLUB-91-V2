# CLUB 91 V2

Premium black-and-gold crypto learning and demo-trading workspace.

## Included
- Eight sections: Overview, Terminal, AI Core, Market Intelligence, Signal Journal, Performance, Academy and Strategy Lab.
- Public crypto market data with Binance primary source and OKX fallback.
- Candlestick charts powered by Lightweight Charts.
- Rule-based educational analysis using EMA 20/50, RSI 14 and ATR.
- Local demo balance and virtual positions with stop/take monitoring.
- Signal snapshots and local performance history.
- Responsive layout for desktop and mobile.

## Demo-only safety
This project does not connect to exchange accounts and does not send real orders. The demo balance is virtual and stored in the current browser's localStorage. Data and history do not synchronize across devices.

## Known limitations
- The rule-based score is not a probability of profit or a prediction guarantee.
- The initial Strategy Lab experiment only counts EMA crossovers; it is not a full backtest.
- Demo fills are simplified and do not model fees, slippage, spread, funding or execution latency.
- Market data is public, may be delayed or unavailable, and is not guaranteed to be suitable for execution.
- Forex, stocks, news, on-chain data and macro calendar are not implemented.

## Deploy
GitHub Pages is configured to deploy from `main` / root. Open:
https://limonchiikk999-dotcom.github.io/CLUB-91-V2/

## Files
- `index.html` — app structure and page sections
- `styles.css` — visual system and responsive layout
- `app.js` — market data, analysis, chart and demo state
