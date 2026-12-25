export function validateDirectMessage(input) {
  const body = typeof input?.body === 'string' ? input.body.trim() : ''
  if (body.length < 1 || body.length > 4000) return { valid: false, error: 'پیام باید بین ۱ تا ۴۰۰۰ نویسه باشد.' }
  return { valid: true, body }
}

export function normalizeParticipantPair(first, second) {
  const a = Number(first), b = Number(second)
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < 1 || a === b) return null
  return a < b ? [a, b] : [b, a]
}
