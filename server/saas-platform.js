import { randomBytes } from 'node:crypto'

export function normalizeAcademySlug(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
}

export function normalizeDomain(value) {
  const domain = String(value ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')
  if (!domain || domain.length > 253 || domain.includes('/') || domain.includes(':') || domain === 'localhost') return null
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) return null
  return domain
}

export function createDomainVerificationToken() {
  return `ashkan-verify=${randomBytes(18).toString('hex')}`
}

export function validateAcademyBranding(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { valid: false, error: 'تنظیمات برند معتبر نیست.' }
  const output = {}
  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || input.name.trim().length < 2 || input.name.trim().length > 100) return { valid: false, error: 'نام آکادمی باید بین ۲ تا ۱۰۰ نویسه باشد.' }
    output.name = input.name.trim()
  }
  for (const key of ['primaryColor', 'accentColor']) {
    if (input[key] !== undefined) {
      if (typeof input[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(input[key])) return { valid: false, error: `رنگ ${key} معتبر نیست.` }
      output[key] = input[key].toLowerCase()
    }
  }
  if (input.logoUrl !== undefined) {
    try { const url = new URL(input.logoUrl); if (url.protocol !== 'https:') throw new Error(); output.logoUrl = url.toString() }
    catch { return { valid: false, error: 'نشانی لوگو باید HTTPS معتبر باشد.' } }
  }
  if (input.locale !== undefined) {
    if (!['fa', 'en', 'de'].includes(input.locale)) return { valid: false, error: 'زبان آکادمی معتبر نیست.' }
    output.locale = input.locale
  }
  if (input.timezone !== undefined) {
    try { new Intl.DateTimeFormat('en', { timeZone: input.timezone }); output.timezone = input.timezone }
    catch { return { valid: false, error: 'منطقه زمانی معتبر نیست.' } }
  }
  return { valid: true, value: output }
}

export function calculateConfiguredTax(subtotal, rateBps) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0 || !Number.isSafeInteger(rateBps) || rateBps < 0 || rateBps > 30000)
    throw new TypeError('Invalid tax calculation inputs')
  const tax = Math.round(subtotal * rateBps / 10000)
  return { subtotal, tax, total: subtotal + tax, rateBps }
}

export function validateVatDetails(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { valid: false, error: 'اطلاعات مالیاتی معتبر نیست.' }
  const country = String(input.country || '').trim().toUpperCase()
  const vatNumber = String(input.vatNumber || '').trim().toUpperCase().replace(/[ .-]/g, '')
  const legalName = String(input.legalName || '').trim().slice(0, 180)
  const address = String(input.address || '').trim().slice(0, 500)
  if (country && !/^[A-Z]{2}$/.test(country)) return { valid: false, error: 'کد کشور باید دوحرفی باشد.' }
  if (vatNumber && !/^[A-Z0-9]{4,20}$/.test(vatNumber)) return { valid: false, error: 'شماره VAT از نظر قالب معتبر نیست.' }
  return { valid: true, value: { country, vatNumber, legalName, address, vatStatus: vatNumber ? 'unverified' : 'not_provided' } }
}

export function calculateAffiliateCommission(amount, rateBps = 1000) {
  if (!Number.isSafeInteger(amount) || amount < 0 || !Number.isSafeInteger(rateBps) || rateBps < 0 || rateBps > 5000)
    throw new TypeError('Invalid affiliate commission inputs')
  return Math.floor(amount * rateBps / 10000)
}
