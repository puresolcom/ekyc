# @ekyc/mobile

Expo React Native app for the eKYC flow, built with Expo Router + TypeScript.

## Features

- Auth flow with protected route groups (`(auth)` and `(app)`)
- Session bootstrap + persistence in `AsyncStorage`
- Auto token refresh and retry via Axios interceptor
- Tab navigation (`Home`, `Onboarding`, `Profile`)
- Multi-step onboarding draft form (Profile, Document, Address, Consents, Review)
- Verification submission with idempotency key support
- Verification status polling/refresh from API
- Theme mode switcher (system/light/dark)

## Run the app

### 1) Install dependencies (from monorepo root)

```bash
npm install
```

### 2) Start API (required for end-to-end flow)

```bash
npm --prefix apps/api run dev
```

API default: `http://localhost:3000`

### 3) Start mobile app

```bash
npm --prefix apps/mobile run start
```

Then open via Expo (iOS/Android/Web).

## Useful scripts

```bash
npm --prefix apps/mobile run start
npm --prefix apps/mobile run ios
npm --prefix apps/mobile run android
npm --prefix apps/mobile run web
npm --prefix apps/mobile run typecheck
```

## End-to-end (E2E) user flow

1. Open app → redirected to `/(auth)/login` when not authenticated.
2. Sign in (default prefilled values in screen: `jane.doe@example.com` / `password123`).
3. App navigates to tabs (`/(app)/(tabs)`).
4. Go to **Onboarding** tab and complete steps:
   - `PROFILE`
   - `DOCUMENT`
   - `ADDRESS`
   - `CONSENTS`
   - `REVIEW`
5. Open **Review** screen and submit verification.
6. On success, app returns to **Home** and shows verification status.
7. If token expires, app attempts refresh automatically; if refresh fails, user is signed out.

## API base URL override

By default mobile uses `http://localhost:3000`.
Override with Expo public env var:

```bash
EXPO_PUBLIC_API_BASE_URL=http://<your-host>:<port>
```
