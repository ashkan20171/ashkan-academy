const SPEECH_LOCALES = Object.freeze({ fa: 'fa-IR', en: 'en-US', de: 'de-DE', ar: 'ar-SA' })

export function speechLocale(language = 'fa') {
  return SPEECH_LOCALES[String(language).toLowerCase()] || SPEECH_LOCALES.fa
}

export function normalizeSpeechText(value, maxLength = 1600) {
  if (typeof value !== 'string') return ''
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLength)
}

export function isSpeechTextValid(value) {
  const text = normalizeSpeechText(value)
  return text.length >= 2 && text.length <= 1600
}

export function speechFeatureSupport(environment = {}) {
  return {
    recognition: Boolean(environment.SpeechRecognition || environment.webkitSpeechRecognition),
    synthesis: Boolean(environment.speechSynthesis && environment.SpeechSynthesisUtterance)
  }
}
