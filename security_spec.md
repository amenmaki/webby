# Security Specification — HACKERS (hackers.com)

## 1. Data Invariants
1. **Identity Integrity**: No user may create an `AppListing`, `AppFilePayload`, or `VaultFile` with an `authorId` / `ownerId` other than `request.auth.uid`, nor may they mutate ownership after creation.
2. **Verified Email Mandate**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Atomic App + File Sync**: An `AppFilePayload` under `/appFiles/{appId}` cannot be created without a matching `/apps/{appId}` document existing in the same write batch (`existsAfter`), and vice versa (`existsAfter` on `/appFiles/{appId}` when creating `/apps/{appId}`).
4. **Payload Size & Schema Bounds**: Every string has strict `.size()` bounds, `sizeBytes` is bounded between `1` and `524288` (512 KiB), `base64Data` is bounded to `720000` chars, `sha256` must match `^[a-f0-9]{64}$`, and extra/shadow keys are rejected via `keys().hasOnly(...)`.
5. **Private Vault Isolation**: `VaultFile` documents in `/vaultFiles/{fileId}` are readable, listable, writable, and deletable strictly by their `ownerId`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`, and `createdAt` is immutable after creation.
7. **Controlled Download Counter**: Verified signed-in users may increment `downloadCount` by exactly `1` on published apps without modifying any other metadata fields.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated App Create**: Anonymous caller attempts `setDoc(/apps/app1, ...)` -> Denied (`request.auth == null`).
2. **Unverified Email Upload**: Signed-in user with `email_verified: false` creates `/apps/app2` -> Denied.
3. **Author Spoofing**: Verified user A attempts to create `/apps/app3` with `authorId: "userB"` -> Denied.
4. **Shadow Field Injection**: Verified user adds `isFeatured: true` or `adminVerified: true` to `/apps/app4` -> Denied by `keys().hasOnly(...)`.
5. **Orphaned App Without File**: Verified user creates `/apps/app5` without atomically creating `/appFiles/app5` -> Denied by `existsAfter`.
6. **Orphaned File Without App**: Verified user creates `/appFiles/app6` without `/apps/app6` -> Denied by `existsAfter`.
7. **Oversized Payload (Denial of Wallet)**: Verified user sets `sizeBytes: 99999999` or `base64Data` > 720000 -> Denied.
8. **ID Poisoning**: Verified user attempts to write to `/apps/invalid..id$with/chars` -> Denied by `isValidId()`.
9. **Client Timestamp Forgery**: Verified user passes a backdated `createdAt` instead of `serverTimestamp()` -> Denied by `incoming().createdAt == request.time`.
10. **Non-Owner Edit/Delete**: Verified user B attempts to update `description` or delete `/apps/appOwnedByA` -> Denied.
11. **Arbitrary Download Count Manipulation**: Verified user B sets `downloadCount: 999999` in a single update -> Denied (`incoming().downloadCount == existing().downloadCount + 1`).
12. **Vault File Snooping / Blanket List**: Verified user B queries `/vaultFiles` without filtering `ownerId == userB` or attempts `getDoc(/vaultFiles/userA_file)` -> Denied.
