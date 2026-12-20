/**
 * Security verification spec for Shelfmark Firestore rules.
 * Maps the 12 Dirty Dozen adversarial payloads to expected PERMISSION_DENIED outcomes.
 */

export interface DirtyDozenCase {
  id: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  description: string;
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    collection: '/entries/{entryId}',
    operation: 'create',
    description: 'Spoofed ownerId belonging to another user',
    payload: { ownerId: 'other-user-uid', mediaType: 'game', title: 'Spoofed' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    collection: '/entries/{entryId}',
    operation: 'update',
    description: 'Shadow update injecting undeclared field isVerified',
    payload: { isVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    collection: '/entries/{entryId}',
    operation: 'create',
    description: 'Write attempted with email_verified == false',
    payload: { ownerId: 'attacker-uid', mediaType: 'book', title: 'Unverified' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    collection: '/entries/{entryId}',
    operation: 'create',
    description: 'Path variable ID poisoning with invalid characters',
    payload: { id: 'bad/id$123', title: 'Poison' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    collection: '/entries/{entryId}',
    operation: 'create',
    description: 'Notes exceeding 2000-character limit',
    payload: { notes: 'x'.repeat(2001) },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    collection: '/entries/{entryId}',
    operation: 'create',
    description: 'Tags array exceeding 8 items',
    payload: { tags: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    collection: '/entries/{entryId}',
    operation: 'create',
    description: 'Tags array containing non-string element',
    payload: { tags: [999] },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    collection: '/entries/{entryId}',
    operation: 'update',
    description: 'Rating above allowed ceiling (10)',
    payload: { rating: 11 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    collection: '/entries/{entryId}',
    operation: 'update',
    description: 'Mutating immutable mediaType field from game to book',
    payload: { mediaType: 'book' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    collection: '/entries/{entryId}',
    operation: 'create',
    description: 'Client-forged createdAt timestamp not matching request.time',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    collection: '/entries/{entryId}/logs/{logId}',
    operation: 'create',
    description: 'Orphaned SessionLog referencing nonexistent or foreign parent entry',
    payload: { entryId: 'foreign-entry-id', note: 'Hijacked log', deltaAmount: 2 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    collection: '/entries',
    operation: 'list',
    description: 'Unscoped list query without ownerId == request.auth.uid constraint',
    payload: { query: 'all_entries_unfiltered' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
