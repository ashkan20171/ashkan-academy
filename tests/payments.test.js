import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateDiscount, createOrderNumber, normalizeCouponCode } from '../server/payments.js'

test('percentage coupon calculates integer discount and caps at subtotal', () => {
  assert.equal(calculateDiscount(10001, { discount_type: 'percent', discount_value: 15 }), 1500)
  assert.equal(calculateDiscount(100, { discount_type: 'percent', discount_value: 100 }), 100)
})

test('fixed coupon never discounts more than subtotal', () => {
  assert.equal(calculateDiscount(500, { discount_type: 'fixed', discount_value: 900 }), 500)
})

test('coupon code normalization is safe and predictable', () => {
  assert.equal(normalizeCouponCode('  spring-26 '), 'SPRING-26')
  assert.equal(normalizeCouponCode(null), '')
})

test('order number requires a 12-character hex token', () => {
  assert.equal(createOrderNumber('abcdef123456'), `AA-${new Date().getFullYear()}-ABCDEF123456`)
  assert.throws(() => createOrderNumber('short'))
})

test('invalid coupon definitions are rejected', () => {
  assert.throws(() => calculateDiscount(1000, { discount_type: 'percent', discount_value: 120 }))
  assert.throws(() => calculateDiscount(1000, { discount_type: 'other', discount_value: 1 }))
})
