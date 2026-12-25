import test from 'node:test'
import assert from 'node:assert/strict'
import { createPortfolioShareToken, isValidPortfolioShareToken, publicPortfolioPayload } from '../server/public-portfolio.js'

test('creates high-entropy URL-safe portfolio share tokens', () => {
  const token = createPortfolioShareToken()
  assert.equal(token.length, 32)
  assert.match(token, /^[A-Za-z0-9_-]+$/)
  assert.equal(isValidPortfolioShareToken(token), true)
  assert.notEqual(token, createPortfolioShareToken())
})

test('rejects malformed or wrong-length share tokens', () => {
  for (const token of ['', 'short', 'x'.repeat(31), 'x'.repeat(33), 'a'.repeat(31) + '!']) assert.equal(isValidPortfolioShareToken(token), false)
})

test('public projection excludes private account fields', () => {
  const result = publicPortfolioPayload({name:'Student',email:'private@example.test',password_hash:'secret',headline:'Developer',summary:'Profile',skills_json:'["JavaScript"]',languages_json:'[]',experience_json:'[]',education_json:'[]',updated_at:'2026-12-24'}, [{title:'Project',description:'Demo',url:'https://example.test',technologies_json:'["React"]'}], [{serial:'AA-123',issued_at:'2026-12-24',course_title:'React'}])
  assert.equal(result.profile.name,'Student')
  assert.equal('email' in result.profile,false)
  assert.equal('password_hash' in result.profile,false)
  assert.equal(result.projects.length,1)
  assert.equal(result.certificates.length,1)
})
