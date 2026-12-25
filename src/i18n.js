export const APP_LOCALES = Object.freeze(['fa', 'en', 'de'])
const STORAGE_KEY = 'ashkan-academy-locale'

export function getLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return APP_LOCALES.includes(saved) ? saved : 'fa'
  } catch { return 'fa' }
}

export function setLocale(locale) {
  if (!APP_LOCALES.includes(locale)) throw new RangeError('Unsupported locale')
  try { localStorage.setItem(STORAGE_KEY, locale) } catch { /* private browsing may disable storage */ }
  document.documentElement.lang = locale
  document.documentElement.dir = locale === 'fa' ? 'rtl' : 'ltr'
  document.documentElement.dataset.locale = locale
  return locale
}

export function cycleLocale(current) {
  const index = APP_LOCALES.indexOf(current)
  return APP_LOCALES[(index + 1 + APP_LOCALES.length) % APP_LOCALES.length]
}

export function formatDate(value, locale = getLocale(), options = {}) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) throw new TypeError('Invalid date value')
  const intlLocale = locale === 'fa' ? 'fa-IR-u-ca-persian' : locale === 'de' ? 'de-DE' : 'en-GB'
  return new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', ...options }).format(date)
}

export function formatNumber(value, locale = getLocale(), options = {}) {
  if (!Number.isFinite(Number(value))) throw new TypeError('Invalid numeric value')
  const intlLocale = locale === 'fa' ? 'fa-IR' : locale === 'de' ? 'de-DE' : 'en-GB'
  return new Intl.NumberFormat(intlLocale, options).format(Number(value))
}
