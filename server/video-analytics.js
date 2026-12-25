export function validateWatchEvent(input) {
  const eventId = typeof input?.eventId === 'string' ? input.eventId.trim() : ''
  const watchedSeconds = Number(input?.watchedSeconds)
  const positionSeconds = Number(input?.positionSeconds)
  if (!/^[a-f0-9-]{16,64}$/i.test(eventId)) return { error: 'شناسه رویداد معتبر نیست.' }
  if (!Number.isInteger(watchedSeconds) || watchedSeconds < 0 || watchedSeconds > 30) return { error: 'مدت تماشای رویداد معتبر نیست.' }
  if (!Number.isInteger(positionSeconds) || positionSeconds < 0 || positionSeconds > 86400) return { error: 'موقعیت پخش معتبر نیست.' }
  return { value: { eventId, watchedSeconds, positionSeconds } }
}

export function summarizeVideoAnalytics(rows) {
  const lessons = rows.map(row => ({
    lessonId: row.lesson_id,
    lessonTitle: row.lesson_title,
    views: Number(row.views || 0),
    uniqueLearners: Number(row.unique_learners || 0),
    watchedSeconds: Number(row.watched_seconds || 0),
    averageWatchSeconds: Number(row.views ? Math.round((row.watched_seconds || 0) / row.views) : 0),
  }))
  return {
    totalViews: lessons.reduce((sum, item) => sum + item.views, 0),
    uniqueLearners: new Set(rows.flatMap(row => row.learner_ids || [])).size,
    totalWatchedSeconds: lessons.reduce((sum, item) => sum + item.watchedSeconds, 0),
    lessons,
  }
}

export function formatStorageUsage(bytes) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value < 0) throw new TypeError('Invalid storage byte count.')
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let amount = value, index = 0
  while (amount >= 1024 && index < units.length - 1) { amount /= 1024; index++ }
  return { bytes: value, value: Number(amount.toFixed(2)), unit: units[index] }
}
