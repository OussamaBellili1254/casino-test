# Goldplay — Play-Money Casino Demo

**Goldplay** is a small, self-contained **demo casino** built from scratch for demonstration and learning purposes. It runs entirely on your machine (or a single Node process) and uses **virtual play money only**.

> ⚠️ **This is not a real-money gambling product.** No deposits, no withdrawals, no prizes, no real currency, no connection to any gambling operator or game provider. Everything runs client-side/server-side locally with fake chips. If you or someone you know has a gambling problem, please contact a local support service (e.g. Gamblers Anonymous).

## What's inside

A single-page app with four demo games, served by a dependency-free Node static server:

- **Slots** — 3×3, 5 paylines, weighted reels, animated spin.
- **Blackjack** — classic rules vs. the house (dealer stands on all 17s, blackjack pays 3:2).
- **Roulette** — European single-zero wheel, canvas rendering, common bet types (color / odd-even / dozens / straight-up).
- **Crash** — multiplier cash-out game with a house edge, rendered on canvas.

Plus: virtual wallet with localStorage persistence, stats (spins, biggest win, hands played), a once-per-24h "daily bonus" of play chips, and a demo reset button.

## Run it

```bash
node server.js          # listens on 0.0.0.0:3000 (or $PORT)
```

Then open http://localhost:3000

There are **no dependencies** — Node ≥ 18 is enough. No `npm install` required.

## Dev check

```bash
node scripts/smoke.js   # DOM-stubbed smoke test: executes all four games end-to-end
```

## Honest scope

- The RNG is `Math.random()` — fine for a demo, **not** suitable for anything real.
- No user accounts, no persistence beyond your browser's localStorage, no network calls to third parties, no analytics, no real payment anything.
- The attached `contributing.md` / `license.md` / `security.md` / code files in this repo's history were not used to build this app. This project is original work and is intentionally not affiliated with any casino brand or provider.

## License

MIT (see `LICENSE`). Do what you like with it, but please keep it play-money only.
