# Firestore Security Specification (Phase 0: Payload-First TDD)

## 1. Data Invariants
1. **Strict User Ownership & Email Verification**: Every document in `/users/{userId}` and its subcollections (`dayCompletions`, `notebook`, `attempts`, `dailyPacks`) can only be read or mutated by an authenticated user whose `request.auth.uid == userId`, `request.auth.token.email_verified == true`, and `data.ownerId == request.auth.uid`.
2. **Master Gate Relational Integrity**: Subcollection documents under `/users/{userId}/...` cannot exist without a valid parent `/users/{userId}` document belonging to `request.auth.uid` (verified via `get()` on read/update/delete and `get()` or `getAfter()` on create).
3. **Immutable Ownership & Server Timestamps**: `ownerId` and `createdAt` are immutable after document creation (`incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`). `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **No Shadow Fields or Unbounded Payloads**: Every entity enforces exact `keys().hasAll(...) && keys().hasOnly(...)` on create, strict `affectedKeys().hasOnly(...)` action allowlists on update, `isValidId()` regex (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and bounded `.size()` checks on every string and array.
5. **PII Isolation**: No email/phone/address PII is persisted in Firestore documents; `users/{userId}` forbids `list` queries (`allow list: if false`) and restricts `get` strictly to the verified owner.
6. **Secure List Queries**: Subcollection `allow list` rules explicitly enforce `isVerifiedOwner(userId) && resource.data.ownerId == request.auth.uid` with zero `get()` or `exists()` lookups.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Read/Write**: `request.auth == null` reading `/users/uidA/notebook/nb-1` -> **DENIED**.
2. **Unverified Email Spoof**: `request.auth.uid == 'uidA'`, `request.auth.token.email_verified == false` writing `/users/uidA` -> **DENIED**.
3. **Cross-User Identity Spoof (Path vs Auth)**: `uidB` creating `/users/uidA/notebook/nb-1` with `ownerId: 'uidB'` -> **DENIED**.
4. **Cross-User Ownership Spoof (Payload ownerId)**: `uidA` creating `/users/uidA/notebook/nb-1` with `ownerId: 'uidB'` -> **DENIED**.
5. **Orphan Subcollection Write (Missing Master Gate)**: `uidA` creating `/users/uidA/attempts/att-1` when `/users/uidA` does not exist (and is not created in same batch) -> **DENIED**.
6. **Shadow Field Injection on Create**: `uidA` creating `/users/uidA` with extra ghost field `isAdmin: true` -> **DENIED**.
7. **Shadow Field Injection on Update**: `uidA` updating `/users/uidA/notebook/nb-1` adding `role: 'moderator'` -> **DENIED**.
8. **Immutable Field Tampering (`createdAt` / `ownerId`)**: `uidA` updating `ownerId` or `createdAt` on `/users/uidA/dayCompletions/1` -> **DENIED**.
9. **Client-Forged Timestamp**: `uidA` writing `updatedAt: '2026-01-01T00:00:00Z'` instead of `request.time` -> **DENIED**.
10. **Path ID Poisoning**: `uidA` creating `/users/uidA/notebook/invalid..slash$id` -> **DENIED** by `isValidId()`.
11. **Array / String Exhaustion (DoW)**: `uidA` writing `summary` with 10,000 characters or `completedBlockIds` with 50 elements -> **DENIED**.
12. **Blanket List Scraping**: `uidB` listing `/users/uidA/notebook` or `uidA` listing `/users` -> **DENIED**.
