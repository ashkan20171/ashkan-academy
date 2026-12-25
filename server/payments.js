export function normalizeCouponCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : ''
}

export function calculateDiscount(subtotal, coupon) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0) throw new TypeError('Invalid subtotal')
  if (!coupon) return 0
  if (coupon.discount_type === 'percent') {
    if (!Number.isInteger(coupon.discount_value) || coupon.discount_value < 1 || coupon.discount_value > 100) {
      throw new TypeError('Invalid percentage coupon')
    }
    return Math.min(subtotal, Math.floor(subtotal * coupon.discount_value / 100))
  }
  if (coupon.discount_type === 'fixed') {
    if (!Number.isSafeInteger(coupon.discount_value) || coupon.discount_value < 1) throw new TypeError('Invalid fixed coupon')
    return Math.min(subtotal, coupon.discount_value)
  }
  throw new TypeError('Invalid coupon type')
}

export function createOrderNumber(randomHex = '') {
  const token = String(randomHex).replace(/[^a-f0-9]/gi, '').toUpperCase().slice(0, 12)
  if (token.length !== 12) throw new TypeError('A 12-character random token is required')
  return `AA-${new Date().getFullYear()}-${token}`
}
