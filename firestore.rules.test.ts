/**
 * Firestore Security Rules Test Specification (Dirty Dozen)
 * Run with @firebase/rules-unit-testing against the Firestore emulator.
 */
export const DIRTY_DOZEN_CASES = [
  { name: '1. Cross-user profile read denied', path: 'users/userA', op: 'get', as: 'userB', expect: 'PERMISSION_DENIED' },
  { name: '2. Owner spoofing on create denied', path: 'users/userA/goals/g1', op: 'create', as: 'userA', data: { ownerId: 'userB' }, expect: 'PERMISSION_DENIED' },
  { name: '3. Shadow field injection denied', path: 'users/userA', op: 'create', as: 'userA', data: { isAdmin: true }, expect: 'PERMISSION_DENIED' },
  { name: '4. Unverified email write denied', path: 'users/userA/goals/g1', op: 'create', as: 'userA_unverified', expect: 'PERMISSION_DENIED' },
  { name: '5. Orphaned task creation denied', path: 'users/userA/tasks/t1', op: 'create', as: 'userA', data: { goalId: 'missing-goal' }, expect: 'PERMISSION_DENIED' },
  { name: '6. Cross-user list scraping denied', path: 'users/userA/tasks', op: 'list', as: 'userB', expect: 'PERMISSION_DENIED' },
  { name: '7. Immutable createdAt tampering denied', path: 'users/userA/goals/g1', op: 'update', as: 'userA', expect: 'PERMISSION_DENIED' },
  { name: '8. ID poisoning denied', path: 'users/userA/goals/bad$id!', op: 'create', as: 'userA', expect: 'PERMISSION_DENIED' },
  { name: '9. Array flooding (>20 milestones) denied', path: 'users/userA/goals/g1', op: 'create', as: 'userA', expect: 'PERMISSION_DENIED' },
  { name: '10. Feedback PII scraping by non-admin denied', path: 'feedback', op: 'list', as: 'userB', expect: 'PERMISSION_DENIED' },
  { name: '11. Admin email spoofing (unverified) denied', path: 'feedback/fb1', op: 'get', as: 'spoofed_admin_unverified', expect: 'PERMISSION_DENIED' },
  { name: '12. Value poisoning on task update denied', path: 'users/userA/tasks/t1', op: 'update', as: 'userA', data: { estimatedMinutes: 99999 }, expect: 'PERMISSION_DENIED' },
] as const;
