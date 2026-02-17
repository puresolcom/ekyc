# eKYC Monorepo

This repository contains a full-stack eKYC system built as an npm workspace monorepo with shared contracts, a TypeScript Express API, and an Expo React Native mobile app.

## Workspace Structure

- `packages/contracts` — Shared Zod schemas and TypeScript types used by API and mobile
- `apps/api` — Express + TypeScript API (`/v1` endpoints)
- `apps/mobile` — Expo app with auth, onboarding flow, verification status, and theme settings

## Core Features

- Shared contract-first validation and typing with Zod
- Auth flow with login, refresh token rotation, and session expiry handling
- Axios interceptor on mobile for refresh-then-retry (single retry, no infinite loops)
- Multi-step onboarding with persisted draft state
- Verification submission with idempotency support
- Unified API error envelope handling

## Requirements

- Node.js 18+ (recommended)
- npm 9+

## Install

```bash
npm install
```

## Run

### API

```bash
npm run start -w @ekyc/api
```

API default base URL: `http://localhost:3000`

### Mobile (Expo)

```bash
npm run start -w @ekyc/mobile
```

If port conflict occurs, run:

```bash
npm run start -w @ekyc/mobile -- --port 8082
```

Optional API base URL override for mobile:

```bash
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000 npm run start -w @ekyc/mobile
```

## Validate & Test

### Type checks

```bash
npm run typecheck -w @ekyc/contracts
npm run typecheck -w @ekyc/api
npm run typecheck -w @ekyc/mobile
```

### Tests

```bash
npm run test -w @ekyc/api
npm run test -w @ekyc/mobile
```

## API Summary

Base path: `/v1`

- `POST /auth/login`
- `POST /auth/refresh`
- `GET /user/me`
- `POST /verification/submit` (requires `Idempotency-Key`)
- `GET /verification/status`

## Notes

- Onboarding is editable only when verification status is `NOT_STARTED`.
- Once submitted (`IN_PROGRESS` or later), onboarding is preview-only.
- Mobile state (session, onboarding draft, theme) is persisted locally.
