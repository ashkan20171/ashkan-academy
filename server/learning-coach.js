const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0))

export function validateCoachCompletion(payload) {
  return Boolean(payload && typeof payload === 'object' && !Array.isArray(payload) && typeof payload.taskKey === 'string' && /^[a-z0-9-]{1,80}$/i.test(payload.taskKey))
}

export function buildLearningCoachPlan({ courses = [], dueReviews = 0, quizAverage = null, weakSkills = [], completedTaskKeys = [] } = {}) {
  const tasks = []
  const add = (key, title, detail, minutes, priority = 'normal') => tasks.push({ key, title, detail, minutes, priority })
  if (dueReviews > 0) add('reviews', 'مرور هوشمند مطالب', `تعداد ${dueReviews} مرور سررسیدشده را انجام بده.`, Math.min(30, Math.max(10, dueReviews * 5)), 'high')
  const weakest = [...courses].sort((a, b) => clamp(a.progress, 0, 100) - clamp(b.progress, 0, 100))[0]
  if (weakest && clamp(weakest.progress, 0, 100) < 80) add(`course-${weakest.id}`, `ادامه دوره ${weakest.title}`, 'یک درس بعدی را کامل کن و نکته‌های کلیدی را یادداشت کن.', 25, clamp(weakest.progress, 0, 100) < 35 ? 'high' : 'normal')
  if (quizAverage != null && Number(quizAverage) < 70) add('quiz-practice', 'تمرین و تثبیت آموخته‌ها', 'یک آزمون تمرینی انجام بده و پاسخ‌های نادرست را تحلیل کن.', 20, 'high')
  if (weakSkills.length) add('skill-practice', 'تمرین مهارت‌های نیازمند تقویت', `روی ${weakSkills.slice(0, 2).join(' و ')} تمرین عملی انجام بده.`, 25)
  if (!tasks.length) add('advanced-learning', 'یادگیری عمیق‌تر', 'یک پروژه کوچک یا درس تکمیلی مرتبط با مسیرت را انتخاب کن.', 30)
  const schedule = tasks.slice(0, 7).map((task, index) => ({ ...task, day: index + 1, completed: completedTaskKeys.includes(task.key) }))
  const weeklyMinutes = schedule.reduce((sum, task) => sum + task.minutes, 0)
  return {
    title: 'برنامه هفتگی یادگیری تو', weeklyMinutes,
    summary: `برای این هفته ${schedule.length} فعالیت در نظر گرفته شده است. برنامه با توجه به پیشرفت دوره‌ها، مرورهای معوق و نتیجه آزمون‌ها تنظیم شده است.`,
    coachNote: 'پیشنهاد مربی: فعالیت‌ها را در بازه‌های کوتاه انجام بده و در صورت شلوغی، اولویت را به موارد مهم‌تر بده.',
    tasks: schedule,
    note: 'این برنامه پیشنهادی و قابل تنظیم است؛ زمان‌بندی آن تضمین‌کننده نتیجه آموزشی نیست.'
  }
}
