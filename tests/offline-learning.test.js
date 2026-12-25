import test from 'node:test'
import assert from 'node:assert/strict'
import { canQueueOfflineRequest, validateOfflineProgress } from '../server/offline-learning.js'

test('offline queue is restricted to the lesson progress update route', () => {
  assert.equal(canQueueOfflineRequest('PUT', '/api/lessons/12/progress'), true)
  assert.equal(canQueueOfflineRequest('POST', '/api/orders'), false)
  assert.equal(canQueueOfflineRequest('PUT', '/api/admin/users/1'), false)
})
test('offline progress validates completion and playback position', () => {
  assert.deepEqual(validateOfflineProgress({ completed: false, positionSeconds: 30 }), { valid: true, value: { completed: false, positionSeconds: 30 } })
  assert.equal(validateOfflineProgress({ completed: 'yes', positionSeconds: 1 }).valid, false)
  assert.equal(validateOfflineProgress({ completed: true, positionSeconds: 86401 }).valid, false)
})
