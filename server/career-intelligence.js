const norm=value=>String(value??'').trim().toLocaleLowerCase()
export function analyzeCareerFit(profile={},jobs=[]) {
  const skills=Array.isArray(profile.skills)?profile.skills:[]
  const owned=new Set(skills.map(norm).filter(Boolean))
  const projects=Array.isArray(profile.projects)?profile.projects:[]
  const projectSkills=new Set(projects.flatMap(p=>Array.isArray(p.technologies)?p.technologies:[]).map(norm))
  const evidence=new Set([...owned,...projectSkills])
  return jobs.map(job=>{
    const required=Array.isArray(job.skills)?job.skills:[]
    const matched=required.filter(s=>evidence.has(norm(s)))
    const missing=required.filter(s=>!evidence.has(norm(s)))
    const score=required.length?Math.round(matched.length/required.length*100):0
    return {jobId:job.id,title:job.title,companyName:job.companyName??'',location:job.location??'',workMode:job.workMode??'remote',
      skillMatch:score,matchedSkills:matched,missingSkills:missing,
      recommendations:missing.slice(0,5).map(skill=>`برای تقویت ${skill} یک تمرین یا نمونه‌کار واقعی بساز و به رزومه اضافه کن.`)}
  }).sort((a,b)=>b.skillMatch-a.skillMatch||a.title.localeCompare(b.title)).slice(0,20)
}
export function buildTalentSnapshot(profile={},projects=[]) {
  const skills=Array.isArray(profile.skills)?profile.skills:[]
  const tags=[...new Set([...skills,...projects.flatMap(p=>Array.isArray(p.technologies)?p.technologies:[])].map(x=>String(x).trim()).filter(Boolean))]
  const sections=[
    {key:'headline',label:'عنوان حرفه‌ای',complete:Boolean(String(profile.headline??'').trim())},
    {key:'summary',label:'خلاصه حرفه‌ای',complete:Boolean(String(profile.summary??'').trim())},
    {key:'skills',label:'مهارت‌ها',complete:skills.length>0},
    {key:'experience',label:'سوابق کاری',complete:Array.isArray(profile.experience)&&profile.experience.length>0},
    {key:'education',label:'تحصیلات',complete:Array.isArray(profile.education)&&profile.education.length>0},
    {key:'projects',label:'پروژه‌های تأییدشده',complete:projects.length>0}
  ]
  const complete=sections.filter(s=>s.complete).length
  return {profileCompleteness:Math.round(complete/sections.length*100),completedSections:complete,totalSections:sections.length,
    skills:tags.slice(0,30),approvedProjectCount:projects.length,sections,
    nextSteps:sections.filter(s=>!s.complete).map(s=>`بخش «${s.label}» را با اطلاعات دقیق و واقعی تکمیل کن.`)}
}
