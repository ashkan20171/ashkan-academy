import test from 'node:test'
import assert from 'node:assert/strict'
import { SUPPORTED_LOCALES, normalizeLocale, localeDirection, localizedCalendar, formatLocalizedDate, formatLocalizedNumber } from '../server/localization.js'

test('supports Persian, English and German locale identifiers', () => {
  assert.deepEqual(SUPPORTED_LOCALES, ['fa', 'en', 'de'])
  assert.equal(normalizeLocale('DE'), 'de')
  assert.equal(normalizeLocale('fr'), 'fa')
})

test('uses RTL and Persian calendar only for Persian', () => {
  assert.equal(localeDirection('fa'), 'rtl')
  assert.equal(localeDirection('en'), 'ltr')
  assert.equal(localizedCalendar('fa'), 'persian')
  assert.equal(localizedCalendar('de'), 'gregory')
})

test('formats dates and numbers with locale-aware Intl APIs', () => {
  const date = formatLocalizedDate('2026-12-23T12:00:00Z', 'fa')
  assert.match(date, /۱۴۰۵/)
  assert.match(formatLocalizedNumber(12345, 'fa'), /۱۲/)
  assert.throws(() => formatLocalizedDate('not-a-date', 'en'), TypeError)
})
