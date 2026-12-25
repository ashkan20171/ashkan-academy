const DAY_MS = 24 * 60 * 60 * 1000

export const PLAN_CATALOG = Object.freeze([
  { code: 'free', name: 'Free', description: 'برای شروع یادگیری و آشنایی با آکادمی', monthlyPrice: 0, yearlyPrice: 0,
    features: { maxCourses: 3, maxStudents: 100, aiAssistant: false, advancedAnalytics: false, employerSeats: 1, maxJobPosts: 1, apiAccess: false } },
  { code: 'basic', name: 'Basic', description: 'برای مدرس‌ها و تیم‌های آموزشی کوچک', monthlyPrice: 490000, yearlyPrice: 4900000,
    features: { maxCourses: 20, maxStudents: 1000, aiAssistant: true, advancedAnalytics: false, employerSeats: 3, maxJobPosts: 10, apiAccess: false } },
  { code: 'professional', name: 'Professional', description: 'برای آکادمی‌های در حال رشد', monthlyPrice: 1290000, yearlyPrice: 12900000,
    features: { maxCourses: 100, maxStudents: 10000, aiAssistant: true, advancedAnalytics: true, employerSeats: 10, maxJobPosts: 100, apiAccess: true } },
  { code: 'enterprise', name: 'Enterprise', description: 'برای سازمان‌ها و آکادمی‌های بزرگ؛ قیمت توافقی', monthlyPrice: 0, yearlyPrice: 0,
    features: { maxCourses: -1, maxStudents: -1, aiAssistant: true, advancedAnalytics: true, employerSeats: -1, maxJobPosts: -1, apiAccess: true, customBranding: true } },
])

export function validateSubscriptionRequest({ planCode, interval = 'monthly', organizationId = null }) {
  if (typeof planCode !== 'string' || !PLAN_CATALOG.some(plan => plan.code === planCode)) return { valid: false, error: 'پلن انتخاب‌شده معتبر نیست.' }
  if (!['monthly', 'yearly'].includes(interval)) return { valid: false, error: 'دوره اشتراک معتبر نیست.' }
  if (organizationId !== null && (!Number.isSafeInteger(Number(organizationId)) || Number(organizationId) < 1))
    return { valid: false, error: 'شناسه سازمان معتبر نیست.' }
  if (planCode === 'enterprise') return { valid: false, error: 'برای پلن Enterprise باید با واحد فروش تماس بگیرید.' }
  return { valid: true }
}

export function periodFor(interval, start = new Date()) {
  if (!['monthly', 'yearly'].includes(interval)) throw new TypeError('Invalid billing interval')
  const from = new Date(start)
  if (Number.isNaN(from.getTime())) throw new TypeError('Invalid period start')
  const to = new Date(from)
  const day = from.getUTCDate()
  if (interval === 'monthly') {
    to.setUTCDate(1)
    to.setUTCMonth(to.getUTCMonth() + 1)
    const lastDay = new Date(Date.UTC(to.getUTCFullYear(),to.getUTCMonth()+1,0)).getUTCDate()
    to.setUTCDate(Math.min(day,lastDay))
  } else {
    const month = from.getUTCMonth()
    to.setUTCDate(1)
    to.setUTCFullYear(to.getUTCFullYear()+1)
    to.setUTCMonth(month)
    const lastDay = new Date(Date.UTC(to.getUTCFullYear(),month+1,0)).getUTCDate()
    to.setUTCDate(Math.min(day,lastDay))
  }
  return { startsAt: from.toISOString(), endsAt: to.toISOString() }
}

export function normalizePlanFeatures(value) {
  const features = typeof value === 'string' ? JSON.parse(value) : value
  if (!features || typeof features !== 'object' || Array.isArray(features)) throw new TypeError('Invalid plan features')
  return features
}

export function calculateMonthlyRecurringRevenue(subscriptions) {
  return subscriptions.reduce((sum, item) => {
    if (item.status !== 'active' || !Number.isSafeInteger(item.price_toman) || item.price_toman < 0) return sum
    return sum + (item.billing_interval === 'yearly' ? Math.round(item.price_toman / 12) : item.price_toman)
  }, 0)
}

export function invoiceNumber(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{12}$/i.test(token)) throw new TypeError('Invalid invoice token')
  return `ASH-SUB-${new Date().getFullYear()}-${token.toUpperCase()}`
}
