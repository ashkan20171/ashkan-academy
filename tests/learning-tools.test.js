import test from 'node:test'
import assert from 'node:assert/strict'
import { validateAssignment, validateSubmission, validateTranscript, validateResource } from '../server/learning-tools.js'

test('assignment validation normalizes title and due date', () => {
  const result = validateAssignment({ title: '  پروژه پایانی  ', instructions: 'شرح', dueAt: '2027-01-01T10:00:00Z', maxScore: 50 })
  assert.equal(result.value.title, 'پروژه پایانی')
  assert.equal(result.value.maxScore, 50)
  assert.equal(validateAssignment({ title: 'x' }).error !== undefined, true)
})

test('submission requires content and accepts only HTTPS attachment URLs', () => {
  assert.ok(validateSubmission({ body: '', attachmentUrl: '' }).error)
  assert.ok(validateSubmission({ body: 'پاسخ', attachmentUrl: 'http://example.com/a' }).error)
  assert.equal(validateSubmission({ body: 'پاسخ', attachmentUrl: 'https://example.com/a' }).value.body, 'پاسخ')
})

test('transcript has bounded size and language code', () => {
  assert.equal(validateTranscript({ transcript: 'متن درس', language: 'fa' }).value.language, 'fa')
  assert.ok(validateTranscript({ transcript: 'متن', language: 'فارسی' }).error)
  assert.ok(validateTranscript({ transcript: '' }).error)
})

test('course resources require HTTPS and supported type', () => {
  assert.equal(validateResource({ title: 'جزوه', url: 'https://example.com/file.pdf', type: 'document' }).value.type, 'document')
  assert.ok(validateResource({ title: 'لینک', url: 'javascript:alert(1)' }).error)
  assert.ok(validateResource({ title: 'لینک', url: 'https://example.com', type: 'executable' }).error)
})
