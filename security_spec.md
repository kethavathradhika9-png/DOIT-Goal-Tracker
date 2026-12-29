# DOIT Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document under `/users/{userId}` (profile, goals, tasks, activityDays, chatMessages, insights, notifications, achievements) can only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` and `data.ownerId == userId`.
2. **No Orphaned Tasks**: Creating a task under `/users/{userId}/tasks/{taskId}` requires that `/users/{userId}/goals/{goalId}` exists under the exact same user.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never change on update. `createdAt == request.time` on create; `updatedAt == request.time` on update.
4. **No Shadow Fields**: Every `create` verifies both `hasAll(required)` and `hasOnly(allowed)`. Every `update` uses action-based `affectedKeys().hasOnly(...)` inside the validation helper gate.
5. **Bounded Arrays & Strings**: Every string has `.size()` bounds. `milestones`, `weeklyObjectives`, and `resources` lists are capped at `<= 20` entries. Document IDs match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.
6. **PII Isolation**: User profile emails live only inside owner-only `/users/{userId}`. Feedback entries allow validated anonymous/signed-in creation, but only the verified admin email (`kethavathradhika9@gmail.com` with `email_verified == true`) or the entry's own `ownerId` can read or list feedback.
7. **Zero Unverified Access**: All authenticated user writes require `request.auth.token.email_verified == true`.
8. **Server-Side AI Guardrails**: Gemini API calls stay exclusively on Express (`/api/ai/*`), verify the Firebase ID token via `firebase-admin/auth`, and enforce per-user/IP rate limits.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-User Profile Read**: User B attempts `get /users/userA`.
2. **Owner Spoofing on Create**: User A attempts `create /users/userA/goals/g1` with `ownerId: "userB"`.
3. **Shadow Field Injection**: User A creates `/users/userA` with an extra field `isAdmin: true`.
4. **Unverified Email Write**: User with `email_verified: false` attempts `create /users/userA/goals/g1`.
5. **Orphaned Task Creation**: User A creates `/users/userA/tasks/t1` referencing non-existent `goalId: "missing-goal"`.
6. **Cross-User List Scraping**: User B attempts `list /users/userA/tasks`.
7. **Immutable Timestamp Tampering**: User A updates `/users/userA/goals/g1` changing `createdAt` to an older client timestamp.
8. **ID Poisoning**: User A attempts `create /users/userA/goals/bad$id!with/junk`.
9. **Array Flooding**: User A creates a goal with `milestones` array containing 25 items (> 20).
10. **Feedback PII Scraping**: Signed-in non-admin User B attempts `list /feedback` without filtering to `ownerId == userB`.
11. **Admin Email Spoofing**: Attacker with `email: "kethavathradhika9@gmail.com"` and `email_verified: false` attempts `get /feedback/fb1`.
12. **Value Poisoning on Update**: User A updates `/users/userA/tasks/t1` setting `estimatedMinutes: 99999` or `status: "hacked"`.
