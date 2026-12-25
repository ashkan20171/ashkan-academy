import test from 'node:test'
import assert from 'node:assert/strict'
import { validateAiText, validateStudyKind, buildTutorFallback, buildStudyPrompt, learningInsights } from '../server/ai-learning.js'

test('AI text validation trims and enforces limits', () => {
  assert.deepEqual(validateAiText('  سلام  '), { value: 'سلام' })
  assert.ok(validateAiText('x').error)
  assert.ok(validateAiText('x'.repeat(20), { max: 10 }).error)
})

test('study kinds are allow-listed', () => {
  assert.equal(validateStudyKind('summary'), 'summary')
  assert.equal(validateStudyKind('system'), null)
})

test('fallback tutor returns a useful localized answer', () => {
  const answer = buildTutorFallback('چطور JavaScript را تمرین کنم؟', 'مبانی متغیرها')
  assert.match(answer, /JavaScript/)
  assert.match(answer, /زمینه درس/)
})

test('study prompt uses explicit task and source boundary', () => {
  const prompt = buildStudyPrompt('flashcards', 'متن درس')
  assert.match(prompt, /فلش‌کارت/)
  assert.match(prompt, /متن منبع/)
})

test('learning insights are bounded and actionable', () => {
  const result = learningInsights({ progress: 140, completedLessons: 2, totalLessons: 4 })
  assert.equal(result.progress, 100)
  assert.equal(result.completedLessons, 2)
  assert.equal(result.recommendations.length, 2)
})


test('OpenAI adapter safely stays disabled without an API key', async () => {
  const { requestOpenAi } = await import('../server/ai-learning.js')
  assert.equal(await requestOpenAi('hello', { apiKey: '' }), null)
})

test('OpenAI adapter reads Responses API output text', async () => {
  const { requestOpenAi } = await import('../server/ai-learning.js')
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    assert.match(options.headers.authorization, /^Bearer test-secret$/)
    return { ok: true, json: async () => ({ output_text: 'پاسخ آزمایشی' }) }
  }
  try { assert.equal(await requestOpenAi('hello', { apiKey: 'test-secret', model: 'test-model' }), 'پاسخ آزمایشی') }
  finally { globalThis.fetch = originalFetch }
})
