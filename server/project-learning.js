export function validateProjectRubric(input, maxScore=100) {
  if (input === undefined || input === null || input.length === 0) return { value: [] }
  if (!Array.isArray(input) || input.length > 12) return { error: 'روبرک باید حداکثر ۱۲ معیار داشته باشد.' }
  const criteria=input.map(item=>({title:typeof item?.title==='string'?item.title.trim():'',maxPoints:item?.maxPoints}))
  if (criteria.some(item=>item.title.length<2||item.title.length>100||!Number.isInteger(item.maxPoints)||item.maxPoints<1||item.maxPoints>1000)) return { error: 'عنوان یا امتیاز معیار ارزیابی معتبر نیست.' }
  if (new Set(criteria.map(x=>x.title.toLowerCase())).size!==criteria.length) return { error:'عنوان معیارهای ارزیابی نباید تکراری باشد.' }
  if (criteria.reduce((sum,item)=>sum+item.maxPoints,0)!==maxScore) return { error:'مجموع امتیاز معیارها باید برابر حداکثر نمره پروژه باشد.' }
  return { value: criteria }
}

export function validateRubricScores(input, criteria) {
  if (!Array.isArray(criteria) || !criteria.length) return { value: null }
  if (!Array.isArray(input) || input.length!==criteria.length) return { error:'برای تمام معیارهای ارزیابی باید نمره ثبت شود.' }
  const byId=new Map(input.map(item=>[Number(item?.criterionId),item?.score]))
  const scores=criteria.map(item=>({criterionId:item.id,score:byId.get(item.id)}))
  if (scores.some(item=>!Number.isInteger(item.score)||item.score<0||item.score>criteria.find(c=>c.id===item.criterionId).max_points)) return { error:'نمره یکی از معیارها معتبر نیست.' }
  return { value:scores, total:scores.reduce((sum,item)=>sum+item.score,0) }
}
