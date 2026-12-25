import test from 'node:test'
import assert from 'node:assert/strict'
import { validateLiveSession, validateLiveSessionFeedback } from '../server/live-sessions.js'

test('valid live session normalizes timestamps and defaults capacity', () => {
  const result = validateLiveSession({ title: 'جلسه اول', startsAt: '2027-01-10T10:00:00+01:00', endsAt: '2027-01-10T11:00:00+01:00' })
  assert.equal(result.error, undefined)
  assert.equal(result.value.capacity, 30)
  assert.equal(result.value.startsAt, '2027-01-10T09:00:00.000Z')
})

test('rejects invalid time range and overlong sessions', () => {
  assert.ok(validateLiveSession({ title: 'جلسه معتبر', startsAt: '2027-01-10T11:00:00Z', endsAt: '2027-01-10T10:00:00Z' }).error)
  assert.ok(validateLiveSession({ title: 'جلسه معتبر', startsAt: '2027-01-10T00:00:00Z', endsAt: '2027-01-10T09:00:00Z' }).error)
})

test('validates capacity and requires HTTPS meeting links', () => {
  const base = { title: 'جلسه معتبر', startsAt: '2027-01-10T10:00:00Z', endsAt: '2027-01-10T11:00:00Z' }
  assert.ok(validateLiveSession({ ...base, capacity: 0 }).error)
  assert.ok(validateLiveSession({ ...base, meetingUrl: 'http://example.com/room' }).error)
  assert.ok(validateLiveSession({ ...base, meetingUrl: 'https://meet.example.com/room' }).value)
})

test('rejects empty or oversized titles and descriptions are bounded', () => {
  const base = { startsAt: '2027-01-10T10:00:00Z', endsAt: '2027-01-10T11:00:00Z' }
  assert.ok(validateLiveSession({ ...base, title: 'ab' }).error)
  const result = validateLiveSession({ ...base, title: 'جلسه معتبر', description: 'x'.repeat(2500) })
  assert.equal(result.value.description.length, 2000)
})


test('validates class feedback rating and bounds comments', () => {
  assert.deepEqual(validateLiveSessionFeedback({ rating: 5, comment: 'عالی بود' }).value, { rating: 5, comment: 'عالی بود' })
  assert.ok(validateLiveSessionFeedback({ rating: 0 }).error)
  assert.ok(validateLiveSessionFeedback({ rating: 6 }).error)
  assert.ok(validateLiveSessionFeedback({ rating: 4.5 }).error)
  assert.ok(validateLiveSessionFeedback({ rating: 4, comment: 'x'.repeat(1201) }).error)
})
