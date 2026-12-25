const clean = value => String(value ?? '').trim()
export function validateShowcase(input={}) {
  const title=clean(input.title), summary=clean(input.summary), repoUrl=clean(input.repoUrl), demoUrl=clean(input.demoUrl)
  const technologies=Array.isArray(input.technologies)?input.technologies.map(clean).filter(Boolean):clean(input.technologies).split(',').map(clean)
  const tags=[...new Set(technologies.map(x=>x.slice(0,32)).filter(x=>x.length>=2))].slice(0,10)
  if(title.length<3||title.length>140)return {error:'عنوان پروژه باید بین ۳ تا ۱۴۰ نویسه باشد.'}
  if(summary.length<30||summary.length>2000)return {error:'توضیحات پروژه باید بین ۳۰ تا ۲۰۰۰ نویسه باشد.'}
  for(const url of [repoUrl,demoUrl]) if(url && (!/^https:\/\/[^\s]+$/i.test(url)||url.length>500))return {error:'لینک‌ها باید معتبر و با HTTPS باشند.'}
  if(tags.length>10)return {error:'حداکثر ۱۰ فناوری مجاز است.'}
  return {value:{title,summary,repoUrl,demoUrl,technologies:tags}}
}
export function makeShowcaseSlug(title,id) {
  const slug=clean(title).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,70)||'student-project'
  return `${slug}-${Number(id).toString(36)}`
}
