import test from 'node:test'
import assert from 'node:assert/strict'
import { scheduleNextReview } from '../server/spaced-repetition.js'

test('successful recall increases intervals progressively',()=>{
  const first=scheduleNextReview({repetitions:0,easeFactor:2.5,intervalDays:0},4)
  assert.deepEqual(first,{repetitions:1,easeFactor:2.5,intervalDays:1})
  const second=scheduleNextReview(first,5)
  assert.equal(second.intervalDays,3)
  const third=scheduleNextReview({...second,intervalDays:3},5)
  assert.equal(third.intervalDays,8)
})

test('failed recall resets repetition and schedules a short retry',()=>{
  const next=scheduleNextReview({repetitions:5,easeFactor:2.8,intervalDays:30},1)
  assert.equal(next.repetitions,0)
  assert.equal(next.intervalDays,1)
})

test('ease factor and maximum interval stay bounded',()=>{
  const low=scheduleNextReview({repetitions:1,easeFactor:1.3,intervalDays:365},3)
  assert.ok(low.easeFactor>=1.3)
  assert.ok(low.intervalDays<=365)
})

test('invalid quality and repetition values are rejected',()=>{
  assert.throws(()=>scheduleNextReview({},6),/quality/)
  assert.throws(()=>scheduleNextReview({repetitions:-1},3),/repetitions/)
})
