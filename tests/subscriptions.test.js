import test from 'node:test'
import assert from 'node:assert/strict'
import { PLAN_CATALOG, validateSubscriptionRequest, periodFor, normalizePlanFeatures, calculateMonthlyRecurringRevenue, invoiceNumber } from '../server/subscriptions.js'

test('subscription catalog contains the four supported SaaS plans', () => {
  assert.deepEqual(PLAN_CATALOG.map(plan => plan.code), ['free','basic','professional','enterprise'])
  assert.equal(PLAN_CATALOG[0].monthlyPrice, 0)
  assert.equal(PLAN_CATALOG[2].features.advancedAnalytics, true)
})

test('subscription request validation accepts monthly and yearly paid plans', () => {
  assert.deepEqual(validateSubscriptionRequest({planCode:'basic',interval:'monthly'}), {valid:true})
  assert.deepEqual(validateSubscriptionRequest({planCode:'professional',interval:'yearly',organizationId:12}), {valid:true})
})

test('subscription request rejects unknown plans, invalid intervals and invalid organization ids', () => {
  assert.equal(validateSubscriptionRequest({planCode:'gold'}).valid, false)
  assert.equal(validateSubscriptionRequest({planCode:'basic',interval:'weekly'}).valid, false)
  assert.equal(validateSubscriptionRequest({planCode:'basic',organizationId:0}).valid, false)
})

test('enterprise plan requires a sales-assisted agreement', () => {
  const result = validateSubscriptionRequest({planCode:'enterprise',interval:'yearly'})
  assert.equal(result.valid, false)
  assert.match(result.error, /فروش/)
})

test('monthly billing period clamps the last day instead of rolling into another month', () => {
  const period = periodFor('monthly', new Date('2026-01-31T12:00:00.000Z'))
  assert.equal(period.endsAt, '2026-02-28T12:00:00.000Z')
})

test('yearly billing period handles leap day by clamping to February 28', () => {
  const period = periodFor('yearly', new Date('2024-02-29T08:30:00.000Z'))
  assert.equal(period.endsAt, '2025-02-28T08:30:00.000Z')
})

test('invalid billing period inputs are rejected', () => {
  assert.throws(() => periodFor('weekly'))
  assert.throws(() => periodFor('monthly','not-a-date'))
})

test('feature JSON must be a plain object', () => {
  assert.deepEqual(normalizePlanFeatures('{"aiAssistant":true}'), {aiAssistant:true})
  assert.throws(() => normalizePlanFeatures('[]'))
  assert.throws(() => normalizePlanFeatures('invalid'))
})

test('MRR normalizes yearly subscriptions and ignores canceled or trial subscriptions', () => {
  const rows = [
    {status:'active',billing_interval:'monthly',price_toman:1000},
    {status:'active',billing_interval:'yearly',price_toman:12000},
    {status:'canceled',billing_interval:'monthly',price_toman:5000},
    {status:'trialing',billing_interval:'monthly',price_toman:9000},
  ]
  assert.equal(calculateMonthlyRecurringRevenue(rows), 2000)
})

test('invoice number requires a 12-character hexadecimal token', () => {
  assert.match(invoiceNumber('abcdef123456'), /^ASH-SUB-\d{4}-ABCDEF123456$/)
  assert.throws(() => invoiceNumber('invalid'))
})
