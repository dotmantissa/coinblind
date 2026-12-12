# Exit Liquidity

**See who already sold before you try to.**

Exit Liquidity is a read-only Solana wallet analysis tool that answers a narrow question: *how crowded is the exit from the tokens I hold?* It compares each position with visible pool depth, measures how much the top profitable wallets have sold, checks whether supported pools are losing liquidity, and opens a token-level Autopsy with the evidence behind every verdict.

[Live demo](https://coinblind.vercel.app) · [Source](https://github.com/dotmantissa/coinblind) · Built for the **CoinGecko API × Solana Long Tail Hackathon**, Consumer Apps track.

![Wallet exit-exposure report](docs/screenshots/portfolio.png)

## What It Does

The product has two connected views:

1. **Wallet report.** A Solana address is read through the CoinGecko wallet-balances API. Native SOL, wrapped SOL, stablecoins, and holdings without a usable USD value are separated from the scored set. Up to eight non-stable holdings by value are deep-scored. Each card shows a verdict, confidence, score, concise explanation, and evidence access.
2. **Token Autopsy.** Selecting a holding loads its price history, holder count, supported liquidity events, large recent sells, top profitable wallets, and the full signal ledger. The Autopsy uses more API calls and loads only on demand.

The share card copies a short summary without including the wallet address. No transaction is constructed, no signature is requested, and no wallet connection is required to paste an address.

## Screenshots

| Landing | Token Autopsy |
| --- | --- |
| ![Landing page](docs/screenshots/landing.png) | ![PENGUIN token autopsy](docs/screenshots/autopsy.png) |

| Share card | High-exposure result |
| --- | --- |
| ![Share card](docs/screenshots/share-card.png) | ![Wallet result](docs/screenshots/portfolio.png) |

The screenshots use live CoinGecko data. The sample button in the app loads a public wallet with a verified high-exposure holding; the screenshot values can change as onchain data changes.

## Architecture

```mermaid
flowchart LR
  U[Browser] -->|wallet address| N[Next.js route handler]
  U -->|SWR JSON requests| N
  N --> R[Host rate limiter]
  R --> C[Server-only CoinGecko client]
  C --> M[TTL memory cache]
  C -->|x-cg-pro-api-key| G[CoinGecko Pro API]
  G -->|balances, traders, pools, PnL| C
  C --> D[Normalizers]
  D --> S[Exit-exposure scorer]
  S --> U
```

The API key is read only by server modules marked `server-only`. Client components receive normalized product data, never the key or raw upstream request configuration. API evidence records expose the CoinGecko path, fetch timestamp, and whether the copy came from cache.

### Request Flow

1. The browser submits a base58 Solana address.
2. `/api/wallet/[address]/exposure` validates the address and applies a host rate limit.
3. The server fetches Solana balances and wallet PnL concurrently.
4. Up to eight eligible holdings are scored with bounded concurrency (`3` tokens at a time).
5. For each selected token, the server fetches top traders, pools, and supported liquidity events concurrently.
6. The scorer re-normalizes weights over the signals that actually have data, calculates a confidence label, and returns a verdict.
7. The Autopsy route fetches holder history, daily OHLCV, and recent trades when the user opens a token.

Repeated upstream requests use an in-process TTL cache. The client also opts out of browser response caching for the API routes. `next` fetch revalidation is configured per endpoint as a second layer for deployments that support it.

## CoinGecko API Usage

The CoinGecko API is the sole source of wallet, token, trader, liquidity, holder, and price data. The application does not use a bundled fixture that pretends to be live data.

| Purpose | Endpoint |
| --- | --- |
| Solana wallet balances | `/onchain/wallets/{address}/balances?networks=solana&per_page=100` |
| Per-token wallet PnL | `/onchain/wallets/{address}/pnl?networks=solana&per_page=300` |
| Top profitable token traders | `/onchain/networks/solana/tokens/{address}/top_traders?traders=max&sort=realized_pnl_usd_desc` |
| Token pools and DEX metadata | `/onchain/networks/solana/tokens/{address}/pools?page=1&include=dex` |
| Supported pool liquidity events | `/onchain/networks/solana/pools/{pool}/liquidity_events?per_page=50` |
| Holder history | `/onchain/networks/solana/tokens/{address}/holders_chart?days=30` |
| Daily price history | `/onchain/networks/solana/tokens/{address}/ohlcv/day?limit=30` |
| Large recent trades | `/onchain/networks/solana/tokens/{address}/trades?trading_period=30d&trade_volume_in_usd_greater_than=1000&per_page=300` |
| Token metadata fallback | `/onchain/networks/solana/tokens/{address}/info` |

`top_traders` is a beta endpoint. It is generally limited to tokens created after 1 September 2023 and may return null fields. The implementation filters for usable positive-PnL traders and reports missing coverage rather than treating nulls as zero.

Liquidity events are only requested for PumpSwap and Meteora DAMM v2 pools. Other DEX pools remain visible in the pool count, but the liquidity-event layer is explicitly marked unavailable.

## Scoring Model

The score measures **exit exposure**, not price direction or contract safety. Signals are normalized to 0–100 risk, then combined with these base weights:

| Signal | Base weight | Calculation |
| --- | ---: | --- |
| Bag share | 35% | `holdingValueUsd / sum(top five visible pool reserves)` |
| Winner sell-through | 30% | Positive-realized-PnL-weighted `min(1, soldTokenAmount / boughtTokenAmount)` |
| Liquidity drain | 20% | `removedUsd / (addedUsd + removedUsd)` across supported events |
| Profit concentration | 10% | Top-three share of positive realized PnL, scaled from 35%→100% concentration |
| Holder divergence | 5% | Holder decline plus price decline over the observed window |

Bag-share bands are exhaustive:

| Visible depth share | Risk |
| --- | ---: |
| ≤ 0.5% | 0 |
| > 0.5%–2% | 25 |
| > 2%–5% | 50 |
| > 5%–10% | 75 |
| > 10% | 100 |

If a signal is unavailable, its weight is removed and the remaining weights are re-normalized. A score is `null` only when every signal is unavailable. The ratio in winner sell-through is capped at 100% because values above 100% can be caused by transfers, airdrops, multiple wallets, wash activity, or market-making. The UI therefore says **tokens sold**, never “cash withdrawn.”

### Verdicts

| Score | Confidence | Verdict |
| --- | --- | --- |
| 65–100 | Medium or high | High exit exposure |
| 40–64 | Medium or high | Mixed exit risk |
| 0–39 | Medium or high | No strong exit signal |
| Any | Low | Not enough data |

Low confidence always forces the gray `insufficient` state. The system does not show a green verdict when the data cannot support one.

### Confidence

- **Low:** fewer than eight profitable traders, missing bag-share data, or fewer than two available signals.
- **High:** at least 20 profitable traders, at least 70% with usable buy/sell amounts, plus liquidity and holder history.
- **Medium:** everything between those states.

The wallet report intentionally omits holder history and OHLCV to keep the first read fast, so its token scores are normally capped at medium confidence. The on-demand Autopsy loads those layers and can reach high confidence.

Wallet-level Exit Exposure is the value-weighted average of token scores, using only holdings that produced a non-null score. The report also returns the total portfolio value, the value that could be scored, the number of high-risk holdings, and a separate list of unscored assets.

## Solana Integration

- Address input accepts standard base58 Solana public keys and also supports `?wallet=<address>` deep links.
- Wallet connection uses the Solana Wallet Adapter with Phantom and Solflare adapters. The adapter supplies a public address only; no message is signed and no transaction is sent.
- All account reads are public-data reads. The project does not custody assets or request private keys.
- Native SOL (`11111111111111111111111111111111`) and wrapped SOL (`So111…1112`) are excluded from exit scoring because the top-trader model is not meaningful for those assets.
- A shared result page never adds the wallet address to the share text. The address is shown truncated inside the report only.

## API Reference

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Reports whether `COINGECKO_API_KEY` is configured. |
| `GET /api/wallet/[address]` | Normalized balances, total value, PnL status, evidence, and warnings. |
| `GET /api/wallet/[address]/exposure` | Full scored wallet report. |
| `GET /api/token/[address]/exit` | Token-level exit score without the heavier Autopsy collections. |
| `GET /api/token/[address]/autopsy` | Token score plus price, holders, liquidity events, trades, and trader evidence. |

All routes return JSON and use the Node.js runtime. Invalid addresses return `400`; upstream authentication failures return `502`; CoinGecko rate limits return `429` with a retry hint. Upstream error text is normalized into product error codes.

## Local Setup

Requirements: Node.js 20+ and pnpm 9.

```bash
pnpm install
cp .env.example .env.local
```

Set the server-side CoinGecko Pro key in `.env.local`:

```dotenv
COINGECKO_API_KEY=your_key_here
```

Then run:

```bash
pnpm dev
```

Open `http://localhost:3000`. The UI renders without the key, but every live wallet and token route requires it.

### Environment Variable

`COINGECKO_API_KEY` is a **server-only** secret. Do not prefix it with `NEXT_PUBLIC_`, do not add it to client components, and do not commit `.env.local`. The repository ignores `.env`, `.env.*`, and `.vercel/`; `.env.example` contains only an empty placeholder.

## Verification

```bash
pnpm test     # 13 unit tests across scoring, normalization, and formatting
pnpm lint     # ESLint / Next lint
pnpm build    # production build, type check, and route compilation
```

The live smoke test used during development was:

```bash
curl https://coinblind.vercel.app/api/health
curl 'https://coinblind.vercel.app/api/wallet/<solana-address>/exposure'
curl 'https://coinblind.vercel.app/api/token/<token-address>/autopsy?name=TOKEN&symbol=TOK&valueUsd=1000'
```

The verified demo case produced a 77/100 wallet score, with a high-exposure PENGUIN holding at roughly 50% of visible pool depth and 98% winner sell-through. These values are live and will move with the market.

## Deployment

The app is deployed on Vercel at **https://coinblind.vercel.app**. For a separate deployment:

```bash
vercel link
vercel env add COINGECKO_API_KEY production --sensitive
vercel --prod
```

Add the key to the Vercel server environment, not as a public/client variable. The production deployment must have `COINGECKO_API_KEY` configured before the wallet routes will work. The included GitHub Actions workflow runs tests, lint, and a production build on pushes to `main` and pull requests.

## Repository Layout

```text
src/
  app/                 Next.js App Router pages and API routes
  components/          Landing, portfolio, autopsy, evidence, and share UI
  lib/
    server/            Server-only CoinGecko client, normalizers, cache, routes
    scoring/           Transparent exit-exposure model
    types/             CoinGecko wire types and product contracts
    api.ts             Browser-side fetcher and Autopsy URL builder
    format.ts          Display helpers, including precise small-token values
tests/                 Unit tests for scoring, normalization, and formatting
docs/screenshots/      Live product screenshots used by this README
.github/workflows/     CI verification
```

## Data Integrity And Limitations

- **Visible tracked liquidity is not full market depth.** Bag share uses the sum of reserves from up to five returned pools. It does not model order-book depth or the price impact of a full liquidation.
- **Top-trader coverage is incomplete.** The endpoint is beta, may omit wallets, and returns a maximum view of the largest profitable traders. The score is evidence of concentration, not a prediction.
- **Wallet PnL is optional.** If CoinGecko returns no token-level cost basis, the report still scores exit exposure and labels wallet PnL as empty or unavailable.
- **Balance coverage is bounded.** The wallet balance request uses `per_page=100`; unusual wallets with more returned holdings are outside the first page. The UI states how many holdings were analysed.
- **Deep scoring is bounded.** Only the eight largest eligible holdings are scored to keep the first request predictable. The unscored list explains every exclusion.
- **Liquidity-event coverage is DEX-specific.** A supported pool is required for the liquidity signal. An unavailable signal is never treated as safe.
- **Caching and rate limiting are process-local.** The TTL cache and host rate limiter are intentionally lightweight for the hackathon deployment. A horizontally scaled production deployment should replace them with a shared store such as Redis.
- **No claim of executable exit value.** A verdict describes visible exit pressure and crowding, not a guaranteed sale price, slippage estimate, or trading recommendation.

## Hackathon Notes

This project was built during the Long Tail submission window as a new Consumer Apps entry. It does not include a Blink, transaction flow, or mobile wrapper; the deliberate product boundary is a fast, read-only wallet check with an evidence-rich drill-down. CoinGecko data is attributed in the app footer and on the share card.

Data by [CoinGecko API](https://www.coingecko.com/en/api). Solana wallet access is read-only and public.
