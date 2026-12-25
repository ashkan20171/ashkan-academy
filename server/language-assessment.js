const BANK = {
  en: [
    ['Choose the correct form: She ___ to work every day.',['go','goes','going'],'goes','A1'],
    ['Choose the past tense: We ___ a film last night.',['watch','watched','watching'],'watched','A1'],
    ['Complete: I have lived here ___ 2020.',['for','since','during'],'since','A2'],
    ['Choose the natural phrase: I look forward ___ you.',['to meet','meeting','to meeting'],'to meeting','B1'],
    ['If I ___ more time, I would travel.',['have','had','will have'],'had','B1'],
    ['The report ___ by the team yesterday.',['finished','was finished','has finishing'],'was finished','B2'],
    ['Choose the closest meaning of “reluctant”.',['unwilling','excited','certain'],'unwilling','B2'],
    ['Had I known, I ___ earlier.',['would come','would have come','came'],'would have come','C1']
  ],
  de: [
    ['Ich ___ aus Berlin.',['komme','kommt','kommen'],'komme','A1'],
    ['Wir ___ gestern Fußball gespielt.',['haben','sind','werden'],'haben','A1'],
    ['Ich fahre ___ dem Bus zur Arbeit.',['mit','bei','nach'],'mit','A2'],
    ['Ich interessiere mich ___ Musik.',['an','für','über'],'für','B1'],
    ['Wenn ich Zeit ___, würde ich mehr lesen.',['habe','hatte','hätte'],'hätte','B1'],
    ['Das Buch ___ von einer bekannten Autorin geschrieben.',['wurde','hat','ist'],'wurde','B2'],
    ['“Dennoch” bedeutet am ehesten ___.',['trotzdem','deshalb','außerdem'],'trotzdem','B2'],
    ['Obwohl er müde war, ___ er weiter.',['arbeitete','arbeitet','arbeiten'],'arbeitete','C1']
  ],
  fa: [
    ['کدام گزینه فعل درست است؟ «من هر روز کتاب ___»',['می‌خوانم','می‌خوانی','می‌خوانند'],'می‌خوانم','A1'],
    ['جمع درست «دانشجو» کدام است؟',['دانشجویان','دانشجویی','دانشجوتر'],'دانشجویان','A1'],
    ['کدام عبارت زمان گذشته را نشان می‌دهد؟',['خواهم رفت','رفته‌ام','دیروز رفتم'],'دیروز رفتم','A2'],
    ['کدام گزینه هم‌معنی «زیرا» است؟',['اما','چون','بنابراین'],'چون','B1'],
    ['جمله شرطی درست کدام است؟',['اگر وقت داشتم، می‌آمدم.','اگر وقت دارم، آمدم.','اگر وقت خواهم داشت، می‌آیم دیروز.'],'اگر وقت داشتم، می‌آمدم.','B1'],
    ['کدام جمله مجهول است؟',['نامه نوشته شد.','او نامه نوشت.','نامه را می‌نویسد.'],'نامه نوشته شد.','B2'],
    ['«با وجود این» چه رابطه‌ای می‌سازد؟',['نتیجه','تضاد','توضیح'],'تضاد','B2'],
    ['کدام گزینه رسمی‌تر است؟',['واسه اینکه','به‌منظور آنکه','آخه'],'به‌منظور آنکه','C1']
  ],
  ar: [
    ['أنا ___ طالب.',['هو','هي','أنا'],'أنا','A1'],
    ['جمع كلمة كتاب هو ___.',['كتب','كاتب','مكتبة'],'كتب','A1'],
    ['ذهبتُ ___ المدرسة صباحاً.',['إلى','من','على'],'إلى','A2'],
    ['لم ___ الدرس أمس.',['أفهمُ','أفهمْ','فهمتُ'],'أفهمْ','B1'],
    ['لو درستَ جيداً ___ في الامتحان.',['تنجح','لنجحتَ','نجحتَ'],'لنجحتَ','B1'],
    ['الرسالة ___ أمس.',['كتبَ','كُتبتْ','يكتب'],'كُتبتْ','B2'],
    ['مرادف كلمة «على الرغم من» هو ___.',['رغم','لذلك','لأن'],'رغم','B2'],
    ['كلما قرأتَ أكثر، ___ مفرداتك.',['تزداد','ازداد','تزدادُ'],'تزدادُ','C1']
  ]
}

const LEVELS = ['A1','A2','B1','B2','C1']
export function getAssessmentQuestions(language='en') {
  const bank=BANK[language] || BANK.en
  return bank.map(([prompt,options,_answer,level],index)=>({id:index+1,prompt,options,level}))
}
export function scoreAssessment(language, answers={}) {
  const bank=BANK[language] || BANK.en
  let correct=0
  const byLevel={}
  const details=bank.map(([prompt,options,answer,level],index)=>{
    const ok=String(answers[index+1] ?? '')===answer
    if(ok) correct++
    byLevel[level] ||= {correct:0,total:0}
    byLevel[level].total++
    if(ok) byLevel[level].correct++
    return {questionId:index+1,correct:ok,level}
  })
  const score=Math.round(correct/bank.length*100)
  const level=score<25?'A1':score<40?'A2':score<60?'B1':score<80?'B2':'C1'
  const weakAreas=Object.entries(byLevel).filter(([,v])=>v.correct<v.total).map(([k])=>k)
  return {score,correct,total:bank.length,level,cefrLevel:level,byLevel,weakAreas,details,
    recommendations: weakAreas.length ? weakAreas.map(x=>`تمرین بیشتر مباحث سطح ${x}`) : ['برای تثبیت مهارت، تمرین‌های سطح بالاتر را ادامه بده.']}
}
export function validateAssessment(language,answers) {
  if(!BANK[language]) return {valid:false,error:'زبان انتخاب‌شده پشتیبانی نمی‌شود.'}
  if(!answers || typeof answers!=='object' || Array.isArray(answers)) return {valid:false,error:'پاسخ‌ها معتبر نیستند.'}
  const keys=Object.keys(answers)
  if(keys.length!==BANK[language].length || keys.some(k=>!/^([1-8])$/.test(k))) return {valid:false,error:'لطفاً به همه سؤال‌ها پاسخ بده.'}
  const allowed=new Set(BANK[language].map(x=>x[2]))
  if(Object.values(answers).some(v=>typeof v!=='string' || v.length>120)) return {valid:false,error:'یکی از پاسخ‌ها معتبر نیست.'}
  return {valid:true,language,answers,result:scoreAssessment(language,answers)}
}
