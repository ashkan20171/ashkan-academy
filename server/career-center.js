const text = (value, max, min = 0) => typeof value === 'string' && value.trim().length >= min && value.trim().length <= max
const cleanList = (value, limit, maxLength) => Array.isArray(value) && value.length <= limit && value.every(item => typeof item === 'string' && item.trim().length > 0 && item.trim().length <= maxLength)

export function validateCareerProfile(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'اطلاعات رزومه معتبر نیست.' }
  const { headline = '', summary = '', skills = [], experience = [], education = [], languages = [] } = input
  if (!text(headline, 140) || !text(summary, 3000) || !cleanList(skills, 40, 60) || !cleanList(languages, 20, 80)) return { error: 'عنوان، خلاصه، مهارت‌ها یا زبان‌ها معتبر نیستند.' }
  const validEntries = (items, max, fields) => Array.isArray(items) && items.length <= max && items.every(item => item && typeof item === 'object' && fields.every(([key, limit, min = 0]) => text(item[key] ?? '', limit, min)))
  if (!validEntries(experience, 15, [['title',120,2],['company',120],['period',80],['description',1200]])
    || !validEntries(education, 12, [['degree',120,2],['institution',140],['period',80],['description',800]])) return { error: 'سوابق شغلی یا تحصیلی معتبر نیستند.' }
  return { value: { headline: headline.trim(), summary: summary.trim(), skills: skills.map(x=>x.trim()), languages: languages.map(x=>x.trim()), experience: experience.map(x=>({title:x.title.trim(),company:(x.company??'').trim(),period:(x.period??'').trim(),description:(x.description??'').trim()})), education: education.map(x=>({degree:x.degree.trim(),institution:(x.institution??'').trim(),period:(x.period??'').trim(),description:(x.description??'').trim()})) } }
}

export function validatePortfolioItem(input = {}) {
  const { title, description = '', url = '', technologies = [] } = input ?? {}
  if (!text(title, 140, 3) || !text(description, 1200) || !text(url, 500) || !cleanList(technologies, 20, 50)) return { error: 'عنوان، توضیحات یا فناوری‌های پروژه معتبر نیستند.' }
  let normalizedUrl = ''
  if (url.trim()) {
    try { const parsed = new URL(url); if (parsed.protocol !== 'https:') return { error: 'لینک پروژه باید HTTPS باشد.' }; normalizedUrl = parsed.toString() }
    catch { return { error: 'آدرس پروژه معتبر نیست.' } }
  }
  return { value: { title: title.trim(), description: description.trim(), url: normalizedUrl, technologies: technologies.map(x=>x.trim()) } }
}

export function validateInterviewStart(input = {}) {
  const { targetRole, language = 'en', level = 'intermediate', interviewType = 'mixed' } = input ?? {}
  if (!text(targetRole, 100, 2) || !['fa','en','de'].includes(language) || !['beginner','intermediate','advanced'].includes(level) || !['technical','behavioral','mixed'].includes(interviewType)) return { error: 'تنظیمات مصاحبه معتبر نیست.' }
  return { value: { targetRole: targetRole.trim(), language, level, interviewType } }
}

export function validateInterviewAnswer(input = {}) {
  const answer = input?.answer
  if (!text(answer, 5000, 10)) return { error: 'پاسخ باید بین ۱۰ تا ۵۰۰۰ نویسه باشد.' }
  return { value: answer.trim() }
}
