const str = (value, max, min = 0) => typeof value === 'string' && value.trim().length >= min && value.trim().length <= max
const list = (value, maxItems = 25, maxLength = 60) => Array.isArray(value) && value.length <= maxItems && value.every(item => str(item, maxLength, 1))

export function validateOrganization(input = {}) {
  const { name, website = '', industry = '', description = '', location = '' } = input ?? {}
  if (!str(name, 140, 2) || !str(website, 500) || !str(industry, 100) || !str(description, 2000) || !str(location, 140)) return { error: 'نام شرکت و اطلاعات سازمان معتبر نیست.' }
  let normalizedWebsite = ''
  if (website.trim()) {
    try { const url = new URL(website); if (url.protocol !== 'https:') return { error: 'وب‌سایت شرکت باید HTTPS باشد.' }; normalizedWebsite = url.toString() }
    catch { return { error: 'آدرس وب‌سایت معتبر نیست.' } }
  }
  return { value: { name: name.trim(), website: normalizedWebsite, industry: industry.trim(), description: description.trim(), location: location.trim() } }
}

export function validateJob(input = {}) {
  const { title, description, location = 'Remote', employmentType = 'full_time', workMode = 'hybrid', salaryMin = null, salaryMax = null, currency = 'EUR', skills = [], experienceLevel = 'junior' } = input ?? {}
  if (!str(title, 140, 3) || !str(description, 8000, 30) || !str(location, 140, 2)) return { error: 'عنوان، شرح یا محل فرصت شغلی معتبر نیست.' }
  if (!['full_time','part_time','internship','contract','temporary'].includes(employmentType) || !['remote','hybrid','onsite'].includes(workMode) || !['internship','junior','mid','senior','lead'].includes(experienceLevel)) return { error: 'نوع همکاری، شیوه کار یا سطح تجربه معتبر نیست.' }
  if (!['EUR','USD','GBP','IRR','TOMAN'].includes(currency)) return { error: 'واحد پول معتبر نیست.' }
  const min = salaryMin === '' || salaryMin === null || salaryMin === undefined ? null : Number(salaryMin)
  const max = salaryMax === '' || salaryMax === null || salaryMax === undefined ? null : Number(salaryMax)
  if ((min !== null && (!Number.isSafeInteger(min) || min < 0)) || (max !== null && (!Number.isSafeInteger(max) || max < 0)) || (min !== null && max !== null && max < min)) return { error: 'بازه حقوق معتبر نیست.' }
  if (!list(skills, 25, 60)) return { error: 'فهرست مهارت‌ها معتبر نیست.' }
  return { value: { title: title.trim(), description: description.trim(), location: location.trim(), employmentType, workMode, salaryMin: min, salaryMax: max, currency, skills: skills.map(x => x.trim()), experienceLevel } }
}

export function validateApplication(input = {}) {
  const { coverLetter = '' } = input ?? {}
  if (!str(coverLetter, 3000)) return { error: 'متن معرفی بیش از حد طولانی است.' }
  return { value: { coverLetter: coverLetter.trim() } }
}

export function validateApplicationStatus(input = {}) {
  const { status, note = '' } = input ?? {}
  if (!['reviewing','interview','offered','rejected'].includes(status) || !str(note, 1000)) return { error: 'وضعیت یا یادداشت معتبر نیست.' }
  return { value: { status, note: note.trim() } }
}

export function calculateSkillMatch(jobSkills = [], candidateSkills = []) {
  const normalize = value => String(value).trim().toLocaleLowerCase()
  const candidate = new Set(candidateSkills.map(normalize))
  if (!jobSkills.length) return 0
  return Math.round(jobSkills.filter(skill => candidate.has(normalize(skill))).length / jobSkills.length * 100)
}
