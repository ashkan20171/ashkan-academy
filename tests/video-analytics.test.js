import test from 'node:test'
import assert from 'node:assert/strict'
import { validateWatchEvent, summarizeVideoAnalytics, formatStorageUsage } from '../server/video-analytics.js'

test('validates bounded, idempotent video watch events', () => {
  assert.deepEqual(validateWatchEvent({eventId:'12345678-1234-1234',watchedSeconds:15,positionSeconds:90}), {
    value:{eventId:'12345678-1234-1234',watchedSeconds:15,positionSeconds:90}
  })
  assert.ok(validateWatchEvent({eventId:'bad',watchedSeconds:15,positionSeconds:90}).error)
  assert.ok(validateWatchEvent({eventId:'12345678-1234-1234',watchedSeconds:31,positionSeconds:90}).error)
  assert.ok(validateWatchEvent({eventId:'12345678-1234-1234',watchedSeconds:15,positionSeconds:86401}).error)
})

test('summarizes per-lesson views and watch time', () => {
  const result=summarizeVideoAnalytics([
    {lesson_id:1,lesson_title:'Intro',views:4,unique_learners:2,watched_seconds:60},
    {lesson_id:2,lesson_title:'Advanced',views:2,unique_learners:1,watched_seconds:90}
  ])
  assert.equal(result.totalViews,6)
  assert.equal(result.totalWatchedSeconds,150)
  assert.equal(result.lessons[0].averageWatchSeconds,15)
})

test('formats storage values without losing raw bytes', () => {
  assert.deepEqual(formatStorageUsage(1048576),{bytes:1048576,value:1,unit:'MB'})
  assert.throws(()=>formatStorageUsage(-1),TypeError)
})
