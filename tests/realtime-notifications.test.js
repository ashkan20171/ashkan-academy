import test from 'node:test'
import assert from 'node:assert/strict'
import { formatNotificationEvent, normalizeNotificationCursor } from '../server/realtime-notifications.js'

test('normalizes valid notification cursors and safely falls back', () => {
  assert.equal(normalizeNotificationCursor('42'), 42)
  assert.equal(normalizeNotificationCursor('-1', 7), 7)
  assert.equal(normalizeNotificationCursor('not-a-number', 3), 3)
  assert.equal(normalizeNotificationCursor('1.5', 9), 9)
})

test('formats an SSE event with an id and JSON payload', () => {
  const result = formatNotificationEvent({ id: 12, event: 'notification', data: { title: 'درس جدید' } })
  assert.match(result, /^id: 12\nevent: notification\ndata: /)
  assert.match(result, /درس جدید/)
  assert.ok(result.endsWith('\n\n'))
})

test('sanitizes invalid event names and omits invalid ids', () => {
  const result = formatNotificationEvent({ id: -2, event: 'bad event\ninjection', data: { unread: 2 } })
  assert.ok(!result.includes('id:'))
  assert.match(result, /^event: notification\n/)
})

test('serializes arbitrary payloads as one safe JSON data line', () => {
  const result = formatNotificationEvent({ data: { message: 'line 1\nline 2' } })
  assert.equal(result.split('\n').filter(line => line.startsWith('data:')).length, 1)
})
