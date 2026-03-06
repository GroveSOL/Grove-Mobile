# 🌿 GROVE

> On-chain habit commitment staking for Solana Mobile Seeker.
> Users stake SOL/USDC against goals, prove progress with pod accountability, and earn $SKR rewards when they complete commitments.

## Table of Contents

- [Overview](#overview)
- [How GROVE Works](#how-grove-works)
- [$SKR Integration](#skr-integration)
- [Current Repo Status](#current-repo-status)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Monorepo Layout](#monorepo-layout)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [App Development](#app-development)
- [Anchor Program Development](#anchor-program-development)
- [Supabase Setup](#supabase-setup)
- [Edge Functions](#edge-functions)
- [Helius Setup](#helius-setup)
- [Token Math Rules](#token-math-rules)
- [Core Product Flows](#core-product-flows)
- [Security Checklist](#security-checklist)
- [Testing & Validation](#testing--validation)
- [Deployment Guide](#deployment-guide)
- [Operations Runbook](#operations-runbook)
- [Troubleshooting](#troubleshooting)
- [Useful Commands](#useful-commands)
- [Contributing](#contributing)
- [Disclaimer](#disclaimer)

---

## Overview

GROVE is a commitment protocol designed for high-accountability habit formation:

1. User creates a commitment and stakes real assets (SOL or USDC).
2. A pod (friends/accountability peers) verifies check-ins.
3. Missing obligations triggers slashing logic.
4. Successfully completing commitments returns principal and pays $SKR rewards.

The core mechanic is skin-in-the-game behavior change: the user is financially incentivized to stay consistent.

---

## How GROVE Works

### 1) Commit

- Choose habit type and duration: `7`, `14`, `21`, `30`, `60`, or `90` days.
- Select stake token (`SOL` or `USDC`) and amount.
- Commitment state is initialized on-chain and mirrored in off-chain records.

### 2) Check-In

- User submits proof media (photo/video) from mobile app.
- Proof metadata is stored in Supabase with ownership linkage.

### 3) Verify

- Pod members vote to approve or reject each check-in.
- Verification quorum resolves each check-in outcome.

### 4) Settle

- **Success path**: return stake + distribute $SKR rewards from GROVE reward wallet.
- **Failure path**: apply slash distribution to pod/charity, with protocol fee accounting.

---

## $SKR Integration

GROVE integrates with the **existing Seeker (SKR)** token and does **not** create its own token.

### Official ecosystem facts

- Name: `Seeker`
- Symbol: `SKR`
- Official mint: `SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3`
- Decimals: `9`
- Total supply: `10,000,000,000`
- Native staking: `https://stake.solanamobile.com`

### GROVE reward model

- No custom emissions.
- Rewards come from a pre-funded pool / ecosystem allocation / buyback model.
- Production design can route protocol fee revenue into market $SKR purchases for distribution.

### Reward schedule used in app logic

```ts
const SKR_REWARDS = {
  7:  5_000_000_000n,   // 5 SKR
  14: 8_000_000_000n,   // 8 SKR
  21: 10_000_000_000n,  // 10 SKR
  30: 12_000_000_000n,  // 12 SKR
  60: 15_000_000_000n,  // 15 SKR
  90: 20_000_000_000n,  // 20 SKR
};
```

---

## Current Repo Status

This repository is configured primarily for **devnet development**.

- `program/Anchor.toml` provider cluster defaults to `devnet`.
- `src/constants/solana.ts` uses devnet USDC mint and devnet-oriented stake bounds.
- `src/constants/skr.ts` currently points at a devnet SKR-like mint for testing.
- Official SKR mint remains `SKRbvo6...ZhW3` for production reference.

Before mainnet launch, audit every mint/program/network constant and all secret scopes.

---

## Architecture

```text
Mobile App (React Native + Expo Router)
  ├─ Typed UI components
  ├─ Hooks (business logic)
  ├─ Zustand stores (client state)
  ├─ TanStack Query (RPC/server state)
  └─ Service layer (wallet/Solana/Helius/Supabase)

On-chain (Solana + Anchor)
  └─ Grove program for commitment lifecycle, staking, slashing, and reward settlement

Off-chain (Supabase)
  ├─ Postgres (social state and metadata)
  ├─ Storage (proof media)
  ├─ Realtime (status updates)
  └─ Edge Functions (deadline checks, quorum, reward distribution, webhook processing)

Infra
  ├─ Helius enhanced RPC + webhook indexing
  └─ Solana Mobile Wallet Adapter v2 signing flows
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Mobile | React Native `0.74`, Expo SDK `51`, Expo Router |
| Language | TypeScript strict |
| State | Zustand + TanStack Query v5 |
| Styling | NativeWind + Tailwind |
| Solana client | `@solana/web3.js` v1.x + `@solana/spl-token` |
| Wallet | Solana Mobile Wallet Adapter protocol packages |
| Program | Anchor `0.30.0` (Rust) |
| Backend | Supabase (Postgres, Storage, Realtime, Edge Functions) |
| RPC/indexing | Helius |
| Device APIs | Expo Camera, Expo Notifications |

---

## Monorepo Layout

```text
app/                    # Expo Router routes
src/
  components/           # Presentational UI
  constants/            # Chain/token/static constants
  hooks/                # Business logic hooks
  program/              # Program account/instruction client helpers
  services/             # Supabase, Helius, wallet, storage, tx services
  stores/               # Zustand global state
  types/                # Domain and API types
  utils/                # Formatting, math, token/slash helpers
program/                # Anchor workspace
  programs/grove/
supabase/
  migrations/           # SQL migrations
  functions/            # Edge functions
```

---

## Prerequisites

Install before running:

- Node.js `>=20`
- Yarn `1.22+`
- Rust toolchain (`1.79+` recommended)
- Solana CLI (`1.18+`)
- Anchor CLI (`0.30.0`)
- Supabase CLI (latest)
- EAS CLI (for build/release)
- Android Studio + emulator (or Solana Mobile Seeker device)

Example:

```bash
npm i -g yarn eas-cli
cargo install --git https://github.com/coral-xyz/anchor anchor-cli --locked
```

---

## Quick Start

### 1) Install dependencies

```bash
yarn install
```

### 2) Configure `.env`

```bash
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
HELIUS_API_KEY=<helius-api-key>
HELIUS_RPC_URL=https://devnet.helius-rpc.com/?api-key=<helius-api-key>
SOLANA_NETWORK=devnet
GROVE_PROGRAM_ID=<deployed-anchor-program-id>
GROVE_REWARD_WALLET=<reward-wallet-pubkey>
EAS_PROJECT_ID=<optional-eas-project-id>
```

### 3) Initialize Supabase schema

```bash
supabase login
supabase link --project-ref <project-ref>
supabase db push
```

### 4) Build/deploy Anchor program

```bash
cd program
anchor build
anchor deploy --provider.cluster devnet
cd ..
```

### 5) Start app

```bash
yarn start
# or
yarn android
```

---

## Environment Variables

### App/runtime variables

| Variable | Required | Purpose |
|---|---|---|
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | Public client key |
| `HELIUS_API_KEY` | Recommended | REST API features |
| `HELIUS_RPC_URL` | Yes | Solana RPC endpoint |
| `SOLANA_NETWORK` | Yes | `localnet`, `devnet`, or `mainnet-beta` |
| `GROVE_PROGRAM_ID` | Yes | Grove Anchor program public key |
| `GROVE_REWARD_WALLET` | Recommended | Reward treasury public key |
| `SOLANA_KIT_FALLBACK_SECRET_KEY` | Optional | Local fallback signer path |
| `EAS_PROJECT_ID` | Optional | EAS project mapping |

### Edge Function secrets (Supabase)

Set with `supabase secrets set`:

- `SUPABASE_SERVICE_ROLE_KEY`
- `GROVE_REWARD_POOL_KEYPAIR`
- `HELIUS_API_KEY`
- `HELIUS_WEBHOOK_SECRET`

Never commit these values.

---

## App Development

### Route groups

- `app/(auth)` → onboarding/auth
- `app/(tabs)` → discover, grove, pod, profile
- `app/commitment/*` → create/detail/complete/check-in
- `app/pod/*` → pod detail/invite/verify
- `app/skr/*` → balance/rewards/stake views

### Coding conventions used in this repo

- Functional components with explicit typed props.
- Business logic in hooks/services, UI components stay presentational.
- `bigint` for all token accounting.
- Explicit loading/error/empty states.

### Quality gates

```bash
yarn tsc
yarn lint
```

---

## Anchor Program Development

Anchor workspace root: `program/`

### Build

```bash
cd program
anchor build
```

### Test

```bash
anchor test
# or
anchor test --skip-local-validator
```

### Deploy

```bash
anchor deploy --provider.cluster devnet
```

### Program config snapshot

- Anchor version: `0.30.0`
- Default provider cluster: `devnet`
- Program ID mapping defined in `program/Anchor.toml`

Keep `.env` `GROVE_PROGRAM_ID`, Anchor config, and on-chain deployed ID aligned.

---

## Supabase Setup

### Migrations included

1. `001_commitments.sql`
2. `002_pods.sql`
3. `003_proofs.sql`
4. `004_skr_rewards.sql`

Apply all pending migrations:

```bash
supabase db push
```

### Recommended checks after migration

- `commitments`, `check_in_records`, `verification_votes` tables exist.
- RLS policies are enabled and correct.
- Proof bucket exists and is private.
- Realtime publication includes required tables.

---

## Edge Functions

Current functions in `supabase/functions`:

- `check-in-deadline`
- `distribute-skr-rewards`
- `helius-webhook`
- `pod-notifications`
- `verification-quorum`

Deploy all:

```bash
supabase functions deploy
```

Deploy one:

```bash
supabase functions deploy distribute-skr-rewards
```

Local serve with env file:

```bash
supabase functions serve --env-file supabase/.env.local
```

---

## Helius Setup

GROVE uses Helius for:

- Enhanced tx data fetches
- Token balance lookups
- Webhook-based chain event ingestion

Configure:

- `HELIUS_API_KEY`
- `HELIUS_RPC_URL`

Register webhook target to your deployed `helius-webhook` function endpoint with shared secret auth.

---

## Token Math Rules

Never use floating-point for accounting.

- `SOL`: `1 SOL = 1_000_000_000n` lamports
- `USDC`: 6 decimals (`1_000_000n` base units)
- `SKR`: 9 decimals (`1_000_000_000n` base units)

Use number/string conversion only at display boundaries.

---

## Core Product Flows

### Commitment lifecycle

1. Create commitment with stake amount + duration.
2. Open proof windows and reminders.
3. Submit proof payload.
4. Resolve verification quorum.
5. Finalize completion or slash outcome.

### Reward lifecycle

1. Detect successful completion.
2. Compute duration-tier reward amount.
3. Transfer SKR from reward pool to user ATA.
4. Persist reward history row.

### Slash lifecycle

1. Mark missed/failed check-in.
2. Apply slash formula.
3. Distribute according to pod/charity + fee policy.
4. Record slash events for auditability.

---

## Security Checklist

- [ ] Keep private keys out of client/runtime logs.
- [ ] Scope Supabase service role key to backend-only execution.
- [ ] Rotate webhook secrets on schedule.
- [ ] Enforce RLS and test negative access cases.
- [ ] Add idempotency guards in reward/slash execution paths.
- [ ] Monitor reward treasury balance and transfer anomalies.
- [ ] Validate media ownership and check-in identity before verification.

---

## Testing & Validation

### App

```bash
yarn tsc
yarn lint
```

### Program

```bash
cd program
anchor build
anchor test
```

### Data layer

```bash
supabase db push
```

### Suggested CI sequence

1. Typecheck and lint.
2. Anchor build + tests.
3. Migration apply in staging DB.
4. Smoke test commitment → verify → settle flow.

---

## Deployment Guide

### A) Devnet demo deployment

1. Deploy Anchor program to devnet.
2. Push Supabase migrations.
3. Set function secrets.
4. Deploy Edge Functions.
5. Prefund reward wallet with devnet test token.
6. Validate end-to-end flows with test users.

### B) Mainnet production deployment

1. Audit and switch all constants from devnet to production values.
2. Confirm program ID consistency in all layers.
3. Configure production RPC/webhooks/secrets.
4. Prefund and secure reward treasury wallet.
5. Roll out app build and monitor settlement/reward metrics.

---

## Operations Runbook

### Daily checks

- Reward wallet balance above payout floor.
- Edge Function error rate and latency.
- Missed check-in and slash event anomaly detection.
- Webhook backlog/failed deliveries.

### Incident response priorities

1. Pause reward distribution if treasury or key integrity is suspect.
2. Isolate failing function and replay idempotently.
3. Rotate compromised secrets.
4. Publish status update and remediation summary.

---

## Troubleshooting

### “Missing Supabase configuration”

- Ensure `SUPABASE_URL` and `SUPABASE_ANON_KEY` are set.
- Restart Metro after changing env vars.

### Program ID mismatch

- Keep `GROVE_PROGRAM_ID`, Anchor config, and deployed ID synchronized.
- Rebuild/redeploy after changing `declare_id!`.

### Helius API errors

- Verify key validity and quota.
- Confirm RPC URL matches intended network.

### Android native build failures

- Validate Expo SDK 51 compatible Android SDK/NDK setup.
- Clean Gradle caches and rerun `yarn android`.

### BigInt serialization errors

- Convert `bigint` to string before JSON encoding.
- Avoid implicit arithmetic with `number` values.

---

## Useful Commands

### App

```bash
yarn start
yarn android
yarn ios
yarn tsc
yarn lint
```

### Anchor

```bash
cd program
anchor build
anchor test
anchor deploy --provider.cluster devnet
```

### Supabase

```bash
supabase login
supabase link --project-ref <project-ref>
supabase db push
supabase functions deploy
supabase secrets list
```

### Solana

```bash
solana config get
solana balance
solana-test-validator --reset
spl-token accounts
```

---

## Contributing

1. Create a branch for each focused change.
2. Keep changes typed, minimal, and consistent with repository patterns.
3. Run app + program checks before PR.
4. Include migration/env impact in PR notes.

Expected standards in this repo:

- No `any`.
- Bigint-safe token math.
- Explicit state handling (loading/error/empty).
- Hooks/services for business logic separation.

---

## Disclaimer

GROVE is experimental software. On-chain transactions are irreversible and staking/slashing mechanisms involve financial risk. Use devnet/test assets during development. Nothing in this repository is financial, legal, or tax advice.
