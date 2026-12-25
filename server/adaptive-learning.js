export const SKILL_QUESTIONS = [
  { id:'web-1', skill:'web', prompt:'برای ساختار معنایی یک صفحه وب کدام گزینه مناسب‌تر است؟', options:['استفاده از div برای همه بخش‌ها','استفاده از عناصر معنایی مانند main و article','قرار دادن همه محتوا داخل span','استفاده از تصویر به‌جای متن'], answer:1 },
  { id:'web-2', skill:'web', prompt:'کدام روش برای واکنش‌گرایی صفحه مناسب‌تر است؟', options:['عرض ثابت برای همه دستگاه‌ها','Media Queries و چیدمان منعطف','حذف viewport','استفاده از جدول برای کل صفحه'], answer:1 },
  { id:'programming-1', skill:'programming', prompt:'هدف اصلی یک تابع در برنامه‌نویسی چیست؟', options:['تکرارپذیر کردن یک وظیفه مشخص','ذخیره دائمی فایل‌ها','جایگزینی پایگاه داده','افزایش حجم کد'], answer:0 },
  { id:'programming-2', skill:'programming', prompt:'برای مدیریت خطا در JavaScript کدام ساختار رایج است؟', options:['if فقط','try / catch','for / while','switch فقط'], answer:1 },
  { id:'data-1', skill:'data', prompt:'کلید اصلی (Primary Key) در پایگاه داده چه کاربردی دارد؟', options:['مرتب‌سازی ظاهری','شناسایی یکتای هر رکورد','رمزنگاری همه ستون‌ها','افزایش حجم جدول'], answer:1 },
  { id:'data-2', skill:'data', prompt:'برای جلوگیری از تزریق SQL در کوئری‌ها چه روشی مناسب‌تر است؟', options:['چسباندن رشته ورودی به SQL','کوئری پارامتری','حذف همه فاصله‌ها','استفاده از نام جدول تصادفی'], answer:1 },
  { id:'problem-1', skill:'problemSolving', prompt:'هنگام مواجهه با یک خطای پیچیده، بهترین قدم اول چیست؟', options:['تغییر هم‌زمان چند بخش','بازسازی خطا و محدودکردن دامنه آن','حذف تست‌ها','نادیده‌گرفتن پیام خطا'], answer:1 },
  { id:'problem-2', skill:'problemSolving', prompt:'تست واحد (Unit Test) عمدتاً چه چیزی را بررسی می‌کند؟', options:['یک واحد کوچک و مستقل از منطق','سرعت اینترنت کاربر','ظاهر همه صفحات','سخت‌افزار سرور'], answer:0 },
  { id:'communication-1', skill:'communication', prompt:'در گزارش یک مشکل فنی، کدام اطلاعات مفیدتر است؟', options:['فقط عبارت «کار نمی‌کند»','مراحل بازتولید، نتیجه مورد انتظار و نتیجه واقعی','نظر شخصی بدون شواهد','ارسال رمز عبور'], answer:1 },
  { id:'communication-2', skill:'communication', prompt:'در بازبینی کد سازنده، کدام رفتار مناسب‌تر است؟', options:['تمرکز بر کد و ارائه دلیل و پیشنهاد مشخص','قضاوت درباره نویسنده','رد همه تغییرات بدون توضیح','بحث خارج از موضوع'], answer:0 }
]

export const SKILL_LABELS = {
  web:'توسعه وب', programming:'برنامه‌نویسی', data:'پایگاه داده و داده',
  problemSolving:'حل مسئله و تست', communication:'ارتباط حرفه‌ای'
}

export const CAREER_PATHS = [
  { id:'frontend', title:'توسعه‌دهنده Frontend', skills:['web','programming','problemSolving','communication'], keywords:['HTML','CSS','JavaScript','Accessibility','React یا Vue','Testing'], next:'یک رابط واکنش‌گرا بساز و دسترس‌پذیری و تست آن را بررسی کن.' },
  { id:'backend', title:'توسعه‌دهنده Backend', skills:['programming','data','problemSolving','communication'], keywords:['API Design','SQL','Authentication','Security','Automated Tests','Deployment'], next:'یک API امن با احراز هویت، اعتبارسنجی ورودی و تست خودکار پیاده‌سازی کن.' },
  { id:'fullstack', title:'توسعه‌دهنده Full-stack', skills:['web','programming','data','problemSolving'], keywords:['Frontend','Backend','SQL','API Integration','Security','Deployment'], next:'یک پروژه کوچک را از رابط کاربری تا پایگاه داده و استقرار کامل کن.' },
  { id:'data', title:'تحلیل‌گر داده', skills:['data','programming','problemSolving','communication'], keywords:['SQL','Data Cleaning','Statistics','Visualization','Python','Storytelling'], next:'یک مجموعه داده واقعی را پاک‌سازی و با نمودار و نتیجه‌گیری ارائه کن.' }
]

export function validateAssessmentAnswers(answers) {
  if (!Array.isArray(answers) || answers.length !== SKILL_QUESTIONS.length) return { error:'به همه پرسش‌های تعیین سطح پاسخ دهید.' }
  const normalized = new Map()
  for (const item of answers) {
    if (!item || typeof item.questionId !== 'string' || !Number.isInteger(item.option)) return { error:'ساختار پاسخ‌ها معتبر نیست.' }
    if (normalized.has(item.questionId)) return { error:'پاسخ تکراری دریافت شد.' }
    normalized.set(item.questionId, item.option)
  }
  if (SKILL_QUESTIONS.some(q => !normalized.has(q.id) || normalized.get(q.id) < 0 || normalized.get(q.id) > 3)) return { error:'یکی از گزینه‌های پاسخ معتبر نیست.' }
  return { answers:normalized }
}

export function scoreAssessment(answers) {
  const validated = answers instanceof Map ? {answers} : validateAssessmentAnswers(answers)
  if (validated.error) return validated
  const bySkill = {}
  for (const q of SKILL_QUESTIONS) {
    bySkill[q.skill] ??= { correct:0, total:0 }
    bySkill[q.skill].total++
    if (validated.answers.get(q.id) === q.answer) bySkill[q.skill].correct++
  }
  const skills = Object.fromEntries(Object.entries(bySkill).map(([key,v])=>[key,{...v,score:Math.round(v.correct/v.total*100),label:SKILL_LABELS[key]}]))
  const totalCorrect = Object.values(bySkill).reduce((sum,v)=>sum+v.correct,0)
  return { score:Math.round(totalCorrect/SKILL_QUESTIONS.length*100), totalCorrect, totalQuestions:SKILL_QUESTIONS.length, skills }
}

export function recommendCareerPaths(skillScores) {
  return CAREER_PATHS.map(path=>{
    const values = path.skills.map(skill=>Number(skillScores?.[skill]?.score ?? 0))
    const match = Math.round(values.reduce((a,b)=>a+b,0)/values.length)
    return {...path,match}
  }).sort((a,b)=>b.match-a.match).map(({id,title,match,keywords,next})=>({id,title,match,keywords,next}))
}

export function buildAdaptivePlan({skills={}, progress=0, quizAverage=null}) {
  const weak = Object.entries(skills).sort((a,b)=>a[1].score-b[1].score).slice(0,2)
  const steps = weak.map(([key,value])=>({skill:key,title:`تقویت ${value.label}`,reason:`امتیاز فعلی ${value.score}٪ است.`,action:`یک درس پایه در حوزه ${value.label} مرور کن و سپس یک تمرین عملی انجام بده.`}))
  if (Number(progress)<50) steps.push({skill:'course-progress',title:'تکمیل مبانی دوره',reason:`پیشرفت فعلی ${Math.max(0,Math.min(100,Number(progress)||0))}٪ است.`,action:'درس بعدی را تکمیل کن و نکات اصلی را بدون نگاه به متن بازگو کن.'})
  if (quizAverage !== null && Number(quizAverage)<70) steps.push({skill:'assessment',title:'مرور پیش از آزمون',reason:`میانگین آزمون ${Math.round(quizAverage)}٪ است.`,action:'اشتباهات آزمون قبلی را مرور کن و یک آزمون تمرینی دیگر انجام بده.'})
  if (!steps.length) steps.push({skill:'advanced',title:'پروژه کاربردی',reason:'پایه‌های فعلی در وضعیت مناسبی هستند.',action:'یک پروژه کوچک بساز و آن را در نمونه‌کار خود مستند کن.'})
  return steps.slice(0,4)
}
