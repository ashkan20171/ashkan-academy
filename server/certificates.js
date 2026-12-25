import { randomBytes } from 'node:crypto'

export function createCertificateSerial(year = new Date().getFullYear()) {
  return `AA-${year}-${randomBytes(6).toString('hex').toUpperCase()}`
}

export function isValidCertificateSerial(value) {
  return typeof value === 'string' && /^AA-\d{4}-[A-F0-9]{12}$/.test(value)
}
