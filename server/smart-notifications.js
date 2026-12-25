const TIME=/^(?:[01]\d|2[0-3]):[0-5]\d$/
export function validateNotificationPreferences(input={}) {
 const reminderTime=String(input.reminderTime??'19:00'),quietStart=String(input.quietStart??'22:00'),quietEnd=String(input.quietEnd??'08:00')
 if(!TIME.test(reminderTime)||!TIME.test(quietStart)||!TIME.test(quietEnd))return {valid:false,error:'زمان یادآوری و ساعات سکوت باید معتبر باشند.'}
 return {valid:true,reviewReminders:input.reviewReminders!==false,studyReminders:input.studyReminders!==false,reminderTime,quietStart,quietEnd}
}
export function isQuietTime(time,quietStart,quietEnd) {
 if(!TIME.test(String(time))||!TIME.test(String(quietStart))||!TIME.test(String(quietEnd)))return false
 const toMinutes=value=>Number(value.slice(0,2))*60+Number(value.slice(3,5)),now=toMinutes(time),start=toMinutes(quietStart),end=toMinutes(quietEnd)
 if(start===end)return true
 return start<end?now>=start&&now<end:now>=start||now<end
}
export function getReminderCandidates({now=new Date(),preferences={},dueReviews=[],studyMinutes=0,dailyGoalMinutes=30}={}) {
 const local=new Date(now);if(Number.isNaN(local.getTime()))return []
 const time=`${String(local.getHours()).padStart(2,'0')}:${String(local.getMinutes()).padStart(2,'0')}`
 if(isQuietTime(time,preferences.quietStart||'22:00',preferences.quietEnd||'08:00'))return []
 const candidates=[]
 const localDate=`${local.getFullYear()}-${String(local.getMonth()+1).padStart(2,'0')}-${String(local.getDate()).padStart(2,'0')}`
 if(preferences.reviewReminders!==false&&dueReviews.length)candidates.push(...dueReviews.slice(0,5).map(review=>({key:`review:${review.id}:${localDate}`,type:'study_review',title:'زمان مرور درس رسیده است',message:`مرور «${String(review.title||'درس شما').slice(0,100)}» در برنامه شما قرار دارد.`,link:'#dashboard'})))
 if(preferences.studyReminders!==false&&time>=String(preferences.reminderTime||'19:00')&&studyMinutes<dailyGoalMinutes)candidates.push({key:`study:${localDate}`,type:'study_habit',title:'یادآوری هدف مطالعه امروز',message:`امروز ${Math.max(0,dailyGoalMinutes-studyMinutes)} دقیقه تا تکمیل هدف مطالعه شما باقی مانده است.`,link:'#dashboard'})
 return candidates
}
