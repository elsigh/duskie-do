# Duskie-Do

Duskie-Do is an Ash dog-agent demo for x402 agent commerce.

The app has two local dog-agent services:

- **Duskie-Do Portrait Parlor** sells NFT-ready portrait metadata and SVG image data.
- **Waffles Scent Mail** exposes free inbox previews and paid full-message reads, modeled like email for dogs.

## Routes

Portrait Parlor:

- `GET /api/portrait-parlor/catalog`
- `GET /api/portrait-parlor/collectible`
- `GET /api/portrait-parlor/commission`

Waffles Scent Mail:

- `GET /api/waffles/scent-mail/catalog`
- `GET /api/waffles/scent-mail/inbox`
- `GET /api/waffles/scent-mail/message?id=hydrant-001&reader=duskie-do`
- `POST /api/waffles/scent-mail/wall`

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

For real x402 payment attempts, set a receiving wallet and a funded demo buyer wallet in `.env.local`.
The buyer wallet needs Base Sepolia USDC.

```bash
pnpm duskie
```

The CLI prints the local endpoint URLs and the configured public buyer address.

## Checks

```bash
pnpm typecheck
pnpm build
```
