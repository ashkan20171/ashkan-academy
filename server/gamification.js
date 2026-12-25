export const LEVELS = Object.freeze([
  { level: 1, xp: 0, title: 'تازه‌وارد' },
  { level: 2, xp: 100, title: 'جوینده دانش' },
  { level: 3, xp: 300, title: 'یادگیرنده پرتلاش' },
  { level: 4, xp: 650, title: 'دانش‌پژوه' },
  { level: 5, xp: 1100, title: 'استاد مسیر' },
  { level: 6, xp: 1800, title: 'قهرمان یادگیری' }
])

export function levelForXp(value) {
  const xp = Number(value)
  if (!Number.isSafeInteger(xp) || xp < 0) throw new RangeError('XP must be a non-negative safe integer')
  let current = LEVELS[0]
  for (const level of LEVELS) if (xp >= level.xp) current = level
  const next = LEVELS.find(level => level.level === current.level + 1) || null
  return { ...current, nextXp: next?.xp ?? null, progress: next ? Math.min(100, Math.round((xp - current.xp) / (next.xp - current.xp) * 100)) : 100 }
}

export function nextStreak(current, lastActivityDate, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || !/^\d{4}-\d{2}-\d{2}$/.test(lastActivityDate || ''))
    throw new TypeError('Activity dates must use YYYY-MM-DD')
  if (lastActivityDate === today) return { current, longest: current, lastActivityDate: today, changed: false }
  const previous = new Date(`${lastActivityDate}T00:00:00.000Z`)
  const now = new Date(`${today}T00:00:00.000Z`)
  const difference = Math.round((now - previous) / 86400000)
  const streak = difference === 1 ? current + 1 : 1
  return { current: streak, longest: Math.max(streak, current), lastActivityDate: today, changed: true }
}

export const LEARNING_CHALLENGES = Object.freeze([
  { key: 'daily_lesson', period: 'daily', title: 'قدم امروز', description: 'امروز یک درس را کامل کن.', target: 1, xp: 10, icon: '☀️' },
  { key: 'weekly_lessons', period: 'weekly', title: 'هفته پربار', description: 'در این هفته سه درس را کامل کن.', target: 3, xp: 50, icon: '🏁' }
])

export function challengeProgress(challenge, completedCount) {
  const completed = Math.max(0, Math.floor(Number(completedCount) || 0))
  return {
    ...challenge,
    completed,
    progress: Math.min(100, Math.round(completed / challenge.target * 100)),
    isComplete: completed >= challenge.target
  }
}

export function leaderboardRank(rows, userId) {
  const sorted = [...rows].sort((a, b) => Number(b.totalXp) - Number(a.totalXp) || Number(a.userId) - Number(b.userId))
  return sorted.findIndex(row => Number(row.userId) === Number(userId)) + 1 || null
}
