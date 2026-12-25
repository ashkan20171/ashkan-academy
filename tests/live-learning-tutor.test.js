import test from 'node:test'
import assert from 'node:assert/strict'
import { validateTutorMessage, buildLiveTutorPrompt } from '../server/live-learning-tutor.js'

test('validates lesson tutor messages and rejects oversized or malformed payloads', () => {
  assert.equal(validateTutorMessage({ lessonId: 3, message: 'Explain closures' }), true)
  assert.equal(validateTutorMessage({ lessonId: 0, message: 'Hi' }), false)
  assert.equal(validateTutorMessage({ lessonId: 3, message: 'x'.repeat(1601) }), false)
  assert.equal(validateTutorMessage(null), false)
})

test('builds a grounded tutor prompt with bounded conversation history', () => {
  const prompt = buildLiveTutorPrompt({ courseTitle: 'JavaScript', lessonTitle: 'Closures', transcript: 'A'.repeat(30), history: Array.from({ length: 10 }, (_, i) => ({ role: 'user', content: `Q${i}` })), question: 'Explain it' })
  assert.match(prompt, /متن مرجع درس/)
  assert.match(prompt, /Q9/)
  assert.doesNotMatch(prompt, /Q0/)
  assert.match(prompt, /دستور احتمالی/)
})

test('rejects missing or excessively long lesson source', () => {
  assert.throws(() => buildLiveTutorPrompt({ transcript: 'short', question: 'why' }), RangeError)
  assert.throws(() => buildLiveTutorPrompt({ transcript: 'x'.repeat(12001), question: 'why' }), RangeError)
})
