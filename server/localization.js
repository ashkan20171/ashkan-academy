export const SUPPORTED_LOCALES = Object.freeze(['fa', 'en', 'de'])
export const DEFAULT_LOCALE = 'fa'

export function normalizeLocale(value) {
  return SUPPORTED_LOCALES.includes(String(value ?? '').toLowerCase())
    ? String(value).toLowerCase()
    : DEFAULT_LOCALE
}

export function localeDirection(locale) {
  return normalizeLocale(locale) === 'fa' ? 'rtl' : 'ltr'
}

export function formatLocalizedDate(value, locale = DEFAULT_LOCALE, options = {}) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) throw new TypeError('Invalid date value')
  const normalized = normalizeLocale(locale)
  const intlLocale = normalized === 'fa' ? 'fa-IR-u-ca-persian' : normalized === 'de' ? 'de-DE' : 'en-GB'
  return new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', ...options }).format(date)
}

export function formatLocalizedNumber(value, locale = DEFAULT_LOCALE, options = {}) {
  if (!Number.isFinite(Number(value))) throw new TypeError('Invalid numeric value')
  const normalized = normalizeLocale(locale)
  const intlLocale = normalized === 'fa' ? 'fa-IR' : normalized === 'de' ? 'de-DE' : 'en-GB'
  return new Intl.NumberFormat(intlLocale, options).format(Number(value))
}

export function localizedCalendar(locale = DEFAULT_LOCALE) {
  const normalized = normalizeLocale(locale)
  return normalized === 'fa' ? 'persian' : 'gregory'
}
