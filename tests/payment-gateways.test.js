import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { convertProviderAmount, paymentGatewayConfig, verifyStripeSignature } from '../server/payment-gateways.js'

test('gateway remains disabled until provider credentials and HTTPS configuration exist', () => {
  assert.equal(paymentGatewayConfig({ PAYMENT_PROVIDER: 'none' }).enabled, false)
  const config = paymentGatewayConfig({
    PAYMENT_PROVIDER: 'stripe', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x',
    PAYMENT_CURRENCY: 'EUR', PAYMENT_UNITS_PER_TOMAN: '0.00001', PUBLIC_BASE_URL: 'https://academy.example',
  })
  assert.equal(config.enabled, true)
  assert.equal(paymentGatewayConfig({
    PAYMENT_PROVIDER: 'mollie', MOLLIE_API_KEY: 'test_x', PAYMENT_CURRENCY: 'USD',
    PAYMENT_UNITS_PER_TOMAN: '0.00001', PUBLIC_BASE_URL: 'https://academy.example',
  }).enabled, false)
})

test('provider amount conversion rounds to provider minor units', () => {
  assert.deepEqual(convertProviderAmount(100000, 0.00001, 'stripe'), { minor: 1, decimal: null })
  assert.deepEqual(convertProviderAmount(123456, 0.001, 'mollie'), { minor: 123, decimal: '1.23' })
  assert.throws(() => convertProviderAmount(0, 0.1, 'stripe'))
})

test('Stripe webhook signature accepts valid recent signature', () => {
  const now = 1700000000
  const body = Buffer.from('{"id":"evt_test","type":"checkout.session.completed"}')
  const secret = 'whsec_test_secret'
  const signature = createHmac('sha256', secret).update(Buffer.concat([Buffer.from(`${now}.`), body])).digest('hex')
  assert.equal(verifyStripeSignature(body, `t=${now},v1=${signature}`, secret, now), true)
  assert.equal(verifyStripeSignature(body, `t=${now},v1=${signature}`, 'wrong-secret', now), false)
  assert.equal(verifyStripeSignature(body, `t=${now-600},v1=${signature}`, secret, now), false)
})

test('Stripe subscription checkout forwards invoice metadata and dedicated return URLs', async () => {
  const { createProviderCheckout } = await import('../server/payment-gateways.js')
  const originalFetch = globalThis.fetch
  let submitted
  globalThis.fetch = async (_url, options) => {
    submitted = new URLSearchParams(options.body)
    return new Response(JSON.stringify({ id: 'cs_test_subscription', url: 'https://checkout.stripe.com/test' }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const result = await createProviderCheckout({
      provider: 'stripe',
      order: { id: 21, order_number: 'ASH-SUB-2026-ABCDEF123456', course_title: 'Basic monthly', total: 490000 },
      user: { email: 'student@example.com' },
      metadata: { subscription_invoice_id: 21, subscription_id: 9 },
      successUrl: 'https://academy.example/?subscription=success',
      cancelUrl: 'https://academy.example/?subscription=cancelled',
      env: { PAYMENT_PROVIDER:'stripe', STRIPE_SECRET_KEY:'sk_test_x', STRIPE_WEBHOOK_SECRET:'whsec_x', PAYMENT_CURRENCY:'EUR', PAYMENT_UNITS_PER_TOMAN:'0.01', PUBLIC_BASE_URL:'https://academy.example' },
    })
    assert.equal(result.checkoutId, 'cs_test_subscription')
    assert.equal(submitted.get('metadata[subscription_invoice_id]'), '21')
    assert.equal(submitted.get('metadata[subscription_id]'), '9')
    assert.equal(submitted.get('success_url'), 'https://academy.example/?subscription=success')
    assert.equal(submitted.get('line_items[0][price_data][unit_amount]'), '4900')
  } finally { globalThis.fetch = originalFetch }
})

test('Mollie subscription checkout forwards invoice metadata to provider', async () => {
  const { createProviderCheckout } = await import('../server/payment-gateways.js')
  const originalFetch = globalThis.fetch
  let submitted
  globalThis.fetch = async (_url, options) => {
    submitted = JSON.parse(options.body)
    return new Response(JSON.stringify({ id: 'tr_subscription123', _links: { checkout: { href: 'https://www.mollie.com/checkout/test' } } }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const result = await createProviderCheckout({
      provider: 'mollie',
      order: { id: 22, order_number: 'ASH-SUB-2026-123456ABCDEF', course_title: 'Professional yearly', total: 12900000 },
      user: { email: 'owner@example.com' },
      metadata: { subscription_invoice_id: 22, subscription_id: 10 },
      env: { PAYMENT_PROVIDER:'mollie', MOLLIE_API_KEY:'test_key', PAYMENT_CURRENCY:'EUR', PAYMENT_UNITS_PER_TOMAN:'0.01', PUBLIC_BASE_URL:'https://academy.example' },
    })
    assert.equal(result.checkoutId, 'tr_subscription123')
    assert.equal(submitted.metadata.subscription_invoice_id, '22')
    assert.equal(submitted.metadata.subscription_id, '10')
    assert.equal(submitted.amount.value, '1290.00')
  } finally { globalThis.fetch = originalFetch }
})

test('Stripe recurring checkout creates a subscription-mode checkout with monthly/yearly recurrence metadata', async () => {
  const { createStripeRecurringCheckout } = await import('../server/payment-gateways.js')
  const originalFetch = globalThis.fetch
  let submitted
  globalThis.fetch = async (_url, options) => {
    submitted = new URLSearchParams(options.body)
    return new Response(JSON.stringify({ id: 'cs_recurring_test', url: 'https://checkout.stripe.com/recurring' }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const result = await createStripeRecurringCheckout({
      order: { id: 33, order_number: 'ASH-SUB-2026-ABCDEF654321', course_title: 'Professional', total: 1290000 },
      user: { email: 'owner@example.com' }, interval: 'yearly',
      metadata: { subscription_invoice_id: 33, subscription_id: 12 },
      successUrl: 'https://academy.example/?subscription=success', cancelUrl: 'https://academy.example/?subscription=cancelled',
      env: { PAYMENT_PROVIDER:'stripe', STRIPE_SECRET_KEY:'sk_test_x', STRIPE_WEBHOOK_SECRET:'whsec_x', PAYMENT_CURRENCY:'EUR', PAYMENT_UNITS_PER_TOMAN:'0.01', PUBLIC_BASE_URL:'https://academy.example' },
    })
    assert.equal(result.checkoutId, 'cs_recurring_test')
    assert.equal(submitted.get('mode'), 'subscription')
    assert.equal(submitted.get('line_items[0][price_data][recurring][interval]'), 'year')
    assert.equal(submitted.get('subscription_data[metadata][subscription_invoice_id]'), '33')
  } finally { globalThis.fetch = originalFetch }
})

test('Stripe recurring checkout rejects Mollie and unsupported intervals without network calls', async () => {
  const { createStripeRecurringCheckout } = await import('../server/payment-gateways.js')
  await assert.rejects(() => createStripeRecurringCheckout({
    order:{total:1000,order_number:'x',course_title:'x'}, user:{email:'a@example.com'}, interval:'weekly',
    env:{PAYMENT_PROVIDER:'stripe',STRIPE_SECRET_KEY:'sk_test',STRIPE_WEBHOOK_SECRET:'whsec',PAYMENT_CURRENCY:'EUR',PAYMENT_UNITS_PER_TOMAN:'0.01',PUBLIC_BASE_URL:'https://academy.example'},
  }), /Invalid recurring interval/)
  await assert.rejects(() => createStripeRecurringCheckout({
    order:{total:1000,order_number:'x',course_title:'x'}, user:{email:'a@example.com'}, interval:'monthly',
    env:{PAYMENT_PROVIDER:'mollie',MOLLIE_API_KEY:'test',PAYMENT_CURRENCY:'EUR',PAYMENT_UNITS_PER_TOMAN:'0.01',PUBLIC_BASE_URL:'https://academy.example'},
  }), /Stripe recurring billing is not configured/)
})

test('Stripe cancellation uses DELETE for immediate cancellation and POST for period-end cancellation', async () => {
  const { updateStripeSubscription } = await import('../server/payment-gateways.js')
  const originalFetch = globalThis.fetch
  const methods=[]
  globalThis.fetch = async (_url, options) => { methods.push({method:options.method,body:options.body}); return new Response('{}',{status:200,headers:{'content-type':'application/json'}}) }
  try {
    await updateStripeSubscription('sub_test123',{cancelAtPeriodEnd:true,env:{STRIPE_SECRET_KEY:'sk_test'}})
    await updateStripeSubscription('sub_test123',{cancelAtPeriodEnd:false,env:{STRIPE_SECRET_KEY:'sk_test'}})
    assert.equal(methods[0].method,'POST')
    assert.equal(new URLSearchParams(methods[0].body).get('cancel_at_period_end'),'true')
    assert.equal(methods[1].method,'DELETE')
  } finally { globalThis.fetch = originalFetch }
})
