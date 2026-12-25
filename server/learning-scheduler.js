const DAY_MS=86400000
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
export function validateSchedulerPreferences(input={}) {
 const minutes=Number(input.dailyGoalMinutes??30),days=Array.isArray(input.studyDays)?[...new Set(input.studyDays.map(Number))]:[1,2,3,4,5]
 if(!Number.isInteger(minutes)||minutes<10||minutes>240)return {valid:false,error:'هدف روزانه باید بین ۱۰ تا ۲۴۰ دقیقه باشد.'}
 if(!days.length||days.some(d=>!Number.isInteger(d)||d<0||d>6))return {valid:false,error:'حداقل یک روز معتبر برای مطالعه انتخاب کن.'}
 return {valid:true,dailyGoalMinutes:minutes,studyDays:days.sort((a,b)=>a-b),reminderTime:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(input.reminderTime||''))?input.reminderTime:'19:00'}
}
export function buildStudySchedule({dailyGoalMinutes=30,studyDays=[1,2,3,4,5],dueReviews=[],startDate=new Date(),days=7}={}) {
 const start=new Date(startDate);start.setUTCHours(0,0,0,0)
 const validDays=new Set(studyDays.map(Number));let reviewIndex=0
 return Array.from({length:clamp(Number(days)||7,1,14)},(_,i)=>{
  const date=new Date(start.getTime()+i*DAY_MS),weekday=(date.getUTCDay()+1)%7,isStudyDay=validDays.has(weekday)
  const reviews=isStudyDay?dueReviews.slice(reviewIndex,reviewIndex+2):[];reviewIndex+=reviews.length
  return {date:date.toISOString().slice(0,10),weekday,isStudyDay,goalMinutes:isStudyDay?dailyGoalMinutes:0,tasks:isStudyDay?[...(reviews.map(r=>({type:'review',title:String(r.title||'مرور درس').slice(0,100),referenceId:r.id??null,minutes:Math.min(15,Math.max(5,Math.round(dailyGoalMinutes/3)))}))),{type:'study',title:'مطالعه درس و تمرین فعال',referenceId:null,minutes:Math.max(5,dailyGoalMinutes-reviews.length*10)}]:[]}
 })
}
export function summarizeStudyHabit(sessions=[],dailyGoalMinutes=30,now=new Date()) {
 const byDate=new Map();for(const s of sessions){const date=String(s.study_date||s.date||'');if(/^\d{4}-\d{2}-\d{2}$/.test(date))byDate.set(date,(byDate.get(date)||0)+Math.max(0,Number(s.duration_minutes)||0))}
 const today=new Date(now);today.setUTCHours(0,0,0,0);const key=d=>d.toISOString().slice(0,10)
 let streak=0;const cursor=new Date(today);if((byDate.get(key(cursor))||0)<1)cursor.setUTCDate(cursor.getUTCDate()-1)
 while((byDate.get(key(cursor))||0)>0&&streak<366){streak++;cursor.setUTCDate(cursor.getUTCDate()-1)}
 const todayMinutes=byDate.get(key(today))||0,totalMinutes=[...byDate.values()].reduce((a,b)=>a+b,0)
 return {todayMinutes,totalMinutes,streak,dailyGoalMinutes,goalProgress:Math.min(100,Math.round(todayMinutes/dailyGoalMinutes*100)),activeDays:byDate.size}
}
export function validateStudySession(input={}) {const duration=Number(input.durationMinutes),note=String(input.note||'').trim();if(!Number.isInteger(duration)||duration<1||duration>600)return {valid:false,error:'مدت جلسه باید بین ۱ تا ۶۰۰ دقیقه باشد.'};if(note.length>240)return {valid:false,error:'یادداشت حداکثر ۲۴۰ نویسه است.'};return {valid:true,durationMinutes:duration,note}}
