import test from 'node:test'
import assert from 'node:assert/strict'
import { getKnowledgeAnswer, isValidChatMessages } from '../server/knowledge-base.js'

test('FAQ responds to course questions', () => assert.match(getKnowledgeAnswer('چطور دوره‌ها را پیدا کنم؟'), /همه دوره‌ها/))
test('FAQ is transparent about demo payment state', () => assert.match(getKnowledgeAnswer('پرداخت دوره چطور انجام می‌شود؟'), /هنوز فعال نشده/))
test('chat messages are validated and bounded', () => {
  assert.equal(isValidChatMessages([{ role: 'user', content: 'سلام' }]), true)
  assert.equal(isValidChatMessages([{ role: 'system', content: 'bad' }]), false)
  assert.equal(isValidChatMessages([{ role: 'user', content: 'x'.repeat(2001) }]), false)
  assert.equal(isValidChatMessages([]), false)
})
