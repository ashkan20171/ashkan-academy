import test from 'node:test'
import assert from 'node:assert/strict'
import { speechLocale, normalizeSpeechText, isSpeechTextValid, speechFeatureSupport } from '../server/voice-learning.js'

test('speech locale maps supported academy languages', () => {
  assert.equal(speechLocale('fa'), 'fa-IR')
  assert.equal(speechLocale('en'), 'en-US')
  assert.equal(speechLocale('de'), 'de-DE')
  assert.equal(speechLocale('ar'), 'ar-SA')
  assert.equal(speechLocale('unknown'), 'fa-IR')
})

test('speech text is normalized and bounded', () => {
  assert.equal(normalizeSpeechText('  سلام\u0000 دنیا  '), 'سلام دنیا')
  assert.equal(normalizeSpeechText('x'.repeat(1700)).length, 1600)
})

test('short or non-string speech input is rejected', () => {
  assert.equal(isSpeechTextValid('a'), false)
  assert.equal(isSpeechTextValid('سلام'), true)
  assert.equal(isSpeechTextValid(null), false)
})

test('browser voice support is detected independently', () => {
  assert.deepEqual(speechFeatureSupport({ SpeechRecognition() {}, speechSynthesis: {}, SpeechSynthesisUtterance() {} }), { recognition: true, synthesis: true })
  assert.deepEqual(speechFeatureSupport({}), { recognition: false, synthesis: false })
})
