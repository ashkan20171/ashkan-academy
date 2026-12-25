const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, Number(value) || 0))

export function buildLearningIntelligence({ courses = [], quizAverage = null, dueReviews = 0, lastActivityDays = 0, weakSkills = [] } = {}) {
  const progressValues = courses.map(course => clamp(course.progress))
  const averageProgress = progressValues.length
    ? Math.round(progressValues.reduce((sum, value) => sum + value, 0) / progressValues.length)
    : 0
  const lowProgressCourses = courses.filter(course => clamp(course.progress) < 35).length
  const components = {
    progress: courses.length ? Math.round((100 - averageProgress) * 0.35) : 0,
    assessment: quizAverage === null || quizAverage === undefined ? 0 : Math.round((100 - clamp(quizAverage)) * 0.3),
    reviewBacklog: Math.min(20, Math.max(0, Number(dueReviews) || 0) * 2),
    inactivity: Math.min(20, Math.max(0, Number(lastActivityDays) || 0) * 2),
    skillGaps: Math.min(10, weakSkills.length * 2)
  }
  const riskScore = clamp(Object.values(components).reduce((sum, value) => sum + value, 0))
  const riskLevel = riskScore >= 60 ? 'high' : riskScore >= 30 ? 'medium' : 'low'
  const actions = []
  if (!courses.length) actions.push({ priority: 'high', title: 'شروع مسیر یادگیری', detail: 'در یک دوره ثبت‌نام کن تا تحلیل پیشرفت و پیشنهادهای متناسب فعال شوند.' })
  if (lowProgressCourses) actions.push({ priority: 'high', title: 'بازگشت به دوره‌های نیمه‌تمام', detail: `${lowProgressCourses} دوره با پیشرفت کمتر از ۳۵٪ داری؛ یک درس کوتاه را امروز کامل کن.` })
  if (quizAverage !== null && quizAverage !== undefined && quizAverage < 70) actions.push({ priority: 'high', title: 'تقویت نتیجه آزمون‌ها', detail: 'پیش از آزمون بعدی، پاسخ‌های اشتباه را مرور و یک آزمون تمرینی انجام بده.' })
  if (dueReviews > 0) actions.push({ priority: 'medium', title: 'مرورهای سررسیدشده', detail: `${dueReviews} مرور فاصله‌دار در انتظار انجام داری؛ آن‌ها را در اولویت قرار بده.` })
  if (lastActivityDays >= 4) actions.push({ priority: 'medium', title: 'ایجاد تداوم مطالعه', detail: `${lastActivityDays} روز از آخرین فعالیت ثبت‌شده گذشته؛ با یک جلسه ۲۰ دقیقه‌ای شروع کن.` })
  if (weakSkills.length) actions.push({ priority: 'medium', title: 'رفع شکاف مهارتی', detail: `روی این مهارت‌ها تمرکز کن: ${weakSkills.slice(0, 3).join('، ')}.` })
  if (!actions.length) actions.push({ priority: 'low', title: 'حرکت به سطح پیشرفته', detail: 'روند فعلی مناسب است؛ یک پروژه عملی یا محتوای پیشرفته را به برنامه اضافه کن.' })
  return {
    riskScore, riskLevel, averageProgress, activeCourses: courses.length,
    lowProgressCourses, quizAverage: quizAverage == null ? null : Math.round(clamp(quizAverage)),
    dueReviews: Math.max(0, Number(dueReviews) || 0), lastActivityDays: Math.max(0, Number(lastActivityDays) || 0),
    weakSkills: weakSkills.slice(0, 8), components, actions: actions.slice(0, 6),
    methodology: 'امتیاز ریسک بر اساس پیشرفت دوره‌ها، میانگین آزمون، مرورهای معوق، فاصله از آخرین فعالیت و شکاف مهارتی محاسبه شده است؛ این شاخص تخمینی است و نتیجه قطعی تحصیلی نیست.'
  }
}
