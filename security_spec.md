# Health Pulse Security Specification

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`chatMessages`, `habitLogs`) is strictly owned by `userId`.
2. `ownerId` inside every document must match both `request.auth.uid` and the `{userId}` path segment.
3. Users must be authenticated with `request.auth.token.email_verified == true` for all reads and writes.
4. `createdAt` and `ownerId` are immutable after document creation.
5. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. Every string field is strictly bounded (`name` <= 80, `email` <= 160, `favouriteFruit` <= 60, `favouriteSport` <= 60, `text` <= 4000, `dailyChallengeId` <= 80), `badges` list is bounded to `<= 20` string items (each `<= 60`), enums (`studentClass`, `mode`, `language`, `role`, `mood`) are strictly allowlisted, numeric bounds are enforced (`waterGlasses` 0–20, `sleepHours` 0–16, `studyHours` 0–18, `breakMinutes` 0–480, `pointsEarned` 0–500, `totalPoints` 0–1000000), and extra shadow fields are rejected via `hasOnly()`.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Cross-user profile read (`get /users/otherStudent` signed in as `studentA`).
2. Cross-user subcollection write (`create /users/otherStudent/habitLogs/2026-11-26` with `ownerId: studentA`).
3. Identity spoofing (`create /users/studentA/habitLogs/2026-11-26` with `ownerId: studentB`).
4. Unverified email write (`create /users/studentA` with `email_verified: false`).
5. Shadow field injection (`create /users/studentA` with extra `isAdmin: true` or `diagnosis: "Fever"`).
6. Oversized string resource exhaustion (`create /users/studentA/chatMessages/m1` with 20KB `text`).
7. Invalid document ID poisoning (`create /users/studentA/habitLogs/bad$id!char`).
8. Unbounded array injection (`create /users/studentA` with 100 badges).
9. Non-string element in badges array (`create /users/studentA` with `badges: [12345]`).
10. Client-forged timestamp (`create /users/studentA/habitLogs/2026-11-26` with client `createdAt`).
11. Immutable field tampering on update (`update /users/studentA` changing `ownerId`, `email`, or `createdAt`).
12. Blanket list scraping (`list /users` or `list /users/otherStudent/chatMessages`).
