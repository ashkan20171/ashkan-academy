import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLearningIntelligence } from '../server/learning-intelligence.js'

test('detects elevated learning risk and returns targeted interventions', () => {
  const result = buildLearningIntelligence({
    courses: [{ progress: 10 }, { progress: 30 }], quizAverage: 45,
    dueReviews: 5, lastActivityDays: 8, weakSkills: ['web', 'data']
  })
  assert.equal(result.riskLevel, 'high')
  assert.equal(result.averageProgress, 20)
  assert.ok(result.actions.some(action => action.title === 'مرورهای سررسیدشده'))
  assert.ok(result.actions.some(action => action.title === 'تقویت نتیجه آزمون‌ها'))
})

test('handles a new student without learning history', () => {
  const result = buildLearningIntelligence()
  assert.equal(result.riskScore, 0)
  assert.equal(result.riskLevel, 'low')
  assert.equal(result.actions[0].title, 'شروع مسیر یادگیری')
})

test('clamps out-of-range values and caps recommendations', () => {
  const result = buildLearningIntelligence({
    courses: [{ progress: 150 }, { progress: -50 }], quizAverage: 130,
    dueReviews: 100, lastActivityDays: 100, weakSkills: Array(12).fill('skill')
  })
  assert.equal(result.averageProgress, 50)
  assert.equal(result.quizAverage, 100)
  assert.equal(result.riskScore, 68)
  assert.ok(result.actions.length <= 6)
})
