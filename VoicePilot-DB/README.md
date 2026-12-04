# VoicePilot-DB API

Prisma 7, Neon/PostgreSQL, and Express backend for the VoicePilot Expo app.

## Setup

```powershell
npm install
npm exec -- prisma migrate deploy
npm run db:seed
npm test
```

## Run

```powershell
npm start
```

Set the Neon PostgreSQL connection string in `.env`. The API listens on `0.0.0.0:4000` by default. Health check:

```text
GET http://127.0.0.1:4000/health
```

## Authentication

The API supports database-backed email/password signup and login, opaque bearer sessions, email verification, phone OTP development flow, logout, and MVP Google/Apple adapters.

Demo credentials:

- `demo@voicepilot.com`
- `VoicePilot1!`
- Phone `+1 613-555-1234`
- Development verification/OTP code `123456`

Production must replace the development code and OAuth adapters with real email/SMS delivery and provider token verification.

## Connected data

Authenticated endpoints cover profile/settings, contacts, favorites, calls, participants, reactions, summaries, insights, memories, schedules, voice status, filters, and emergency-action records.

The React Native app accesses Prisma only through this API. Prisma must never be bundled into the mobile client.
