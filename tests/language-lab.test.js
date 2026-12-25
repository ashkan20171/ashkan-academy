import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizePronunciationText, evaluatePronunciation, validatePracticeAttempt } from '../server/language-lab.js'

test('normalizes punctuation and casing without losing Unicode letters', () => {
  assert.equal(normalizePronunciationText('  Hello, WORLD!  '), 'hello world')
  assert.equal(normalizePronunciationText('سلام، دنیا!'), 'سلام دنیا')
})

test('evaluates word coverage and identifies missing and extra words', () => {
  assert.deepEqual(evaluatePronunciation('I enjoy learning English', 'I enjoy studying English'), {
    score: 75, matchedWords: 3, totalWords: 4, missingWords: ['learning'], extraWords: ['studying']
  })
})

test('handles empty recognition output safely', () => {
  assert.equal(evaluatePronunciation('Guten Morgen', '').score, 0)
})

test('validates bounded practice attempts', () => {
  assert.equal(validatePracticeAttempt({ target: 'Good morning', transcript: 'Good morning' }).result.score, 100)
  assert.equal(validatePracticeAttempt({ target: 'x', transcript: 'hello' }).valid, false)
  assert.equal(validatePracticeAttempt({ target: 'Good morning', transcript: '' }).valid, false)
})
