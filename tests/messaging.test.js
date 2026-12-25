import test from 'node:test'
import assert from 'node:assert/strict'
import { validateDirectMessage, normalizeParticipantPair } from '../server/messaging.js'

test('direct message trims valid content', () => {
  assert.deepEqual(validateDirectMessage({ body: '  سلام  ' }), { valid: true, body: 'سلام' })
})
test('direct message rejects empty and oversized content', () => {
  assert.equal(validateDirectMessage({ body: '   ' }).valid, false)
  assert.equal(validateDirectMessage({ body: 'x'.repeat(4001) }).valid, false)
})
test('participant pair is stable regardless of order', () => {
  assert.deepEqual(normalizeParticipantPair(9, 3), [3, 9])
  assert.deepEqual(normalizeParticipantPair(3, 9), [3, 9])
  assert.equal(normalizeParticipantPair(3, 3), null)
  assert.equal(normalizeParticipantPair(0, 9), null)
})
