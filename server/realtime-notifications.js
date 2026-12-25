/** Helpers for safe, user-scoped Server-Sent Events notification streams. */
export function normalizeNotificationCursor(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback
}

export function formatNotificationEvent({ id, event = 'notification', data }) {
  const safeEvent = /^[a-z][a-z0-9-]{0,40}$/i.test(event) ? event : 'notification'
  const lines = []
  if (Number.isSafeInteger(Number(id)) && Number(id) > 0) lines.push(`id: ${Number(id)}`)
  lines.push(`event: ${safeEvent}`)
  lines.push(`data: ${JSON.stringify(data ?? {})}`)
  return `${lines.join('\n')}\n\n`
}
