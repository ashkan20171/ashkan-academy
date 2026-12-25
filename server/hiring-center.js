const text = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.trim().length <= max

export function validateVerification(input = {}) {
  const legalName = input.legalName
  const businessEmail = input.businessEmail
  const registrationReference = input.registrationReference ?? ''
  if (!text(legalName, 2, 180) || !text(businessEmail, 5, 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail)
    || !text(registrationReference, 0, 120)) return { error: 'اطلاعات تأیید شرکت معتبر نیست.' }
  return { value: { legalName: legalName.trim(), businessEmail: businessEmail.trim().toLowerCase(), registrationReference: registrationReference.trim() } }
}

export function validateInterview(input = {}) {
  const { startsAt, endsAt, timezone = 'Europe/Amsterdam', meetingUrl = '', notes = '' } = input
  const start = Date.parse(startsAt)
  const end = Date.parse(endsAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return { error: 'زمان شروع و پایان مصاحبه معتبر نیست.' }
  if (start < Date.now() + 5 * 60_000 || start > Date.now() + 90 * 86400_000) return { error: 'مصاحبه باید حداقل پنج دقیقه و حداکثر ۹۰ روز آینده باشد.' }
  if (end - start > 3 * 60 * 60_000) return { error: 'مدت مصاحبه نمی‌تواند بیشتر از سه ساعت باشد.' }
  if (!text(timezone, 1, 80) || !text(meetingUrl, 0, 500) || !text(notes, 0, 1500)) return { error: 'اطلاعات جلسه معتبر نیست.' }
  if (meetingUrl.trim()) {
    try { if (new URL(meetingUrl).protocol !== 'https:') return { error: 'لینک جلسه باید HTTPS باشد.' } }
    catch { return { error: 'لینک جلسه معتبر نیست.' } }
  }
  return { value: { startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), timezone: timezone.trim(), meetingUrl: meetingUrl.trim(), notes: notes.trim() } }
}

export function buildRuleBasedJobAnalysis(job, resume) {
  const jobSkills = Array.isArray(job.skills) ? job.skills : []
  const resumeSkills = Array.isArray(resume.skills) ? resume.skills : []
  const norm = value => String(value).trim().toLocaleLowerCase()
  const candidate = new Set(resumeSkills.map(norm))
  const matched = jobSkills.filter(skill => candidate.has(norm(skill)))
  const missing = jobSkills.filter(skill => !candidate.has(norm(skill)))
  const score = jobSkills.length ? Math.round(matched.length / jobSkills.length * 100) : 0
  return { score, matchedSkills: matched, missingSkills: missing,
    summary: `تطبیق مهارتی ${score}٪ است. ${matched.length} مهارت از ${jobSkills.length} مهارت اعلام‌شده در رزومه یافت شد. این نتیجه صرفاً راهنمای اولیه است و نباید مبنای تصمیم خودکار استخدام باشد.` }
}

// Stage 46: transparent, candidate-facing job readiness guidance. This is advisory only.
export function buildCandidateReadiness(job, resume = {}) {
  const baseline = buildRuleBasedJobAnalysis(job, resume)
  const sections = [
    { key: 'headline', label: 'عنوان حرفه‌ای', complete: Boolean(String(resume.headline ?? '').trim()) },
    { key: 'summary', label: 'خلاصه حرفه‌ای', complete: Boolean(String(resume.summary ?? '').trim()) },
    { key: 'experience', label: 'سوابق کاری', complete: Array.isArray(resume.experience) && resume.experience.length > 0 },
    { key: 'education', label: 'تحصیلات', complete: Array.isArray(resume.education) && resume.education.length > 0 },
    { key: 'languages', label: 'زبان‌ها', complete: Array.isArray(resume.languages) && resume.languages.length > 0 },
    { key: 'portfolio', label: 'نمونه‌کارها', complete: Array.isArray(resume.portfolio) && resume.portfolio.length > 0 }
  ]
  const completedSections = sections.filter(section => section.complete).length
  const profileCompleteness = Math.round(completedSections / sections.length * 100)
  const suggestions = []
  if (baseline.missingSkills.length) suggestions.push(`برای مهارت‌های ${baseline.missingSkills.join('، ')} نمونه‌کار یا تجربه واقعی و قابل اثبات اضافه کن؛ فقط در صورت داشتن آن‌ها.`)
  if (!resume.summary?.trim()) suggestions.push('یک خلاصه حرفه‌ای کوتاه و متناسب با همین موقعیت شغلی بنویس.')
  if (!resume.experience?.length) suggestions.push('سوابق مرتبط را همراه با مسئولیت‌ها و دستاوردهای واقعی ثبت کن.')
  if (!resume.portfolio?.length) suggestions.push('در صورت امکان، نمونه‌کارهای مرتبط با این موقعیت را به پروفایل اضافه کن.')
  if (!suggestions.length) suggestions.push('رزومه را با مثال‌های قابل سنجش و دستاوردهای واقعی برای این موقعیت دقیق‌تر کن.')
  return {
    skillMatch: baseline.score,
    matchedSkills: baseline.matchedSkills,
    missingSkills: baseline.missingSkills,
    profileCompleteness,
    completedSections,
    totalSections: sections.length,
    sections,
    suggestions,
    disclaimer: 'این گزارش فقط بر اساس اطلاعاتی است که خودت ثبت کرده‌ای؛ کامل‌بودن رزومه یا تطبیق مهارت‌ها تضمین‌کننده استخدام نیست و نباید برای تصمیم‌گیری خودکار درباره افراد استفاده شود.'
  }
}


// Stage 50: structured, non-decisional employer feedback for a public student project.
export function validateProjectReview(input = {}) {
  const technicalDepth=Number(input.technicalDepth), documentation=Number(input.documentation), presentation=Number(input.presentation)
  const feedback=typeof input.feedback==='string'?input.feedback.trim():''
  const interestStatus=input.interestStatus??'general'
  if (![technicalDepth,documentation,presentation].every(value=>Number.isInteger(value)&&value>=1&&value<=5))
    return {error:'امتیاز هر معیار باید عددی بین ۱ تا ۵ باشد.'}
  if(feedback.length<20||feedback.length>1500)return {error:'بازخورد باید بین ۲۰ تا ۱۵۰۰ نویسه باشد.'}
  if(!['general','follow_up'].includes(interestStatus))return {error:'وضعیت علاقه‌مندی معتبر نیست.'}
  return {value:{technicalDepth,documentation,presentation,feedback,interestStatus}}
}
