import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canManageAcademyRole, validateLegacyMigrationConfirmation, normalizeAcademyUsage,
  isWithinPlanLimit, academySubscriptionIsCurrent, normalizeAcademyPermissions, canAccessAcademyPermission, isValidInviteAcceptance, canTransferAcademyOwnership,
} from '../server/academy-tenancy.js'

test('academy management is restricted to owners, academy admins and global admins', () => {
  assert.equal(canManageAcademyRole('owner'), true)
  assert.equal(canManageAcademyRole('admin'), true)
  assert.equal(canManageAcademyRole('instructor'), false)
  assert.equal(canManageAcademyRole('student', 'admin'), true)
})

test('legacy migration requires the exact academy slug confirmation', () => {
  assert.equal(validateLegacyMigrationConfirmation('my-academy', 'my-academy'), true)
  assert.equal(validateLegacyMigrationConfirmation('my-academy', 'My-Academy'), false)
  assert.equal(validateLegacyMigrationConfirmation('my-academy', ''), false)
  assert.equal(validateLegacyMigrationConfirmation('x', 'x'), false)
})

test('academy usage is normalized and rejects negative, fractional or unsafe counts', () => {
  assert.deepEqual(normalizeAcademyUsage({courses: 2, students: 10}), {courses:2,students:10,members:0,publishedJobs:0})
  assert.throws(() => normalizeAcademyUsage({courses:-1}))
  assert.throws(() => normalizeAcademyUsage({members:1.5}))
})

test('plan limits support finite limits and unlimited negative sentinel', () => {
  assert.equal(isWithinPlanLimit(2, 3), true)
  assert.equal(isWithinPlanLimit(3, 3), false)
  assert.equal(isWithinPlanLimit(100000, -1), true)
  assert.throws(() => isWithinPlanLimit(-1, 3))
})

test('academy subscription status requires a current active or trial period', () => {
  const now = Date.parse('2026-01-01T00:00:00.000Z')
  assert.equal(academySubscriptionIsCurrent({status:'active',current_period_end:'2026-02-01T00:00:00.000Z'}, now), true)
  assert.equal(academySubscriptionIsCurrent({status:'active',current_period_end:'2025-12-01T00:00:00.000Z'}, now), false)
  assert.equal(academySubscriptionIsCurrent({status:'canceled'}, now), false)
})


test('custom academy permissions are allow-listed, normalized and unique', () => {
  assert.deepEqual(normalizeAcademyPermissions(['view_reports','manage_members','view_reports']), ['manage_members','view_reports'])
  assert.throws(() => normalizeAcademyPermissions(['super_admin']))
  assert.throws(() => normalizeAcademyPermissions('view_reports'))
})

test('academy permission evaluation respects owner/admin hierarchy and explicit grants', () => {
  assert.equal(canAccessAcademyPermission({memberRole:'owner'},'manage_billing'), true)
  assert.equal(canAccessAcademyPermission({globalRole:'admin'},'manage_billing'), true)
  assert.equal(canAccessAcademyPermission({memberRole:'instructor',permissions:['view_reports']},'view_reports'), true)
  assert.equal(canAccessAcademyPermission({memberRole:'instructor',permissions:['view_reports']},'manage_billing'), false)
  assert.equal(canAccessAcademyPermission({memberRole:'student',permissions:[]},'unknown'), false)
})

test('academy invitation acceptance checks email, expiry and revocation', () => {
  const now=Date.parse('2026-01-01T00:00:00Z')
  const invite={email:'member@example.com',expires_at:'2026-01-02T00:00:00Z',accepted_at:null,revoked_at:null}
  assert.equal(isValidInviteAcceptance(invite,'MEMBER@example.com',now),true)
  assert.equal(isValidInviteAcceptance(invite,'other@example.com',now),false)
  assert.equal(isValidInviteAcceptance(invite,'member@example.com',Date.parse('2026-01-03T00:00:00Z')),false)
  assert.equal(isValidInviteAcceptance({...invite,revoked_at:'2026-01-01'},'member@example.com',now),false)
  assert.equal(isValidInviteAcceptance({...invite,accepted_at:'2026-01-01'},'member@example.com',now),false)
})

test('only the current owner can transfer ownership to another valid member role', () => {
  assert.equal(canTransferAcademyOwnership({actorRole:'owner',targetRole:'instructor',actorId:1,targetId:2}),true)
  assert.equal(canTransferAcademyOwnership({actorRole:'admin',targetRole:'student',actorId:1,targetId:2}),false)
  assert.equal(canTransferAcademyOwnership({actorRole:'owner',targetRole:'owner',actorId:1,targetId:2}),false)
  assert.equal(canTransferAcademyOwnership({actorRole:'owner',targetRole:'student',actorId:1,targetId:1}),false)
})
