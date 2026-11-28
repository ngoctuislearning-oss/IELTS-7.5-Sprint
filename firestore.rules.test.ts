/**
 * Phase 0 / Phase 5 Security Verification Suite: Dirty Dozen Adversarial Payloads
 * Mirrors the exact invariant checks enforced by firestore.rules.
 */

export interface AuthContext {
  uid: string;
  emailVerified: boolean;
}

export interface AdversarialCase {
  name: string;
  auth: AuthContext | null;
  pathUserId: string;
  docId: string;
  payload: Record<string, unknown>;
  parentProfileExists: boolean;
  operation: 'get' | 'list' | 'create' | 'update';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function evaluateNotebookWriteInvariant(c: AdversarialCase): 'PERMISSION_DENIED' | 'ALLOWED' {
  if (!c.auth || !c.auth.emailVerified || c.auth.uid !== c.pathUserId) {
    return 'PERMISSION_DENIED';
  }
  if (c.operation === 'list') {
    return c.payload.ownerId === c.auth.uid ? 'ALLOWED' : 'PERMISSION_DENIED';
  }
  if (!VALID_ID_REGEX.test(c.docId) || c.docId.length > 128) {
    return 'PERMISSION_DENIED';
  }
  if (!c.parentProfileExists) {
    return 'PERMISSION_DENIED';
  }
  const allowedKeys = new Set([
    'ownerId',
    'term',
    'tag',
    'ipa',
    'synonyms',
    'example',
    'lessonContext',
    'status',
    'createdAtISO',
    'lastReviewedAtISO',
    'createdAt',
    'updatedAt',
  ]);
  const keys = Object.keys(c.payload);
  if (!keys.every((k) => allowedKeys.has(k)) || keys.length !== allowedKeys.size) {
    return 'PERMISSION_DENIED';
  }
  if (c.payload.ownerId !== c.auth.uid) {
    return 'PERMISSION_DENIED';
  }
  if (typeof c.payload.term !== 'string' || c.payload.term.length < 1 || c.payload.term.length > 160) {
    return 'PERMISSION_DENIED';
  }
  if (c.payload.updatedAt !== 'REQUEST_TIME') {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOWED';
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    name: '1. Unauthenticated Read/Write',
    auth: null,
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidA' },
    parentProfileExists: true,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified Email Spoof',
    auth: { uid: 'uidA', emailVerified: false },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidA' },
    parentProfileExists: true,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Cross-User Identity Spoof (Path vs Auth)',
    auth: { uid: 'uidB', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidB' },
    parentProfileExists: true,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Cross-User Ownership Spoof (Payload ownerId)',
    auth: { uid: 'uidA', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidB', term: 'mitigate', updatedAt: 'REQUEST_TIME' },
    parentProfileExists: true,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Orphan Subcollection Write (Missing Master Gate)',
    auth: { uid: 'uidA', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidA', term: 'mitigate', updatedAt: 'REQUEST_TIME' },
    parentProfileExists: false,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Shadow Field Injection on Create (isAdmin)',
    auth: { uid: 'uidA', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidA', term: 'mitigate', isAdmin: true, updatedAt: 'REQUEST_TIME' },
    parentProfileExists: true,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Shadow Field Injection on Update (role)',
    auth: { uid: 'uidA', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidA', term: 'mitigate', role: 'admin', updatedAt: 'REQUEST_TIME' },
    parentProfileExists: true,
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Immutable ownerId Tampering',
    auth: { uid: 'uidA', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidOther', term: 'mitigate', updatedAt: 'REQUEST_TIME' },
    parentProfileExists: true,
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client-Forged Timestamp',
    auth: { uid: 'uidA', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidA', term: 'mitigate', updatedAt: '2026-01-01T00:00:00Z' },
    parentProfileExists: true,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Path ID Poisoning',
    auth: { uid: 'uidA', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'bad..id$poison',
    payload: { ownerId: 'uidA', term: 'mitigate', updatedAt: 'REQUEST_TIME' },
    parentProfileExists: true,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Oversized String Exhaustion (DoW)',
    auth: { uid: 'uidA', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidA', term: 'x'.repeat(2000), updatedAt: 'REQUEST_TIME' },
    parentProfileExists: true,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Cross-User List Scraping',
    auth: { uid: 'uidB', emailVerified: true },
    pathUserId: 'uidA',
    docId: 'nb-1',
    payload: { ownerId: 'uidA' },
    parentProfileExists: true,
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
