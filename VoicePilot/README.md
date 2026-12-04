# VoicePilot MVP

VoicePilot is an Expo/React Native voice-calling MVP connected to the separate `VoicePilot-DB` Prisma API.

## One-time setup

The mobile and database folders must be siblings:

```text
Documents/
  VoicePilot/
  VoicePilot-DB/
```

From `VoicePilot`, run:

```powershell
npm run setup
```

This installs both projects, applies the PostgreSQL migrations to the configured Neon database, seeds the demo data when the database is empty, runs the backend API verification, and type-checks the mobile app.

## Run the complete app

```powershell
npm run start:full
```

This starts the database API in the background and Expo in the current terminal.

For separate terminals:

```powershell
cd ..\VoicePilot-DB
npm start
```

```powershell
cd ..\VoicePilot
npm start
```

## API address

Web and iOS simulator:

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:4000
```

Android emulator:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000
```

Physical phones must use this computer's LAN IP instead of `127.0.0.1`.

## Demo account

- Email: `demo@voicepilot.com`
- Password: `VoicePilot1!`
- Phone: `+1 613-555-1234`
- Development OTP/email code: `123456`

## Connected and working

- Database-backed email/password signup and login
- Secure opaque server sessions persisted with Expo SecureStore
- Email-verification gate and resend flow
- Phone OTP development flow
- Google/Apple development OAuth adapters
- Contacts, favorites, call history, scheduled calls, memories, summaries, insights, voice status, settings, filters, reactions, and emergency-action records
- Database health check and authenticated HTTP API smoke test

## Still provider placeholders

- Real WebRTC/Twilio/LiveKit audio calling
- Email and SMS delivery
- Production Google and Apple token verification
- AI transcription, summaries, translation, and noise cancellation
- Cloud voice-file storage and real emergency notifications

These interfaces work in the MVP, and their database records are connected, but external providers still need production credentials and native configuration.
