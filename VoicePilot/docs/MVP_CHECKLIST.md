# VoicePilot MVP release checklist

Check a box after attaching evidence for the release candidate. Target both Android and iOS. Performance thresholds below are proposed pilot acceptance targets for staging, to be captured on a named device/network matrix. See [roadmap](MVP_ROADMAP.md) and [audit](PROJECT_STATUS.md).

## Build and environment

- [ ] Recover source provenance and record branch, baseline and worktree state for both projects. Reproduce dependency installation and typecheck with npm and checked-in lockfiles.
- [ ] Apply migrations to an isolated database and run backend typechecks, seed and HTTP smoke tests there. Prove backup restore using a disposable target and record the approved retention and migration rollback or forward-fix procedure.
- [ ] Validate SDK 57 dependencies and package advisory results for both projects. Resolve or document review of release-relevant findings. Establish a CI gate for typecheck, lint and isolated integration tests.
- [ ] Install signed Android and iOS builds and verify the embedded API addresses point to the intended HTTPS environment. Confirm no production credentials in the mobile bundle or logs. Record OS/device, build ID and API version.
- [ ] Exercise cold launch, navigation/back, sign-out and accessibility on both platforms with large text and screen readers. Check that call controls have accessible names and state. Confirm release navigation excludes demo auth, SOS and simulated AI, recording, scheduling notifications and other deferred claims.

## Accounts and privacy

- [ ] Create two fresh accounts using separate real test inboxes. Verify delivery and confirm login, resend, recovery, expired/used challenge rejection, revocation and session restore on relaunch. Verify concurrent challenge submissions allow only one consumption and resend limits are enforced.
- [ ] Confirm critical APIs deny unverified or expired sessions and that release demo OAuth, phone OTP and seeded credentials grant no access. Verify the old token fails after online logout. Simulate service outage at launch and confirm a valid stored native session can resume after reconnect without clearing credentials.
- [ ] Verify encrypted native session storage, HTTPS on every release request, approved web exposure/CORS configuration, and redaction of credentials and personal data in logs. Verify account switching and logout while data requests are in flight reveal no prior user data.
- [ ] Publish privacy disclosures covering live audio, provider data and metadata. Confirm audio is not recorded by default and test the account deletion workflow, session revocation and retention handling with disposable users. Verify recipient lookup cannot be used as an unrestricted directory.

## Two-party calling and history

- [ ] A fresh account adds or selects a verified peer without fixtures. Recipient sees correct caller and mood. Accept, decline, cancel and timeout each yield a visible outcome. An unrelated third account is denied room access and call history.
- [ ] Verify microphone grant, denial and revoked permission on Android and iOS. Capture starts only after permission and accepted connection. Confirm mute, supported speaker routing and hangup at either end, with mic released on exit or failure.
- [ ] Complete at least 20 staged test calls across Android↔iOS and same-platform pairs on Wi-Fi and cellular. At least 19 connect with audible speech in both directions within five seconds of acceptance on stable links. Zero crashes or wrong-recipient joins. Repeat with packet loss, app interruption and network switches and confirm bounded reconnect or visible termination.
- [ ] Confirm both participants see exactly one matching history entry after relaunch, with server-derived timestamps/outcome. Retry start/end requests and replay duplicate/out-of-order provider events in tests. Verify no duplicates, orphaned active calls, overwritten end times or stale summary redirects.
- [ ] Compare API failures, offline, reconnect and loading behavior on both devices. Essential screens retain independent loading and retry. No call is displayed as connected without media, and retries preserve call and account state.

## Operations and approval

- [ ] Exercise configured per-user quotas and a spend alert using staging traffic. Record monthly limits for database, media, mail and hosting, and who responds to alerts.
- [ ] Rehearse API rollback and previous build recovery. Confirm staging and production health checks, redacted incident logs, support and account-deletion channels, and ownership of monitoring.
- [ ] Record internal tester sign-off on all P0 paths, close release-blocking findings and approve closed beta. Verify store disclosures, signing and distribution details for each platform before seeking separate public release approval.
