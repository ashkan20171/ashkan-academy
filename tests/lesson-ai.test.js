import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLessonAiPrompt } from '../server/lesson-ai.js'

const source = 'این متن آموزشی درباره اصول پایه برنامه‌نویسی و ساختار داده‌ها توضیح می‌دهد.'

test('builds a transcript-grounded summary prompt', () => {
  const prompt = buildLessonAiPrompt('summary', { courseTitle:'برنامه‌نویسی', lessonTitle:'مبانی', transcript:source, language:'fa' })
  assert.match(prompt, /فقط به اطلاعات موجود/)
  assert.match(prompt, /متن درس/)
  assert.match(prompt, /ساختار داده‌ها/)
})

test('supports quiz and explain tasks', () => {
  assert.match(buildLessonAiPrompt('quiz',{courseTitle:'A',lessonTitle:'B',transcript:source}),/۶ سؤالی/)
  assert.match(buildLessonAiPrompt('explain',{courseTitle:'A',lessonTitle:'B',transcript:source}),/مرحله‌به‌مرحله/)
})

test('rejects unknown task and missing or oversized transcript', () => {
  assert.throws(()=>buildLessonAiPrompt('grade',{courseTitle:'A',lessonTitle:'B',transcript:source}),/Unsupported/)
  assert.throws(()=>buildLessonAiPrompt('summary',{courseTitle:'A',lessonTitle:'B',transcript:'too short'}),/20 to 12000/)
  assert.throws(()=>buildLessonAiPrompt('summary',{courseTitle:'A',lessonTitle:'B',transcript:'x'.repeat(12001)}),/20 to 12000/)
})
