import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLearningCoachPlan, validateCoachCompletion } from '../server/learning-coach.js'

test('creates a weekly plan from learning signals', () => {
  const plan = buildLearningCoachPlan({ courses: [{ id: 7, title: 'ریاضی', progress: 20 }, { id: 8, title: 'علوم', progress: 80 }], dueReviews: 3, quizAverage: 55, weakSkills: ['جبر'] })
  assert.ok(plan.weeklyMinutes > 0)
  assert.ok(plan.tasks.length <= 7)
  assert.ok(plan.tasks.some(task => task.key === 'reviews'))
  assert.ok(plan.tasks.some(task => task.key === 'skill-practice'))
  assert.equal(plan.tasks[0].day, 1)
})

test('provides a starter plan for learners without history', () => {
  const plan = buildLearningCoachPlan()
  assert.equal(plan.tasks.length, 1)
  assert.equal(plan.tasks[0].key, 'advanced-learning')
  assert.equal(plan.weeklyMinutes, 30)
})

test('tracks completed tasks and validates completion payloads', () => {
  const plan = buildLearningCoachPlan({ completedTaskKeys: ['reviews'], dueReviews: 2 })
  assert.equal(plan.tasks[0].completed, true)
  assert.equal(validateCoachCompletion({ taskKey: 'reviews' }), true)
  assert.equal(validateCoachCompletion({ taskKey: '../admin' }), false)
  assert.equal(validateCoachCompletion(null), false)
})
