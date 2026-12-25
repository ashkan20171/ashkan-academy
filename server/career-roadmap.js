const clean = value => typeof value === 'string' ? value.trim() : ''

export function validateCareerRoadmap(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'اطلاعات مسیر شغلی معتبر نیست.' }
  const targetRole = clean(input.targetRole)
  const targetDate = clean(input.targetDate)
  const currentLevel = input.currentLevel ?? 'beginner'
  if (targetRole.length < 2 || targetRole.length > 100) return { error: 'عنوان شغل هدف باید بین ۲ تا ۱۰۰ نویسه باشد.' }
  if (!['beginner','intermediate','advanced'].includes(currentLevel)) return { error: 'سطح فعلی معتبر نیست.' }
  if (targetDate && (!/^\\d{4}-\\d{2}-\\d{2}$/.test(targetDate) || Number.isNaN(Date.parse(`${targetDate}T00:00:00Z`)))) return { error: 'تاریخ هدف معتبر نیست.' }
  const focusSkills = input.focusSkills ?? []
  if (!Array.isArray(focusSkills) || focusSkills.length > 20 || focusSkills.some(x => typeof x !== 'string' || !x.trim() || x.trim().length > 60)) return { error: 'فهرست مهارت‌ها معتبر نیست.' }
  return { value: { targetRole, targetDate, currentLevel, focusSkills: [...new Set(focusSkills.map(x=>x.trim()))] } }
}

export function buildCareerRoadmap({ targetRole, currentLevel='beginner', profileSkills=[], assessmentSkills={}, focusSkills=[] }) {
  const known = new Set(profileSkills.map(x=>String(x).trim().toLowerCase()))
  const weak = Object.entries(assessmentSkills).filter(([,v]) => Number(v?.score ?? v) < 70).map(([key,v]) => String(v?.label || key))
  const gaps = [...new Set([...focusSkills, ...weak].filter(skill => !known.has(skill.toLowerCase())))]
  const stages = [
    { key:'foundation', title:'تقویت مبانی', description:'مفاهیم پایه و واژگان تخصصی نقش هدف را مرور کن.', durationWeeks:2 },
    { key:'practice', title:'تمرین هدایت‌شده', description:'تمرین‌های کوچک و منظم را برای مهارت‌های اولویت‌دار انجام بده.', durationWeeks:3 },
    { key:'portfolio', title:'ساخت نمونه‌کار', description:'حداقل یک پروژه قابل ارائه مرتبط با نقش هدف بساز و مستند کن.', durationWeeks:3 },
    { key:'readiness', title:'آمادگی ورود به بازار کار', description:'رزومه را به‌روزرسانی کن، مصاحبه تمرین کن و برای فرصت‌های مناسب درخواست بفرست.', durationWeeks:2 }
  ]
  const levelOffset = currentLevel === 'advanced' ? 1 : currentLevel === 'intermediate' ? 0 : -1
  const milestones = stages.map((stage,index)=>({...stage, order:index+1, status:'pending', tasks: index===0 ? (gaps.length ? gaps.slice(0,5).map(skill=>`یادگیری و مرور ${skill}`) : ['مرور مبانی تخصصی نقش هدف']) : index===1 ? ['حل ۳ تمرین کاربردی','ثبت یادداشت از آموخته‌ها'] : index===2 ? ['انتخاب مسئله واقعی','ساخت و مستندسازی پروژه'] : ['بازبینی رزومه','تمرین دو مصاحبه آزمایشی'], durationWeeks:Math.max(1,stage.durationWeeks+levelOffset)}))
  return { targetRole, estimatedWeeks:milestones.reduce((sum,item)=>sum+item.durationWeeks,0), skillGaps:gaps, milestones }
}
