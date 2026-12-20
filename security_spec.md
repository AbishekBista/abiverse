# Shelfmark Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every `UserProfile`, `MediaEntry`, and `SessionLog` document belongs to a single verified Firebase Auth user (`ownerId == request.auth.uid`). No cross-user reads, queries, or mutations are permitted.
2. **Immutable Provenance**: Once created, `ownerId`, `createdAt`, and (on `MediaEntry`) `mediaType` cannot be altered.
3. **Master Gate Integrity**: Every `SessionLog` under `/entries/{entryId}/logs/{logId}` must reference an existing parent `/entries/{entryId}` owned by the same `request.auth.uid`.
4. **Server Time Enforcement**: `createdAt` on creation and `updatedAt` on creation/update must equal `request.time`.
5. **Bounded Payloads**: All strings, numeric ranges, enum fields, array lengths (`tags <= 8`), and document IDs (`<= 128` alphanumeric/underscore/hyphen) are strictly validated in helper functions.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user spoofed ownerId on create**: `MediaEntry` with `ownerId: "victim-uid"` by `attacker-uid`.
2. **Ghost field injection (Shadow Update)**: `MediaEntry` create/update containing extra field `isAdmin: true`.
3. **Unverified email write**: `MediaEntry` create when `request.auth.token.email_verified == false`.
4. **ID poisoning**: Document ID `"../../etc/passwd"` or 500-character junk string on `/entries/{entryId}`.
5. **Unbounded notes payload**: `MediaEntry` with `notes` string of 5,000 characters (`> 2000`).
6. **Oversized tags list**: `MediaEntry` with `tags` array containing 9 elements (`> 8`).
7. **Invalid tag element type**: `MediaEntry` with `tags: [12345]`.
8. **Out-of-bounds rating**: `MediaEntry` with `rating: 11` or `rating: -1`.
9. **Immutable mediaType mutation**: Updating `mediaType` from `'game'` to `'book'` on an existing `MediaEntry`.
10. **Client-forged timestamp**: Creating `MediaEntry` with a backdated `createdAt` not equal to `request.time`.
11. **Orphaned SessionLog**: Creating `/entries/nonexistent/logs/log1` or under another user's `entryId`.
12. **Blanket list query scraping**: Listing `/entries` without filtering `where('ownerId', '==', request.auth.uid)`.
