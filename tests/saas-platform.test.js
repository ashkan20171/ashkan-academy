import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeAcademySlug, normalizeDomain, createDomainVerificationToken,
  validateAcademyBranding, calculateConfiguredTax, validateVatDetails,
  calculateAffiliateCommission,
} from '../server/saas-platform.js'

test('academy slugs are normalized and bounded', () => {
  assert.equal(normalizeAcademySlug('  My Academy  '), 'my-academy')
  assert.equal(normalizeAcademySlug('سلام دنیا'), '')
  assert.equal(normalizeAcademySlug('a'.repeat(90)).length, 60)
})

test('custom domains reject URLs, ports, localhost and malformed hosts', () => {
  assert.equal(normalizeDomain('https://academy.example.com/'), 'academy.example.com')
  assert.equal(normalizeDomain('localhost'), null)
  assert.equal(normalizeDomain('example.com:443'), null)
  assert.equal(normalizeDomain('bad..example.com'), null)
})

test('DNS verification tokens are unpredictable and use a TXT-safe format', () => {
  const a = createDomainVerificationToken(), b = createDomainVerificationToken()
  assert.match(a, /^ashkan-verify=[a-f0-9]{36}$/)
  assert.notEqual(a, b)
})

test('academy branding accepts only safe allow-listed values', () => {
  assert.deepEqual(validateAcademyBranding({name:'My Academy',primaryColor:'#123abc',locale:'de'}), {
    valid:true,value:{name:'My Academy',primaryColor:'#123abc',locale:'de'},
  })
  assert.equal(validateAcademyBranding({logoUrl:'javascript:alert(1)'}).valid, false)
  assert.equal(validateAcademyBranding({primaryColor:'red'}).valid, false)
  assert.equal(validateAcademyBranding({locale:'fr'}).valid, false)
})

test('configured tax is calculated in integer minor units with explicit rate', () => {
  assert.deepEqual(calculateConfiguredTax(100000,1900), {subtotal:100000,tax:19000,total:119000,rateBps:1900})
  assert.throws(() => calculateConfiguredTax(-1,1900))
  assert.throws(() => calculateConfiguredTax(1000,50000))
})

test('VAT details are syntax-checked but deliberately marked unverified', () => {
  const result=validateVatDetails({country:'DE',vatNumber:'DE 1234-5678',legalName:'Example GmbH'})
  assert.equal(result.valid,true)
  assert.equal(result.value.vatNumber,'DE12345678')
  assert.equal(result.value.vatStatus,'unverified')
  assert.equal(validateVatDetails({country:'GER'}).valid,false)
})

test('affiliate commission is bounded and rounded down', () => {
  assert.equal(calculateAffiliateCommission(10001,1000),1000)
  assert.equal(calculateAffiliateCommission(5000,0),0)
  assert.throws(() => calculateAffiliateCommission(-1,1000))
  assert.throws(() => calculateAffiliateCommission(1000,6000))
})
