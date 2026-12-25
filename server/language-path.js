const LEVELS = ['A1','A2','B1','B2','C1']
const TASKS = {
  A1: ['مرور واژگان پایه و عبارت‌های روزمره','تمرین ساخت جمله‌های ساده','گوش‌دادن به یک گفت‌وگوی کوتاه'],
  A2: ['تمرین زمان‌های پرکاربرد','گسترش واژگان موضوعی','خواندن یک متن کوتاه و پاسخ به پرسش‌ها'],
  B1: ['تمرین بیان تجربه و نظر','مرور پیونددهنده‌های جمله','شنیدن محتوای روزمره و خلاصه‌سازی'],
  B2: ['تمرین ساختارهای پیچیده‌تر','خواندن متن تحلیلی','تمرین نوشتن پاراگراف استدلالی'],
  C1: ['تمرین ظرافت‌های معنایی و سبکی','تحلیل متن پیشرفته','تمرین ارائه و استدلال شفاهی']
}
const NEXT = {A1:'A2',A2:'B1',B1:'B2',B2:'C1',C1:'C1'}
export function normalizeCefrLevel(value) {
  const level=String(value||'').toUpperCase()
  return LEVELS.includes(level)?level:'A1'
}
export function buildLanguagePath({level='A1',language='en',goal='general',weeks=4}={}) {
  const current=normalizeCefrLevel(level)
  const duration=Math.max(1,Math.min(12,Number(weeks)||4))
  const target=NEXT[current]
  const weekly=Array.from({length:duration},(_,i)=>({
    week:i+1,
    focus:i<Math.ceil(duration/2)?current:target,
    tasks:TASKS[i<Math.ceil(duration/2)?current:target],
    checkpoint:i===duration-1?'آزمون مرور و ارزیابی مجدد':'مرور واژگان و ثبت پیشرفت'
  }))
  return {language:['en','de','fa','ar'].includes(language)?language:'en',goal:String(goal).slice(0,40),currentLevel:current,targetLevel:target,weeks:duration,weekly,generatedAt:new Date().toISOString()}
}
export function summarizeLanguageProgress(attempts=[]) {
  const valid=attempts.filter(x=>Number.isFinite(Number(x.score))&&Number(x.score)>=0&&Number(x.score)<=100)
  if(!valid.length)return {attempts:0,latestScore:null,previousScore:null,delta:null,trend:'no_data'}
  const latest=valid[0],previous=valid[1]
  const delta=previous?Number(latest.score)-Number(previous.score):null
  return {attempts:valid.length,latestScore:Number(latest.score),previousScore:previous?Number(previous.score):null,delta,trend:delta===null?'new':delta>0?'improving':delta<0?'declining':'stable'}
}
export function validateLanguageGoal(input={}) {
  const language=String(input.language||'en')
  const goal=String(input.goal||'general').trim()
  const weeks=Number(input.weeks??4)
  if(!['en','de','fa','ar'].includes(language))return {valid:false,error:'زبان انتخاب‌شده پشتیبانی نمی‌شود.'}
  if(!goal||goal.length>40)return {valid:false,error:'هدف یادگیری باید بین ۱ تا ۴۰ نویسه باشد.'}
  if(!Number.isInteger(weeks)||weeks<1||weeks>12)return {valid:false,error:'مدت برنامه باید بین ۱ تا ۱۲ هفته باشد.'}
  return {valid:true,language,goal,weeks}
}
