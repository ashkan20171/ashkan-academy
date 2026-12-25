import test from 'node:test'
import assert from 'node:assert/strict'
import { isAllowedMutationOrigin } from '../server/request-security.js'

const base = { method: 'POST', path: '/api/profile', host: 'academy.example.com', protocol: 'https' }

test('safe methods and signed payment webhooks are not blocked by browser origin checks', () => {
  assert.equal(isAllowedMutationOrigin({ ...base, method: 'GET', origin: 'https://evil.example' }), true)
  assert.equal(isAllowedMutationOrigin({ ...base, path: '/api/webhooks/stripe', origin: 'https://payments.example' }), true)
})

test('same-origin mutation is accepted and cross-origin mutation is rejected', () => {
  assert.equal(isAllowedMutationOrigin({ ...base, origin: 'https://academy.example.com' }), true)
  assert.equal(isAllowedMutationOrigin({ ...base, origin: 'https://evil.example' }), false)
})

test('configured public origin takes precedence over Host header', () => {
  assert.equal(isAllowedMutationOrigin({ ...base, origin: 'https://academy.example.com', configuredOrigin: 'https://academy.example.com' }), true)
  assert.equal(isAllowedMutationOrigin({ ...base, origin: 'https://other.example', configuredOrigin: 'https://academy.example.com' }), false)
})

test('cross-site fetch metadata and malformed origins are rejected', () => {
  assert.equal(isAllowedMutationOrigin({ ...base, fetchSite: 'cross-site' }), false)
  assert.equal(isAllowedMutationOrigin({ ...base, origin: 'not a url' }), false)
  assert.equal(isAllowedMutationOrigin({ ...base, origin: 'javascript:alert(1)' }), false)
})

test('non-browser API clients without Origin remain supported', () => {
  assert.equal(isAllowedMutationOrigin({ ...base }), true)
})
