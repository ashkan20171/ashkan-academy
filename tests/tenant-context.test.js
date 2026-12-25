import test from 'node:test'
import assert from 'node:assert/strict'
import { canAccessOrganization } from '../server/tenant-context.js'

function fakeDb(membership = false, organization = true) {
  return { prepare(sql) { return { get() { return sql.includes('employer_members') ? (membership ? { ok: 1 } : undefined) : (organization ? { id: 1 } : undefined) } } } }
}

test('organization access is membership-scoped for non-admin users', () => {
  assert.equal(canAccessOrganization(fakeDb(true), 5, 1, 'student'), true)
  assert.equal(canAccessOrganization(fakeDb(false), 5, 1, 'student'), false)
})

test('admins can access existing organizations but invalid identifiers are rejected', () => {
  assert.equal(canAccessOrganization(fakeDb(), 1, 1, 'admin'), true)
  assert.equal(canAccessOrganization(fakeDb(false, false), 1, 1, 'admin'), false)
  assert.equal(canAccessOrganization(fakeDb(true), 0, 1, 'admin'), false)
})
