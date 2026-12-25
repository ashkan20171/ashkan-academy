import test from 'node:test'
import assert from 'node:assert/strict'
import { gradeAnswers, validateQuizPayload } from '../server/assessment.js'

const validQuiz = {
  title: 'آزمون مبانی', durationMinutes: 20, passingScore: 60,
  questions: [
    { prompt: 'HTML چیست؟', options: ['زبان نشانه‌گذاری', 'پایگاه داده'], correctOption: 0, points: 2 },
    { prompt: 'CSS برای چیست؟', options: ['طراحی ظاهر', 'مدیریت سرور'], correctOption: 0, points: 3 },
  ],
}

test('valid quiz payload passes validation', () => assert.equal(validateQuizPayload(validQuiz), null))
test('quiz validation rejects invalid correct option and excessive duration', () => {
  assert.match(validateQuizPayload({ ...validQuiz, durationMinutes: 400 }), /مدت آزمون/)
  assert.match(validateQuizPayload({ ...validQuiz, questions: [{ ...validQuiz.questions[0], correctOption: 9 }] }), /پاسخ صحیح/)
})
test('grading calculates weighted percentage and leaves unanswered questions incorrect', () => {
  const questions = [{ id: 1, correct_option: 0, points: 2 }, { id: 2, correct_option: 1, points: 3 }]
  const result = gradeAnswers(questions, [{ questionId: 1, optionIndex: 0 }])
  assert.deepEqual({ earned: result.earned, total: result.total, percentage: result.percentage }, { earned: 2, total: 5, percentage: 40 })
  assert.equal(result.details[1].correct, false)
})
