import test from 'node:test'
import assert from 'node:assert/strict'

const validEmail = value => typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254
const validPassword = value => typeof value === 'string' && value.length >= 10 && value.length <= 128

test('email validation accepts normal email and rejects malformed values', () => {
  assert.equal(validEmail('student@example.com'), true)
  assert.equal(validEmail('not-an-email'), false)
  assert.equal(validEmail(''), false)
})
test('password policy requires 10 to 128 characters', () => {
  assert.equal(validPassword('SafePass123'), true)
  assert.equal(validPassword('short'), false)
  assert.equal(validPassword('x'.repeat(129)), false)
})
