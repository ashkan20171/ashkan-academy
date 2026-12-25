const WORD_RE = /[\p{L}\p{N}]+/gu

export function normalizePronunciationText(value, maxLength = 500) {
  if (typeof value !== 'string') return ''
  return value.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}\s']/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength)
}

export function evaluatePronunciation(target, transcript) {
  const expected = normalizePronunciationText(target)
  const spoken = normalizePronunciationText(transcript)
  const expectedWords = expected.match(WORD_RE) || []
  const spokenWords = spoken.match(WORD_RE) || []
  if (!expectedWords.length || !spokenWords.length) {
    return { score: 0, matchedWords: 0, totalWords: expectedWords.length, missingWords: expectedWords, extraWords: spokenWords }
  }
  const remaining = [...spokenWords]
  const missingWords = []
  let matchedWords = 0
  for (const word of expectedWords) {
    const index = remaining.indexOf(word)
    if (index >= 0) { matchedWords++; remaining.splice(index, 1) }
    else missingWords.push(word)
  }
  return {
    score: Math.round(matchedWords / expectedWords.length * 100),
    matchedWords,
    totalWords: expectedWords.length,
    missingWords: [...new Set(missingWords)],
    extraWords: remaining
  }
}

export function validatePracticeAttempt(input = {}) {
  const target = normalizePronunciationText(input.target)
  const transcript = normalizePronunciationText(input.transcript)
  if (target.length < 3 || target.length > 300) return { valid: false, error: 'جمله تمرین معتبر نیست.' }
  if (transcript.length < 1 || transcript.length > 500) return { valid: false, error: 'متن تشخیص‌داده‌شده معتبر نیست.' }
  return { valid: true, target, transcript, result: evaluatePronunciation(target, transcript) }
}
