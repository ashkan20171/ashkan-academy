import test from 'node:test'
import assert from 'node:assert/strict'
import { buildNotificationEmail, summarizeOutbox, validateDeliveryPreferences } from '../server/notification-delivery.js'

test('email delivery preference requires an explicit boolean', () => {
  assert.deepEqual(validateDeliveryPreferences({ emailEnabled: true }), { valid: true, emailEnabled: true })
  assert.equal(validateDeliveryPreferences({}).valid, false)
  assert.equal(validateDeliveryPreferences({ emailEnabled: 'yes' }).valid, false)
})

test('notification email content is bounded and strips control characters', () => {
  const mail = buildNotificationEmail({ title: 'درس\nجدید', message: 'سلام\u0000 دانشجو', link: 'javascript:alert(1)' })
  assert.equal(mail.subject, 'درس جدید')
  assert.match(mail.text, /سلام دانشجو/)
  assert.doesNotMatch(mail.text, /javascript:/)
})

test('outbox summary counts known delivery states only', () => {
  assert.deepEqual(summarizeOutbox([{ status: 'sent' }, { status: 'pending' }, { status: 'failed' }, { status: 'unknown' }]),
    { pending: 1, sending: 0, sent: 1, failed: 2 })
})
