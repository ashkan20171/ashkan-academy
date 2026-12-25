import { createHmac, timingSafeEqual } from 'node:crypto'

const trimSlash = value => String(value || '').replace(/\/+$/, '')

export function paymentGatewayConfig(env = process.env) {
  const provider = String(env.PAYMENT_PROVIDER || 'none').trim().toLowerCase()
  if (provider === 'none' || !provider) return { provider: 'none', enabled: false }
  if (!['stripe', 'mollie'].includes(provider)) return { provider, enabled: false, error: 'Unsupported payment provider' }
  const currency = String(env.PAYMENT_CURRENCY || '').trim().toUpperCase()
  const unitsPerToman = Number(env.PAYMENT_UNITS_PER_TOMAN)
  const baseUrl = trimSlash(env.PUBLIC_BASE_URL)
  const secretConfigured = provider === 'stripe' ? Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET)
    : Boolean(env.MOLLIE_API_KEY)
  const currencyAllowed = /^[A-Z]{3}$/.test(currency) && (provider !== 'mollie' || currency === 'EUR')
  const enabled = secretConfigured && currencyAllowed && Number.isFinite(unitsPerToman) && unitsPerToman > 0
    && /^https:\/\//i.test(baseUrl)
  return {
    provider, enabled, currency,
    error: enabled ? null : 'Configure provider credentials, HTTPS PUBLIC_BASE_URL, supported currency and PAYMENT_UNITS_PER_TOMAN',
  }
}

export function convertProviderAmount(totalToman, unitsPerToman, provider) {
  if (!Number.isSafeInteger(totalToman) || totalToman <= 0 || !Number.isFinite(unitsPerToman) || unitsPerToman <= 0)
    throw new TypeError('Invalid payment amount or conversion factor')
  const amount = Math.round(totalToman * unitsPerToman)
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new RangeError('Converted amount is below provider minimum')
  if (provider === 'mollie') return { minor: amount, decimal: (amount / 100).toFixed(2) }
  return { minor: amount, decimal: null }
}

export function verifyStripeSignature(rawBody, signatureHeader, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!Buffer.isBuffer(rawBody) || typeof signatureHeader !== 'string' || !secret) return false
  const parts = signatureHeader.split(',').map(part => part.trim().split('='))
  const timestamp = Number(parts.find(([key]) => key === 't')?.[1])
  const signatures = parts.filter(([key]) => key === 'v1').map(([, value]) => value)
  if (!Number.isInteger(timestamp) || Math.abs(nowSeconds - timestamp) > 300 || signatures.length === 0) return false
  const signedPayload = Buffer.concat([Buffer.from(`${timestamp}.`), rawBody])
  const expected = createHmac('sha256', secret).update(signedPayload).digest('hex')
  const expectedBuffer = Buffer.from(expected, 'hex')
  return signatures.some(value => {
    if (!/^[a-f0-9]{64}$/i.test(value)) return false
    const candidate = Buffer.from(value, 'hex')
    return candidate.length === expectedBuffer.length && timingSafeEqual(candidate, expectedBuffer)
  })
}

async function providerFetch(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = data?.error?.message || data?.detail || data?.title || `Payment provider returned ${response.status}`
    throw new Error(String(message).slice(0, 300))
  }
  return data
}

export async function createProviderCheckout({ provider, order, user, env = process.env, metadata = {}, successUrl: customSuccessUrl = null, cancelUrl: customCancelUrl = null }) {
  const config = paymentGatewayConfig(env)
  if (!config.enabled || config.provider !== provider) throw new Error(config.error || 'Payment provider is not configured')
  const converted = convertProviderAmount(order.total, Number(env.PAYMENT_UNITS_PER_TOMAN), provider)
  const baseUrl = trimSlash(env.PUBLIC_BASE_URL)
  const successUrl = customSuccessUrl || `${baseUrl}/?payment=success&order=${encodeURIComponent(order.order_number)}`
  const cancelUrl = customCancelUrl || `${baseUrl}/?payment=cancelled&order=${encodeURIComponent(order.order_number)}`
  const safeMetadata = Object.fromEntries(Object.entries(metadata).filter(([key, value]) => /^[a-zA-Z0-9_]{1,40}$/.test(key) && value !== undefined && value !== null).map(([key, value]) => [key, String(value).slice(0, 500)]))
  if (provider === 'stripe') {
    const params = new URLSearchParams({
      mode: 'payment',
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: user.email,
      client_reference_id: order.order_number,
      'line_items[0][price_data][currency]': config.currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': String(converted.minor),
      'line_items[0][price_data][product_data][name]': order.course_title.slice(0, 120),
      'line_items[0][quantity]': '1',
      'metadata[order_id]': String(order.id),
      'metadata[order_number]': order.order_number,
      'payment_intent_data[metadata][order_id]': String(order.id),
      'payment_intent_data[metadata][order_number]': order.order_number,
    })
    for (const [key, value] of Object.entries(safeMetadata)) {
      params.set(`metadata[${key}]`, value)
      params.set(`payment_intent_data[metadata][${key}]`, value)
    }
    const session = await providerFetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
    })
    if (!session.id || !session.url) throw new Error('Stripe did not return a checkout URL')
    return { checkoutId: session.id, checkoutUrl: session.url, amount: converted.minor, currency: config.currency }
  }

  const payment = await providerFetch('https://api.mollie.com/v2/payments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.MOLLIE_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: { currency: config.currency, value: converted.decimal },
      description: `${order.order_number} - ${order.course_title}`.slice(0, 255),
      redirectUrl: successUrl,
      cancelUrl,
      webhookUrl: `${baseUrl}/api/webhooks/mollie`,
      metadata: { order_id: String(order.id), order_number: order.order_number, ...safeMetadata },
    }),
  })
  const checkoutUrl = payment?._links?.checkout?.href
  if (!payment.id || !checkoutUrl) throw new Error('Mollie did not return a checkout URL')
  return { checkoutId: payment.id, checkoutUrl, amount: converted.minor, currency: config.currency }
}

export async function fetchMolliePayment(paymentId, apiKey) {
  if (!/^tr_[A-Za-z0-9]+$/.test(String(paymentId || ''))) throw new TypeError('Invalid Mollie payment ID')
  return providerFetch(`https://api.mollie.com/v2/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  })
}

// Stripe Billing Checkout for genuine recurring subscriptions. Mollie recurring
// mandates require a separate customer/mandate lifecycle and are intentionally not emulated.
export async function createStripeRecurringCheckout({ order, user, interval = 'monthly', env = process.env, metadata = {}, successUrl, cancelUrl }) {
  const config = paymentGatewayConfig(env)
  if (!config.enabled || config.provider !== 'stripe') throw new Error('Stripe recurring billing is not configured')
  if (!['monthly', 'yearly'].includes(interval)) throw new TypeError('Invalid recurring interval')
  const converted = convertProviderAmount(order.total, Number(env.PAYMENT_UNITS_PER_TOMAN), 'stripe')
  const safeMetadata = Object.fromEntries(Object.entries(metadata)
    .filter(([key, value]) => /^[a-zA-Z0-9_]{1,40}$/.test(key) && value !== undefined && value !== null)
    .map(([key, value]) => [key, String(value).slice(0, 500)]))
  const params = new URLSearchParams({
    mode: 'subscription',
    success_url: successUrl,
    cancel_url: cancelUrl,
    customer_email: user.email,
    client_reference_id: order.order_number,
    'line_items[0][price_data][currency]': config.currency.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(converted.minor),
    'line_items[0][price_data][product_data][name]': String(order.course_title).slice(0, 120),
    'line_items[0][price_data][recurring][interval]': interval === 'yearly' ? 'year' : 'month',
    'line_items[0][quantity]': '1',
  })
  for (const [key, value] of Object.entries(safeMetadata)) {
    params.set(`metadata[${key}]`, value)
    params.set(`subscription_data[metadata][${key}]`, value)
  }
  const session = await providerFetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  })
  if (!session.id || !session.url) throw new Error('Stripe did not return a recurring checkout URL')
  return { checkoutId: session.id, checkoutUrl: session.url, amount: converted.minor, currency: config.currency }
}

export async function updateStripeSubscription(subscriptionId, { cancelAtPeriodEnd = true, env = process.env } = {}) {
  if (!/^sub_[A-Za-z0-9]+$/.test(String(subscriptionId || '')) || !env.STRIPE_SECRET_KEY) throw new TypeError('Invalid Stripe subscription')
  if (!cancelAtPeriodEnd) return providerFetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
  })
  const body = new URLSearchParams({ cancel_at_period_end: 'true' })
  return providerFetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: 'POST', headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body,
  })
}
