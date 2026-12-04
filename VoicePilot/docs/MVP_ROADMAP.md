# VoicePilot MVP roadmap

The starting point is [Stage 4 and 30% readiness](PROJECT_STATUS.md). Preserve Expo, React Navigation, Express and Prisma. Use the [checklist](MVP_CHECKLIST.md) as the release gate. Estimates are person-days and include verification. In the file column, **DB** refers to the sibling VoicePilot-DB project. File names for new components are provisional.

## Scope and user journey

Two registered users open the app and verify their email. The caller adds or selects a verified recipient, chooses a call mood and starts a private audio call. The recipient sees the caller and mood and accepts or declines in the foreground. On acceptance, both speak and hear audio, can mute and end the call, and see the outcome and duration in history after relaunch.

| Priority | Scope |
|---|---|
| P0 | Verified email onboarding and recovery, protected routes and sessions, minimal recipient discovery, foreground one-to-one audio, mood, permission and call state, two-sided history, privacy/deletion, error recovery, monitoring, costs and signed Android/iOS builds. Disable demo identity, simulated SOS and other misleading release controls. |
| P1 | Favorites editing, scheduling with a verified reminder path, background ringing if pilot demand warrants it, richer accessibility and device coverage. |
| P2 | Real Google/Apple or phone sign-in, opt-in recording, STT/TTS, AI summaries, voice commands, noise removal, call insights, voice status, memories, reactions, walkie-talkie and shared whiteboard. |
| P3 | Live translation, PSTN/AI phone numbers, multiparty sessions, business cards, filtering and emergency notification features. |

## Dependency-ordered plan

| Phase and task | Likely files | Depends on | Priority / effort | Acceptance criteria and definition of done |
|---|---|---|---|---|
| 1. Restore a reproducible baseline and spike media on SDK 57 | `package.json`, lockfile, `app.json`, prospective `eas.json`, DB `package.json`, scripts | Source checkout provenance, devices, test provider account | P0 / 3–4d | Obtain Git metadata for both trees and baseline diff, pin supported runtimes, provision isolated test DB and install SDK 57 dev builds. Run existing checks against isolation and demonstrate two-way cross-platform audio with the leading provider. Record logs, provider limits and a go/no-go. |
| 1. Close unsafe development paths | `AuthScreens.tsx`, `AuthContext.tsx`, `AppNavigator.tsx`, `sessionStorage.ts`, `client.ts`, DB `src/app.ts`, `src/auth.ts` | Baseline | P0 / 3–5d | Release accepts HTTPS only, rejects demo auth paths, enforces verified access, and leaves no accessible simulated SOS or advertised placeholders. Route transitions follow auth state and sensitive storage is encrypted. Negative API tests and cold-launch/back/logout checks pass. |
| 2. Complete email onboarding and recovery | DB `src/app.ts`, `src/auth.ts`, schema/migration and mail integration, mobile auth screens/context | Isolated DB, sender domain and previous task | P0 / 3–5d | Signup, verify, resend, reset, login, logout and relaunch work with a real test inbox. Expired, replayed and concurrently submitted challenges fail safely. Record test results and mail limits. |
| 2. Add verified recipient selection and signaling | `MainScreens.tsx`, `FeatureScreens.tsx`, `DataContext.tsx`, `types.ts`, DB call/contact routes and schema | Verified auth, media provider decision | P0 / 4–6d | Two fresh accounts resolve each other through a privacy-preserving invite or exact identifier flow. Incoming UI renders caller and mood and supports accept, decline and timeout. Unrelated and unverified accounts cannot join. Save contract and integration results. |
| 2. Connect audio and native permission lifecycle | `FeatureScreens.tsx`, `app.json`, media integration, DB room authorization | Recipient/signaling and dev builds | P0 / 6–9d | Test Android↔iOS two-way audio, mute, supported routing, permission denial/retry, rejection and hangup on either side. No microphone capture before acceptance and permission. Save device evidence and failure traces. |
| 3. Reconcile call outcomes and stabilize data | `DataContext.tsx`, `AuthContext.tsx`, `MainScreens.tsx`, DB call routes/schema | Signaling and media | P0 / 4–6d | One server-derived outcome per call appears for both users after relaunch. Retry, disconnect and late/out-of-order events converge. Account switches cannot apply old responses. Outages show retry without discarding valid sessions. Pass integration tests. |
| 4. Complete security, privacy, performance and cost QA | Mobile app and DB API, Prisma, build configuration, privacy materials | Integrated journey and staging | P0 / 6–9d | Pass checklist thresholds and isolation tests. Document retention/deletion, backup restore, redaction, permission rationale, budget caps and incident response. Store results against the candidate version. |
| 5. Prepare signed builds and stage rollout | `app.json`, `eas.json`, DB hosting configuration, CI and release runbook | All P0 gates, signing and store access | P0 / 4–6d | Candidate installs on both platforms, production endpoints and rollback are verified, and internal sign-off precedes closed beta. Record builds, migration version, scope, owners and release decision. Public release requires separate approval. |

Total **33–50 person-days**. The first task should prove audio early against the current SDK while creating the safe environment needed for the rest of the work.

## Operating costs

Current bill and account plans are unknown. Neon PostgreSQL is the only documented hosted dependency in use by configuration. Express hosting, email and media vendors are undecided. Firebase is installed/configured in the mobile project but no active Firebase flow was found. No paid model, AI API, voice API, storage bucket or SMS service was identified in active code.

- Neon lists Free at $0 within 100 CU-hours per project per month and 1 GB per project. Launch lists $0.106/CU-hour and $0.35/GB-month. At a hypothetical 50 CU-hours and 1 GB the two metered line items total $5.65/month, before any other charges and regardless of actual account terms. [Neon pricing](https://neon.com/pricing)
- Candidate email delivery example: Resend lists $0 up to 3,000 emails/month with a 100/day cap, and Pro at $20/month for 50,000 emails. Verification, resends and recovery all count toward capacity. [Resend pricing](https://resend.com/pricing)
- Candidate media example: LiveKit advertises Build at $0/month and Ship from $50/month. Use the provider's WebRTC connection and transfer allowances and rates for app-to-app calling. Agent and telephony rates are for different usage. [LiveKit pricing](https://livekit.com/pricing)
- Planning scenario only: 100 monthly active users, 400 completed two-party calls at five minutes each, and 300 transactional emails yield 2,000 call minutes, 4,000 participant-minutes, and three emails per active user. Model monthly media as base plan plus billed connection and transfer after allowances, then divide total monthly spend by 100. Example subtotal using the illustrated Neon Launch usage, Resend Pro and LiveKit Ship begins at $75.65/month or $0.76 per active user before media overages, API hosting, logs, backups, taxes and release fees. No prediction of traffic or measured voice bitrate is implied. P0 AI and stored audio cost $0 because they are outside scope.
- Enforce per-user invitation and email quotas, cooldowns, max call duration/concurrency and provider usage alerts. Bound DB compute, retention and log volume, and monitor TURN/egress, staging and build consumption. If AI is later approved, estimate STT by recorded minutes, TTS by model units and LLM by tokens before enabling opt-in jobs. Disable unbudgeted provider features by default.
