import test from 'node:test'
import assert from 'node:assert/strict'
import { levelForXp, nextStreak } from '../server/gamification.js'

test('XP resolves the highest unlocked level and progress to the next',()=>{
  assert.deepEqual(levelForXp(0),{level:1,xp:0,title:'تازه‌وارد',nextXp:100,progress:0})
  assert.equal(levelForXp(250).level,2)
  assert.equal(levelForXp(250).progress,75)
  assert.equal(levelForXp(2500).progress,100)
  assert.equal(levelForXp(2500).nextXp,null)
})

test('XP level calculation rejects invalid values',()=>{
  assert.throws(()=>levelForXp(-1),RangeError)
  assert.throws(()=>levelForXp(1.5),RangeError)
})

test('streak remains unchanged for same-day activity',()=>{
  assert.deepEqual(nextStreak(4,'2026-12-24','2026-12-24'),{current:4,longest:4,lastActivityDate:'2026-12-24',changed:false})
})

test('streak increments on the next day and resets after a gap',()=>{
  assert.equal(nextStreak(4,'2026-12-23','2026-12-24').current,5)
  assert.equal(nextStreak(4,'2026-12-21','2026-12-24').current,1)
})

test('streak validates date format',()=>{
  assert.throws(()=>nextStreak(1,'yesterday','2026-12-24'),TypeError)
})
