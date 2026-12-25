import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldAuditRequest, buildAuditRecord } from '../server/audit.js'

test('audit only mutating sensitive API requests with authenticated actor and valid status', () => {
  assert.equal(shouldAuditRequest('POST', '/api/jobs', 201, 4), true)
  assert.equal(shouldAuditRequest('GET', '/api/jobs', 200, 4), false)
  assert.equal(shouldAuditRequest('POST', '/api/jobs', 201, null), false)
  assert.equal(shouldAuditRequest('POST', '/api/courses', 201, 4), false)
  assert.equal(shouldAuditRequest('POST', '/api/jobs', 500, 4), true)
})

test('audit records exclude query strings and request payloads', () => {
  const record = buildAuditRecord({ method: 'PATCH', path: '/api/admin/users/42?secret=x', statusCode: 200, actorUserId: 7, requestId: 'req-1' })
  assert.equal(record.action, 'PATCH /api/admin/users/42')
  assert.equal(record.resourceId, '42')
  assert.equal(record.actorUserId, 7)
  assert.equal('body' in record, false)
})

test('academy membership and ownership mutations are audited', () => {
  assert.equal(shouldAuditRequest('POST','/api/academies/4/transfer-ownership',200,7),true)
  assert.equal(shouldAuditRequest('PUT','/api/academies/4/members/8/permissions',200,7),true)
})
