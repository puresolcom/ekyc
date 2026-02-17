# eKYC API

Express + TypeScript API for authentication and onboarding verification flows.

## Prerequisites

- Node.js 18+
- npm 9+

## Install dependencies

From the repository root:

```bash
npm install
```

## Run the API

### Development (watch mode)

```bash
npm --workspace @ekyc/api run dev
```

### Start once

```bash
npm --workspace @ekyc/api run start
```

By default, the API listens on `http://localhost:3000`.

You can override the port:

```bash
PORT=4000 npm --workspace @ekyc/api run start
```

## Type checking

```bash
npm --workspace @ekyc/api run typecheck
```

## Seed user (for local testing)

- `email`: `jane.doe@example.com`
- `password`: `password123`

## API conventions

- Base path: `/v1`
- JSON request/response bodies
- Auth header for protected routes: `Authorization: Bearer <accessToken>`
- `POST /v1/verification/submit` requires `Idempotency-Key` header
- All responses include `x-request-id`

## Error response format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input",
    "requestId": "...",
    "details": {
      "fieldErrors": {
        "email": "Invalid email address"
      }
    }
  }
}
```

## Endpoints

### 1) Login

`POST /v1/auth/login`

Request:

```json
{
  "email": "jane.doe@example.com",
  "password": "password123"
}
```

Success `200`:

```json
{
  "user": {
    "id": "USR-001",
    "email": "jane.doe@example.com",
    "fullName": "Jane Doe"
  },
  "session": {
    "accessToken": "...",
    "refreshToken": "...",
    "expiresAt": "2026-02-17T15:00:00.000Z"
  }
}
```

### 2) Refresh session

`POST /v1/auth/refresh`

Request:

```json
{
  "refreshToken": "<refreshToken>"
}
```

Success `200`:

```json
{
  "session": {
    "accessToken": "...",
    "refreshToken": "...",
    "expiresAt": "2026-02-17T15:00:00.000Z"
  }
}
```

### 3) Get current user

`GET /v1/user/me` (protected)

Headers:

```http
Authorization: Bearer <accessToken>
```

Success `200`:

```json
{
  "user": {
    "id": "USR-001",
    "email": "jane.doe@example.com",
    "fullName": "Jane Doe"
  }
}
```

### 4) Submit verification

`POST /v1/verification/submit` (protected)

Headers:

```http
Authorization: Bearer <accessToken>
Idempotency-Key: <unique-key>
```

Request:

```json
{
  "profile": {
    "fullName": "Jane Doe",
    "dateOfBirth": "1995-04-12",
    "nationality": "US"
  },
  "document": {
    "documentType": "PASSPORT",
    "documentNumber": "X1234567"
  },
  "address": {
    "addressLine1": "123 Main St",
    "city": "San Francisco",
    "country": "US"
  },
  "consents": {
    "termsAccepted": true
  }
}
```

Success `201`:

```json
{
  "submissionId": "SUB-550e8400-e29b-41d4-a716-446655440000",
  "draft": {
    "profile": {
      "fullName": "Jane Doe",
      "dateOfBirth": "1995-04-12",
      "nationality": "US"
    },
    "document": {
      "documentType": "PASSPORT",
      "documentNumber": "X1234567"
    },
    "address": {
      "addressLine1": "123 Main St",
      "city": "San Francisco",
      "country": "US"
    },
    "consents": {
      "termsAccepted": true
    }
  },
  "verification": {
    "status": "IN_PROGRESS",
    "updatedAt": "2026-02-17T15:00:00.000Z",
    "details": {
      "reasons": []
    }
  }
}
```

Notes:

- If the same user sends the same `Idempotency-Key` again, the API returns the original response payload.

### 5) Get verification status

`GET /v1/verification/status` (protected)

Headers:

```http
Authorization: Bearer <accessToken>
```

Success `200`:

```json
{
  "verification": {
    "status": "NOT_STARTED",
    "updatedAt": "2026-02-17T15:00:00.000Z",
    "details": {
      "reasons": []
    }
  }
}
```

## Quick curl flow

```bash
# 1) Login
LOGIN=$(curl -s -X POST http://localhost:3000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane.doe@example.com","password":"password123"}')

ACCESS_TOKEN=$(echo "$LOGIN" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).session.accessToken))")
REFRESH_TOKEN=$(echo "$LOGIN" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).session.refreshToken))")

# 2) Current user
curl -s http://localhost:3000/v1/user/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# 3) Refresh
curl -s -X POST http://localhost:3000/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\":\"$REFRESH_TOKEN\"}"

# 4) Submit verification
curl -s -X POST http://localhost:3000/v1/verification/submit \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Idempotency-Key: demo-key-1" \
  -H "Content-Type: application/json" \
  -d '{
    "profile":{"fullName":"Jane Doe","dateOfBirth":"1995-04-12","nationality":"US"},
    "document":{"documentType":"PASSPORT","documentNumber":"X1234567"},
    "address":{"addressLine1":"123 Main St","city":"San Francisco","country":"US"},
    "consents":{"termsAccepted":true}
  }'

# 5) Verification status
curl -s http://localhost:3000/v1/verification/status \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```
