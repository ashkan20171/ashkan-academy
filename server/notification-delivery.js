/** Validation and presentation helpers for opt-in email notification delivery. */
export function validateDeliveryPreferences(input = {}) {
  const emailEnabled = input.emailEnabled === true || input.emailEnabled === false ? input.emailEnabled : null
  if (emailEnabled === null) return { valid: false, error: 'وضعیت دریافت ایمیل معتبر نیست.' }
  return { valid: true, emailEnabled }
}

export function buildNotificationEmail({ academyName = 'Ashkan Academy', title, message, link = '' }) {
  const clean = value => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  const safeTitle = clean(title).slice(0, 160)
  const safeMessage = clean(message).slice(0, 1000)
  const safeLink = /^https:\/\//i.test(String(link)) ? String(link).slice(0, 1000) : ''
  const text = `${clean(academyName)}\n${safeTitle}\n\n${safeMessage}${safeLink ? `\n\nمشاهده: ${safeLink}` : ''}\n\nبرای تغییر تنظیمات ایمیل، به حساب کاربری خود مراجعه کنید.`
  return { subject: safeTitle || 'اعلان جدید', text }
}

export function summarizeOutbox(rows = []) {
  return rows.reduce((summary, row) => {
    const status = ['pending', 'sending', 'sent', 'failed'].includes(row.status) ? row.status : 'failed'
    summary[status] += 1
    return summary
  }, { pending: 0, sending: 0, sent: 0, failed: 0 })
}
