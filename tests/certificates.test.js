import test from 'node:test'
import assert from 'node:assert/strict'
import { createCertificateSerial, isValidCertificateSerial } from '../server/certificates.js'

test('certificate serial is unique-looking and has the documented format', () => {
  const serial = createCertificateSerial(2026)
  assert.match(serial, /^AA-2026-[A-F0-9]{12}$/)
  assert.equal(isValidCertificateSerial(serial), true)
})

test('certificate serial validator rejects malformed values', () => {
  for (const value of ['', null, 'AA-2026-1234', 'aa-2026-ABCDEF123456', 'AA-20X6-ABCDEF123456'])
    assert.equal(isValidCertificateSerial(value), false)
})
