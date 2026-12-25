import './style.css'
import { mountChatbot } from './chatbot.js'
import { mountAuthUI } from './auth-ui.js'
import { renderDashboard } from './dashboard.js'
import { getLocale, setLocale, cycleLocale } from './i18n.js'

let courses = [
  { id: 1, category: 'برنامه‌نویسی', title: 'مسیر جامع توسعه وب', instructor: 'آرمان رضایی', level: 'مقدماتی تا پیشرفته', duration: '۳۲ ساعت', price: '۱٬۴۹۰٬۰۰۰', oldPrice: '۲٬۱۰۰٬۰۰۰', rating: '۴.۹', students: '۲٬۴۸۰', icon: '⌘', tone: 'from-violet-500 to-indigo-600', tag: 'پرفروش' },
  { id: 2, category: 'طراحی', title: 'طراحی رابط کاربری با Figma', instructor: 'نگار محمدی', level: 'مقدماتی', duration: '۱۸ ساعت', price: '۹۸۰٬۰۰۰', oldPrice: '', rating: '۴.۸', students: '۱٬۳۲۰', icon: '✳', tone: 'from-pink-500 to-rose-500', tag: 'جدید' },
  { id: 3, category: 'هوش مصنوعی', title: 'کاربرد هوش مصنوعی در کار', instructor: 'پارسا نادری', level: 'همه سطوح', duration: '۱۲ ساعت', price: '۷۹۰٬۰۰۰', oldPrice: '۱٬۰۵۰٬۰۰۰', rating: '۵.۰', students: '۹۶۰', icon: '✦', tone: 'from-cyan-500 to-teal-500', tag: 'محبوب' },
  { id: 4, category: 'کسب‌وکار', title: 'بازاریابی دیجیتال کاربردی', instructor: 'سارا کریمی', level: 'متوسط', duration: '۲۴ ساعت', price: '۱٬۱۹۰٬۰۰۰', oldPrice: '', rating: '۴.۷', students: '۱٬۷۱۰', icon: '↗', tone: 'from-amber-500 to-orange-500', tag: '' },
  { id: 5, category: 'برنامه‌نویسی', title: 'جاوااسکریپت از صفر تا پروژه', instructor: 'امیرحسین احمدی', level: 'مقدماتی', duration: '۲۶ ساعت', price: '۱٬۲۵۰٬۰۰۰', oldPrice: '۱٬۶۰۰٬۰۰۰', rating: '۴.۹', students: '۲٬۰۵۰', icon: '{ }', tone: 'from-blue-500 to-indigo-600', tag: 'پیشنهاد ویژه' },
  { id: 6, category: 'طراحی', title: 'اصول طراحی گرافیک', instructor: 'مهسا رستگار', level: 'مقدماتی تا متوسط', duration: '۱۵ ساعت', price: '۸۵۰٬۰۰۰', oldPrice: '', rating: '۴.۸', students: '۸۴۰', icon: '◈', tone: 'from-fuchsia-500 to-purple-600', tag: '' },
]

const academyBrand = { name: 'Ashkan Academy', branding: {} }
let tenantContextReady = false
let tenantMode = false
const escapeHtml = value => String(value ?? '').replace(/[&<>\"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[char]))
const state = { category: 'همه', search: '', dark: false, language: getLocale() }
setLocale(state.language)
const categories = ['همه', 'برنامه‌نویسی', 'طراحی', 'هوش مصنوعی', 'کسب‌وکار']
const icon = (name, cls='') => `<span aria-hidden="true" class="${cls}">${name}</span>`

function courseCard(course) {
  return `
    <article class="course-card card-hover overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
      <div class="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br ${course.tone}">
        <div class="absolute -left-8 -top-10 h-40 w-40 rounded-full border border-white/20"></div>
        <div class="absolute -bottom-16 -right-8 h-48 w-48 rounded-full border border-white/20"></div>
        <span class="relative text-6xl font-black text-white/90">${course.icon}</span>
        ${course.tag ? `<span class="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-800">${course.tag}</span>` : ''}
        <span class="absolute bottom-4 left-4 rounded-full bg-black/20 px-3 py-1 text-xs text-white backdrop-blur">${course.category}</span>
      </div>
      <div class="p-5">
        <div class="mb-3 flex items-center justify-between text-xs text-slate-500"><span>★ ${course.rating} <span class="muted text-slate-400">(${course.students} دانشجو)</span></span><span>${course.duration}</span></div>
        <h3 class="mb-2 text-lg font-extrabold text-slate-900">${course.title}</h3>
        <p class="mb-5 text-sm text-slate-500">مدرس: ${course.instructor} · ${course.level}</p>
        <div class="flex items-center justify-between border-t border-slate-100 pt-4">
          <div><strong class="text-base text-slate-900">${course.price}</strong><span class="mr-1 text-xs text-slate-500">تومان</span>${course.oldPrice ? `<div class="text-xs text-slate-400 line-through">${course.oldPrice} تومان</div>` : ''}</div>
          <a href="#course/${course.id}" class="rounded-xl bg-violet-50 px-4 py-2.5 text-sm font-bold text-violet-700 transition hover:bg-violet-600 hover:text-white">مشاهده دوره</a>
        </div>
      </div>
    </article>`
}


const courseDetails = {
  1: { description: 'از مبانی HTML و CSS تا ساخت رابط‌های مدرن و تعاملی؛ در این مسیر با تمرین‌های پروژه‌محور یک وب‌سایت کامل می‌سازید.', outcomes: ['ساخت صفحات واکنش‌گرا با HTML و CSS', 'تسلط بر مفاهیم پایه JavaScript', 'آشنایی با ابزارهای توسعه و دیباگ', 'ساخت و انتشار یک پروژه نمونه'], lessons: ['شروع مسیر توسعه وب', 'HTML معنایی و ساختار صفحه', 'CSS مدرن و Flexbox', 'طراحی واکنش‌گرا و Grid', 'مبانی JavaScript', 'تعامل با DOM', 'پروژه نهایی و انتشار'] },
  2: { description: 'فرآیند طراحی محصول دیجیتال را از شناخت مسئله تا ساخت نمونه اولیه و تحویل به تیم توسعه یاد بگیرید.', outcomes: ['کار با ابزارها و قابلیت‌های اصلی Figma', 'ساخت وایرفریم و پروتوتایپ', 'طراحی سیستم کامپوننت', 'آماده‌سازی فایل برای توسعه'], lessons: ['مبانی طراحی تجربه کاربری', 'آشنایی با محیط Figma', 'وایرفریم و ساختاردهی', 'رنگ، تایپوگرافی و گرید', 'کامپوننت‌ها و Auto Layout', 'پروتوتایپ تعاملی'] },
  3: { description: 'با مفاهیم هوش مصنوعی و ابزارهای کاربردی آن آشنا شوید و یاد بگیرید چطور از AI برای افزایش بهره‌وری استفاده کنید.', outcomes: ['شناخت کاربردهای هوش مصنوعی مولد', 'نوشتن پرامپت‌های دقیق‌تر', 'استفاده مسئولانه از ابزارهای AI', 'طراحی یک گردش‌کار هوشمند'], lessons: ['مبانی هوش مصنوعی', 'مدل‌های مولد چگونه کار می‌کنند؟', 'مهندسی پرامپت', 'کاربرد AI در تولید محتوا', 'اتوماسیون کارهای روزمره', 'پروژه عملی'] },
  4: { description: 'اصول بازاریابی دیجیتال، شناخت مخاطب و طراحی کمپین‌های مؤثر را با مثال‌های عملی یاد بگیرید.', outcomes: ['شناخت کانال‌های بازاریابی دیجیتال', 'تعریف مخاطب هدف و قیف فروش', 'طراحی کمپین محتوایی', 'تحلیل شاخص‌های عملکرد'], lessons: ['مبانی بازاریابی دیجیتال', 'پرسونای مخاطب', 'بازاریابی محتوا', 'شبکه‌های اجتماعی', 'سئو و تبلیغات', 'تحلیل و بهینه‌سازی'] },
  5: { description: 'JavaScript را از پایه یاد بگیرید و با ساخت چند پروژه کاربردی، مهارت خود را در برنامه‌نویسی سمت کاربر تقویت کنید.', outcomes: ['درک متغیرها، توابع و ساختار داده', 'کار با آرایه‌ها و آبجکت‌ها', 'مدیریت رویدادها و DOM', 'ساخت اپلیکیشن کوچک تعاملی'], lessons: ['شروع JavaScript', 'متغیرها و انواع داده', 'شرط‌ها و حلقه‌ها', 'توابع و Scope', 'آرایه‌ها و آبجکت‌ها', 'DOM و رویدادها', 'پروژه پایانی'] },
  6: { description: 'با اصول ترکیب‌بندی، رنگ، تایپوگرافی و هویت بصری آشنا شوید و نگاه طراحی خود را تقویت کنید.', outcomes: ['درک اصول ترکیب‌بندی', 'انتخاب رنگ و تایپوگرافی مناسب', 'طراحی پوستر و محتوای بصری', 'ارائه یک مجموعه آثار اولیه'], lessons: ['مبانی ارتباط بصری', 'ترکیب‌بندی و تعادل', 'چرخه رنگ', 'تایپوگرافی', 'تصویر و هویت بصری', 'پروژه نهایی'] }
}

function renderShell(content, title=academyBrand.name) {
  setLocale(state.language)
  document.title = `${title} | ${academyBrand.name}`
  document.querySelector('#app').innerHTML = `
    <header class="nav-surface sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur-xl"><div class="container-page flex h-20 items-center justify-between gap-4">
      <a href="#home" class="flex items-center gap-2.5"><span class="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-xl font-black text-white">A</span><strong class="text-lg font-black text-slate-900">${escapeHtml(academyBrand.name)}</strong></a>
      <nav class="hidden items-center gap-6 text-sm font-semibold text-slate-600 sm:flex"><a href="#home">خانه</a><a href="#catalog">همه دوره‌ها</a><a href="#instructors">مدرسین</a></nav>
      <div class="flex items-center gap-2"><button id="locale-toggle" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold" aria-label="تغییر زبان">${state.language.toUpperCase()}</button><button id="theme-toggle" class="grid h-10 w-10 place-items-center rounded-xl border border-slate-200" aria-label="تغییر پوسته">${state.dark?'☀':'☾'}</button><a href="#login" class="rounded-xl bg-violet-600 px-4 py-3 text-xs font-bold text-white">ورود / ثبت‌نام</a></div>
    </div></header>
    <main>${content}</main>
    <footer class="mt-16 bg-[#0b1120] py-8 text-center text-xs text-slate-400">© ${new Date().getFullYear()} ${escapeHtml(academyBrand.name)} · یادگیری برای آینده</footer>
    <div id="toast" class="pointer-events-none fixed bottom-5 left-5 z-[60] translate-y-5 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white opacity-0 shadow-xl transition-all" role="status"></div>`
  document.body.classList.toggle('dark-mode', state.dark)
  document.querySelector('#locale-toggle')?.addEventListener('click', () => { state.language = cycleLocale(state.language); setLocale(state.language); render() })
  document.querySelector('#theme-toggle')?.addEventListener('click', () => { state.dark = !state.dark; render() })
  mountChatbot()
  mountAuthUI()
}

function renderCoursePage(id) {
  const course = courses.find(item => item.id === Number(id))
  if (!course) { renderShell(`<section class="container-page py-24 text-center"><h1 class="text-3xl font-black">دوره پیدا نشد</h1><a class="mt-6 inline-block text-violet-600" href="#catalog">بازگشت به دوره‌ها ←</a></section>`, 'دوره پیدا نشد'); return }
  const detail = courseDetails[course.id] || { description: course.description || 'محتوای این دوره در حال تکمیل است.', outcomes: [], lessons: [] }
  renderShell(`<section class="hero-grid py-14"><div class="container-page"><a href="#catalog" class="text-sm font-bold text-violet-600">← بازگشت به همه دوره‌ها</a><div class="mt-8 grid items-center gap-10 lg:grid-cols-[1.2fr_.8fr]"><div><span class="rounded-full bg-violet-100 px-4 py-2 text-xs font-bold text-violet-700">${course.category}</span><h1 class="mt-6 text-3xl font-black leading-relaxed text-slate-900 sm:text-5xl">${course.title}</h1><p class="muted mt-5 max-w-2xl text-base leading-8 text-slate-500">${detail.description}</p><div class="mt-7 flex flex-wrap gap-5 text-sm text-slate-500"><span>★ ${course.rating} امتیاز</span><span>◷ ${course.duration}</span><span>♙ ${course.students} دانشجو</span></div><p class="mt-5 text-sm text-slate-600">مدرس: <strong>${course.instructor}</strong></p></div><div class="rounded-[2rem] bg-gradient-to-br ${course.tone} p-10 text-center shadow-xl"><div class="text-8xl font-black text-white/90">${course.icon}</div><p class="mt-5 text-sm font-bold text-white">${course.category} · ${course.level}</p></div></div></div></section>
  <section class="container-page grid gap-10 py-14 lg:grid-cols-[1fr_340px]"><div><div class="surface rounded-3xl border border-slate-100 bg-white p-7"><h2 class="text-2xl font-black text-slate-900">در این دوره چه یاد می‌گیرید؟</h2><div class="mt-6 grid gap-4 sm:grid-cols-2">${detail.outcomes.map(item=>`<div class="flex gap-3 text-sm leading-7 text-slate-600"><span class="text-emerald-500">✓</span>${item}</div>`).join('')}</div></div><div class="surface mt-7 rounded-3xl border border-slate-100 bg-white p-7"><h2 class="text-2xl font-black text-slate-900">سرفصل‌های دوره</h2><div class="mt-5 divide-y divide-slate-100">${detail.lessons.map((lesson,index)=>`<div class="flex items-center justify-between gap-4 py-4 text-sm"><span class="font-semibold text-slate-700">${String(index+1).padStart(2,'0')} · ${lesson}</span><span class="text-xs text-slate-400">درس ${index+1}</span></div>`).join('')}</div></div><div class="surface mt-7 rounded-3xl border border-slate-100 bg-white p-7"><h2 class="text-xl font-black text-slate-900">مدرس دوره</h2><p class="mt-3 text-sm text-slate-600">${course.instructor}</p><p class="mt-2 text-sm leading-7 text-slate-500">مدرس متخصص با تمرکز بر آموزش کاربردی و انتقال تجربه‌های پروژه‌محور.</p></div></div>
  <aside class="h-fit rounded-3xl border border-slate-100 bg-white p-6 shadow-xl shadow-slate-200/50"><div class="text-sm text-slate-500">قیمت دوره</div><div class="mt-2 text-3xl font-black text-slate-900">${course.price}<span class="mr-1 text-xs font-medium">تومان</span></div>${course.oldPrice?`<p class="mt-1 text-sm text-slate-400 line-through">${course.oldPrice} تومان</p>`:''}<label class="mt-5 grid gap-2 text-sm font-bold text-slate-700">کد تخفیف (اختیاری)<input id="checkout-coupon" maxlength="40" class="input-field rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-normal outline-none focus:border-violet-400" placeholder="مثلاً WINTER20"></label><button id="enroll-course" class="mt-4 w-full rounded-xl bg-violet-600 px-5 py-4 text-sm font-extrabold text-white hover:bg-violet-700">ثبت سفارش و ادامه</button><p id="checkout-message" class="mt-3 text-center text-xs leading-6 text-slate-500" role="status">پرداخت از طریق درگاه پیکربندی‌شده انجام می‌شود؛ در حالت بدون درگاه، سفارش برای تأیید مدیر ثبت خواهد شد.</p><div class="mt-6 grid gap-3 border-t border-slate-100 pt-5 text-sm text-slate-600"><span>✓ دسترسی آنلاین</span><span>✓ محتوای پروژه‌محور</span><span>✓ مناسب ${course.level}</span><span>✓ مدت آموزش ${course.duration}</span></div></aside></section>`, course.title)
  document.querySelector('#enroll-course').addEventListener('click', async () => {
    const button = document.querySelector('#enroll-course')
    const message = document.querySelector('#checkout-message')
    const couponCode = document.querySelector('#checkout-coupon').value.trim()
    button.disabled = true
    button.textContent = 'در حال ثبت سفارش…'
    message.textContent = ''
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: course.id, couponCode }),
      })
      const result = await response.json().catch(() => ({}))
      if (response.status === 401) { location.hash = '#login'; return }
      if (!response.ok) throw new Error(result.error || 'ثبت سفارش انجام نشد.')
      if (result.payment?.checkoutUrl) {
        message.textContent = 'در حال انتقال امن به صفحه پرداخت…'
        window.location.assign(result.payment.checkoutUrl)
        return
      }
      if (result.order.status === 'paid') {
        message.textContent = 'سفارش رایگان/تخفیف‌خورده ثبت شد و دسترسی دوره فعال است.'
        toast('ثبت‌نام با موفقیت انجام شد.')
      } else {
        message.textContent = `سفارش ${result.order.order_number} با مبلغ ${new Intl.NumberFormat('fa-IR').format(result.order.total)} تومان ثبت شد. ${result.payment.message}`
        toast('سفارش ثبت شد؛ پرداخت هنوز تأیید نشده است.')
      }
    } catch (error) {
      message.textContent = error.message
    } finally {
      button.disabled = false
      button.textContent = 'ثبت سفارش و ادامه'
    }
  })
}

function renderCatalog() {
  const categoryOptions = ['همه', ...new Set(courses.map(c=>c.category))]
  renderShell(`<section class="container-page py-14"><span class="text-xs font-extrabold tracking-widest text-violet-600">EXPLORE COURSES</span><h1 class="mt-3 text-4xl font-black text-slate-900">کشف مسیر یادگیری</h1><p class="muted mt-3 text-sm text-slate-500">دوره مناسب هدف خودت را پیدا کن.</p><div class="surface mt-8 grid gap-3 rounded-3xl border border-slate-100 bg-white p-5 md:grid-cols-[1fr_220px_220px]"><input id="catalog-search" class="input-field rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-violet-400" placeholder="نام دوره، مدرس یا مهارت..."><select id="catalog-category" class="input-field rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">${categoryOptions.map(c=>`<option>${c}</option>`).join('')}</select><select id="catalog-level" class="input-field rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"><option value="همه">همه سطوح</option><option>مقدماتی</option><option>متوسط</option><option>پیشرفته</option></select></div><div class="mt-8 flex items-center justify-between"><p id="catalog-count" class="text-sm text-slate-500"></p><a href="#home" class="text-sm font-bold text-violet-600">صفحه اصلی</a></div><div id="catalog-grid" class="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"></div><p id="catalog-empty" class="hidden py-12 text-center text-sm text-slate-500">نتیجه‌ای پیدا نشد. فیلترها را تغییر دهید.</p></section>`, 'همه دوره‌ها')
  const update=()=>{const q=document.querySelector('#catalog-search').value.toLowerCase();const cat=document.querySelector('#catalog-category').value;const level=document.querySelector('#catalog-level').value;const found=courses.filter(c=>(cat==='همه'||c.category===cat)&&(level==='همه'||c.level.includes(level)||c.level==='مقدماتی تا پیشرفته')&&(c.title+c.instructor+c.category).toLowerCase().includes(q));document.querySelector('#catalog-grid').innerHTML=found.map(courseCard).join('');document.querySelector('#catalog-count').textContent=`${found.length} دوره پیدا شد`;document.querySelector('#catalog-empty').classList.toggle('hidden',found.length>0)}
  ['catalog-search','catalog-category','catalog-level'].forEach(id=>document.querySelector('#'+id).addEventListener('input',update));update()
}

function renderAuth(mode='login') {
  const register=mode==='register'
  renderShell(`<section class="hero-grid min-h-[72vh] py-12"><div class="container-page grid items-center gap-12 lg:grid-cols-2"><div class="hidden lg:block"><span class="text-xs font-extrabold tracking-widest text-violet-600">YOUR NEXT CHAPTER STARTS HERE</span><h1 class="mt-5 text-5xl font-black leading-relaxed text-slate-900">هر قدمی که یاد می‌گیری،<br><span class="gradient-text">به آینده نزدیک‌تری.</span></h1><p class="mt-5 max-w-lg text-base leading-8 text-slate-500">به جمع یادگیرندگان ${escapeHtml(academyBrand.name)} بپیوند و مسیر رشد خودت را آغاز کن.</p><div class="mt-8 flex gap-3 text-sm text-slate-500"><span>✓ مسیرهای یادگیری</span><span>✓ دوره‌های کاربردی</span></div></div><div class="surface mx-auto w-full max-w-md rounded-[2rem] border border-slate-100 bg-white p-7 shadow-2xl shadow-violet-100/70 sm:p-9"><a href="#home" class="text-sm font-bold text-violet-600">← بازگشت به خانه</a><h2 class="mt-7 text-2xl font-black text-slate-900">${register?'ساخت حساب کاربری':'خوش برگشتی!'}</h2><p class="mt-2 text-sm text-slate-500">${register?'برای شروع یادگیری، حساب خود را بساز.':'برای ادامه مسیر یادگیری وارد حساب خود شو.'}</p><form id="auth-form" class="mt-7 grid gap-4" novalidate>${register?`<label class="grid gap-2 text-sm font-bold text-slate-700">نام و نام خانوادگی<input name="name" required minlength="3" class="input-field rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-normal outline-none focus:border-violet-400" placeholder="نام شما"></label>`:''}<label class="grid gap-2 text-sm font-bold text-slate-700">ایمیل<input name="email" type="email" required class="input-field rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-normal outline-none focus:border-violet-400" placeholder="name@example.com"></label><label class="grid gap-2 text-sm font-bold text-slate-700">رمز عبور<input name="password" type="password" required minlength="10" maxlength="128" class="input-field rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-normal outline-none focus:border-violet-400" placeholder="حداقل ۱۰ نویسه"></label>${register?`<label class="flex items-start gap-2 text-xs leading-6 text-slate-500"><input name="terms" type="checkbox" required class="mt-1 accent-violet-600">با قوانین و شرایط استفاده موافقم.</label>`:''}<p id="auth-error" class="min-h-5 text-xs text-rose-600" role="alert"></p><button class="rounded-xl bg-violet-600 px-5 py-4 text-sm font-extrabold text-white hover:bg-violet-700" type="submit">${register?'ایجاد حساب':'ورود به حساب'}</button></form><p class="mt-6 text-center text-sm text-slate-500">${register?'قبلاً حساب ساخته‌ای؟':'حساب کاربری نداری؟'} <a class="font-extrabold text-violet-600" href="#${register?'login':'register'}">${register?'وارد شو':'ثبت‌نام کن'}</a></p><p class="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">اطلاعات حساب شما به‌صورت امن به سرور ارسال می‌شود. رمز عبور به شکل هش‌شده ذخیره خواهد شد.</p></div></div></section>`,register?'ثبت‌نام':'ورود')
  document.querySelector('#auth-form').addEventListener('submit', async e => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const error = document.querySelector('#auth-error')
    const submit = form.querySelector('button[type="submit"]')
    if (!form.reportValidity()) return
    if (register && !data.get('terms')) { error.textContent = 'برای ادامه، پذیرش قوانین الزامی است.'; return }
    const payload = { email: data.get('email'), password: data.get('password') }
    if (register) payload.name = data.get('name')
    submit.disabled = true
    submit.textContent = 'لطفاً صبر کنید…'
    error.textContent = ''
    try {
      const response = await fetch(`/api/auth/${register ? 'register' : 'login'}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || `ورود یا ثبت‌نام انجام نشد (HTTP ${response.status}).`)
      location.hash = '#home'
    } catch (err) {
      error.textContent = err instanceof TypeError ? 'ارتباط با سرور برقرار نشد. سرور Backend را با دستور npm run dev اجرا کنید.' : err.message
    } finally {
      submit.disabled = false
      submit.textContent = register ? 'ایجاد حساب' : 'ورود به حساب'
    }
  })
}

function render() {
  if (!tenantContextReady) return
  setLocale(state.language)
  const route = location.hash || '#home'
  if (route === '#dashboard') { renderDashboard(); return }
  if (route.startsWith('#course/')) { renderCoursePage(route.split('/')[1]); return }
  if (route === '#catalog') { renderCatalog(); return }
  if (route === '#login' || route === '#register') { renderAuth(route.slice(1)); return }
  const visibleCourses = courses.filter(c => (state.category === 'همه' || c.category === state.category) && (c.title + c.instructor + c.category).toLowerCase().includes(state.search.toLowerCase()))
  setLocale(state.language)
  document.body.classList.toggle('dark-mode', state.dark)
  document.querySelector('#app').innerHTML = `
  <header class="nav-surface sticky top-0 z-50 border-b border-slate-100 bg-white/85 backdrop-blur-xl">
    <div class="container-page flex h-20 items-center justify-between gap-5">
      <a href="#" class="flex shrink-0 items-center gap-2.5" aria-label="${escapeHtml(academyBrand.name)} home">
        <span class="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-xl font-black text-white shadow-lg shadow-violet-200">A</span>
        <span class="leading-tight"><strong class="block text-lg font-black text-slate-900">${escapeHtml(academyBrand.name)}</strong><small class="text-[10px] font-semibold tracking-[.18em] text-slate-400">LEARN · GROW · ACHIEVE</small></span>
      </a>
      <nav class="hidden items-center gap-8 text-sm font-semibold text-slate-600 lg:flex">
        <a class="transition hover:text-violet-600" href="#home">خانه</a><a class="transition hover:text-violet-600" href="#catalog">دوره‌ها</a><a class="transition hover:text-violet-600" href="#instructors">مدرسین</a><a class="transition hover:text-violet-600" href="#about">درباره ما</a><a class="transition hover:text-violet-600" href="#contact">تماس با ما</a>
      </nav>
      <div class="hidden items-center gap-3 sm:flex">
        <button id="theme-toggle" class="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-lg text-slate-600 hover:bg-slate-50" aria-label="تغییر پوسته">${state.dark ? '☀' : '☾'}</button>
        <button id="locale-toggle" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100" aria-label="تغییر زبان">${state.language.toUpperCase()}</button>
        <a href="#login" class="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700">ورود</a>
        <a href="#catalog" class="rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700">شروع یادگیری <span class="mr-1">←</span></a>
      </div>
      <button id="menu-toggle" class="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 text-xl text-slate-700 lg:hidden" aria-label="باز کردن منو" aria-expanded="false">☰</button>
    </div>
    <nav id="mobile-menu" class="hidden border-t border-slate-100 bg-white px-5 py-4 lg:hidden">
      <div class="container-page grid gap-4 text-sm font-semibold text-slate-700"><a href="#home">خانه</a><a href="#courses">دوره‌ها</a><a href="#instructors">مدرسین</a><a href="#about">درباره ما</a><a href="#contact">تماس با ما</a><a href="#courses" class="font-bold text-violet-600">شروع یادگیری ←</a></div>
    </nav>
  </header>

  <main>
    <section id="home" class="hero-grid overflow-hidden">
      <div class="container-page grid min-h-[620px] items-center gap-12 py-16 lg:grid-cols-[1.08fr_.92fr] lg:py-20">
        <div class="reveal">
          <div class="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/80 px-4 py-2 text-xs font-bold text-violet-700 shadow-sm"><span class="h-2 w-2 rounded-full bg-emerald-400"></span> آینده‌ات را با یادگیری بساز</div>
          <h1 class="max-w-2xl text-4xl font-black leading-[1.45] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.65rem]">مهارت‌های تازه یاد بگیر،<br><span class="gradient-text">آینده‌ات را بساز.</span></h1>
          <p class="muted mt-6 max-w-xl text-base leading-8 text-slate-500 sm:text-lg">با دوره‌های کاربردی، مدرسین باتجربه و مسیرهای یادگیری هدفمند، قدم بعدی حرفه‌ای خودت را محکم بردار.</p>
          <div class="mt-9 flex flex-wrap items-center gap-3"><a href="#courses" class="rounded-2xl bg-violet-600 px-7 py-4 text-sm font-extrabold text-white shadow-xl shadow-violet-200 transition hover:-translate-y-1 hover:bg-violet-700">مشاهده دوره‌ها <span class="mr-2">←</span></a><a href="#about" class="rounded-2xl border border-slate-200 bg-white px-7 py-4 text-sm font-bold text-slate-700 transition hover:border-violet-200 hover:text-violet-700">بیشتر درباره ما</a></div>
          <div class="mt-12 flex flex-wrap gap-8 border-t border-slate-200/70 pt-7">
            <div><strong class="block text-2xl font-black text-slate-900">۱۲ هزار+</strong><span class="text-xs text-slate-500">دانشجوی فعال</span></div><div><strong class="block text-2xl font-black text-slate-900">۸۵+</strong><span class="text-xs text-slate-500">دوره تخصصی</span></div><div><strong class="block text-2xl font-black text-slate-900">۴۰+</strong><span class="text-xs text-slate-500">مدرس حرفه‌ای</span></div>
          </div>
        </div>
        <div class="relative mx-auto w-full max-w-[510px] reveal">
          <div class="absolute -inset-5 rounded-[3rem] bg-gradient-to-br from-violet-200/70 to-teal-100/70 blur-2xl"></div>
          <div class="glass relative rounded-[2.3rem] border border-white p-5 shadow-2xl shadow-indigo-200/50 sm:p-7">
            <div class="mb-6 flex items-center justify-between"><div><p class="text-xs font-semibold text-slate-400">داشبورد یادگیری</p><h3 class="mt-1 text-lg font-black text-slate-900">به مسیرت ادامه بده!</h3></div><span class="grid h-11 w-11 place-items-center rounded-2xl bg-violet-100 text-xl">✦</span></div>
            <div class="rounded-2xl bg-gradient-to-br from-[#171b36] to-[#393078] p-6 text-white"><div class="flex items-center justify-between"><span class="rounded-full bg-white/15 px-3 py-1 text-[10px]">دوره منتخب</span><span class="text-xs text-violet-200">۷۵٪ تکمیل شده</span></div><h4 class="mt-8 text-xl font-extrabold">توسعه‌دهنده وب شو</h4><p class="mt-2 text-xs text-violet-200">فصل چهارم · طراحی رابط کاربری</p><div class="mt-6 h-2 overflow-hidden rounded-full bg-white/20"><div class="h-full w-3/4 rounded-full bg-teal-300"></div></div><div class="mt-3 flex justify-between text-[10px] text-violet-200"><span>۱۸ درس از ۲۴ درس</span><span>ادامه مسیر ←</span></div></div>
            <div class="mt-5 grid grid-cols-2 gap-3"><div class="rounded-2xl bg-violet-50 p-4"><span class="text-xl">◷</span><strong class="mt-2 block text-xl text-slate-900">۲۴ ساعت</strong><span class="text-xs text-slate-500">زمان یادگیری</span></div><div class="rounded-2xl bg-teal-50 p-4"><span class="text-xl">♧</span><strong class="mt-2 block text-xl text-slate-900">۶ گواهی</strong><span class="text-xs text-slate-500">دستاوردها</span></div></div>
          </div>
          <div class="absolute -right-5 top-20 hidden rounded-2xl bg-white p-4 shadow-xl sm:block"><div class="flex items-center gap-2"><span class="text-2xl">⭐</span><div><strong class="block text-sm text-slate-900">۴.۹ از ۵</strong><span class="text-[10px] text-slate-400">رضایت دانشجویان</span></div></div></div>
          <div class="absolute -bottom-5 -left-3 hidden rounded-2xl bg-white px-4 py-3 shadow-xl sm:block"><span class="text-xs font-bold text-slate-700">🚀 هر روز یک قدم جلوتر</span></div>
        </div>
      </div>
    </section>

    <section class="soft-bg border-y border-slate-100 bg-white py-8">
      <div class="container-page flex flex-wrap items-center justify-center gap-x-12 gap-y-5 text-sm font-bold text-slate-400 sm:justify-between"><span>یادگیری هدفمند</span><span>● مدرسین متخصص</span><span>◆ پروژه‌های واقعی</span><span>✦ پشتیبانی آموزشی</span><span>✓ گواهی پایان دوره</span></div>
    </section>

    <section id="courses" class="container-page py-24">
      <div class="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><span class="text-xs font-extrabold tracking-widest text-violet-600">LEARN SOMETHING NEW</span><h2 class="mt-3 text-3xl font-black text-slate-900 sm:text-4xl">دوره‌های <span class="gradient-text">محبوب</span></h2><p class="muted mt-3 text-sm text-slate-500">برای رشد حرفه‌ای، از همین‌جا شروع کن.</p></div><div class="relative w-full md:max-w-xs"><input id="course-search" class="input-field w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100" placeholder="جستجوی دوره..." aria-label="جستجوی دوره"><span class="absolute right-4 top-3 text-slate-400">⌕</span></div></div>
      <div id="category-filters" class="mb-8 flex flex-wrap gap-2">${categories.map(c => `<button data-category="${c}" class="filter-btn rounded-full border px-5 py-2.5 text-xs font-bold transition ${state.category === c ? 'border-violet-600 bg-violet-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-600'}">${c}</button>`).join('')}</div>
      <div id="course-grid" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">${visibleCourses.map(courseCard).join('')}</div>
      <p id="empty-state" class="${visibleCourses.length ? 'hidden' : ''} py-12 text-center text-sm text-slate-500">دوره‌ای با این مشخصات پیدا نشد.</p>
      <div class="mt-10 text-center"><button id="all-courses" class="rounded-xl border border-violet-200 px-6 py-3 text-sm font-bold text-violet-700 transition hover:bg-violet-50">مشاهده همه دوره‌ها</button></div>
    </section>

    <section id="about" class="soft-bg bg-slate-900 py-20 text-white">
      <div class="container-page grid gap-12 lg:grid-cols-2 lg:items-center"><div><span class="text-xs font-bold tracking-widest text-teal-300">WHY ASHKAN ACADEMY</span><h2 class="mt-4 text-3xl font-black leading-relaxed sm:text-4xl">یادگیری فقط دیدن ویدئو نیست؛<br><span class="text-violet-300">ساختن توانایی‌های واقعی است.</span></h2><p class="mt-5 max-w-xl text-sm leading-8 text-slate-300">ما در آکادمی اشکان تلاش می‌کنیم مسیر یادگیری را ساده، کاربردی و الهام‌بخش کنیم. محتوای به‌روز، تمرین‌های پروژه‌محور و راهنمایی مدرسین به تو کمک می‌کند آموخته‌هایت را به مهارت تبدیل کنی.</p><a href="#courses" class="mt-8 inline-flex rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-slate-900 transition hover:bg-violet-100">مسیر یادگیری من ←</a></div><div class="grid grid-cols-2 gap-4"><div class="rounded-3xl border border-white/10 bg-white/5 p-7"><span class="text-3xl">◎</span><strong class="mt-5 block text-3xl font-black">۱۰۰٪</strong><p class="mt-2 text-xs text-slate-300">یادگیری آنلاین و منعطف</p></div><div class="mt-8 rounded-3xl border border-white/10 bg-white/5 p-7"><span class="text-3xl">✦</span><strong class="mt-5 block text-3xl font-black">پروژه‌محور</strong><p class="mt-2 text-xs text-slate-300">تمرین با مثال‌های واقعی</p></div><div class="-mt-8 rounded-3xl border border-white/10 bg-white/5 p-7"><span class="text-3xl">♧</span><strong class="mt-5 block text-3xl font-black">همراه تو</strong><p class="mt-2 text-xs text-slate-300">پشتیبانی در مسیر یادگیری</p></div><div class="rounded-3xl border border-white/10 bg-white/5 p-7"><span class="text-3xl">↗</span><strong class="mt-5 block text-3xl font-black">رشد واقعی</strong><p class="mt-2 text-xs text-slate-300">تمرکز بر مهارت‌های بازار کار</p></div></div></div>
    </section>

    <section id="instructors" class="container-page py-24"><div class="mb-10 text-center"><span class="text-xs font-extrabold tracking-widest text-violet-600">MEET THE EXPERTS</span><h2 class="mt-3 text-3xl font-black text-slate-900 sm:text-4xl">با مدرسین ما آشنا شو</h2><p class="muted mt-3 text-sm text-slate-500">تجربه را از کسانی یاد بگیر که در مسیرش قدم برداشته‌اند.</p></div><div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      ${[['آرمان رضایی','توسعه‌دهنده ارشد وب','AR','from-violet-500 to-indigo-600'],['نگار محمدی','طراح محصول و UI/UX','NM','from-pink-500 to-rose-500'],['پارسا نادری','متخصص هوش مصنوعی','PN','from-cyan-500 to-teal-500'],['سارا کریمی','مشاور بازاریابی دیجیتال','SK','from-amber-500 to-orange-500']].map(([n,r,i,t])=>`<article class="surface card-hover rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-sm"><div class="mx-auto grid h-24 w-24 place-items-center rounded-[2rem] bg-gradient-to-br ${t} text-2xl font-black text-white shadow-lg">${i}</div><h3 class="mt-5 font-extrabold text-slate-900">${n}</h3><p class="mt-2 text-xs text-slate-500">${r}</p><div class="mt-4 text-sm tracking-widest text-amber-400">★★★★★</div></article>`).join('')}
    </div></section>

    <section class="soft-bg bg-violet-50/70 py-20"><div class="container-page"><div class="mb-10 text-center"><span class="text-xs font-extrabold tracking-widest text-violet-600">STUDENT STORIES</span><h2 class="mt-3 text-3xl font-black text-slate-900">دانشجویان چه می‌گویند؟</h2></div><div class="grid gap-5 md:grid-cols-3">${[['«مسیر آموزش کاملاً منظم بود و بالاخره توانستم اولین پروژه واقعی خودم را انجام بدهم.»','مریم احمدی','دانشجوی توسعه وب'],['«کیفیت تدریس و تمرین‌ها عالی بود. مطالب پیچیده خیلی ساده و کاربردی توضیح داده می‌شد.»','علی موسوی','دانشجوی طراحی UI/UX'],['«انعطاف زمانی دوره‌ها کمک کرد کنار کارم مهارت جدید یاد بگیرم و پیشرفت کنم.»','ندا رضایی','دانشجوی بازاریابی']].map(([q,n,r])=>`<article class="surface rounded-3xl border border-violet-100 bg-white p-7"><div class="text-xl tracking-widest text-amber-400">★★★★★</div><p class="mt-5 text-sm leading-8 text-slate-600">${q}</p><div class="mt-6 border-t border-slate-100 pt-5"><strong class="block text-sm text-slate-900">${n}</strong><span class="mt-1 block text-xs text-slate-400">${r}</span></div></article>`).join('')}</div></div></section>

    <section id="contact" class="container-page py-24"><div class="grid gap-12 lg:grid-cols-2"><div><span class="text-xs font-extrabold tracking-widest text-violet-600">STAY IN THE LOOP</span><h2 class="mt-3 text-3xl font-black text-slate-900 sm:text-4xl">یادگیری را متوقف نکن.</h2><p class="muted mt-4 max-w-md text-sm leading-8 text-slate-500">برای اطلاع از دوره‌های تازه، محتوای آموزشی و پیشنهادهای ویژه در خبرنامه ما عضو شو.</p><div class="mt-8 flex items-center gap-3 text-sm text-slate-500"><span class="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-700">✉</span> هرگز ایمیل‌های غیرضروری ارسال نمی‌کنیم.</div></div><form id="newsletter-form" class="surface rounded-3xl border border-slate-100 bg-white p-7 shadow-xl shadow-slate-200/50"><label for="email" class="mb-3 block text-sm font-extrabold text-slate-800">عضویت در خبرنامه</label><div class="flex flex-col gap-3 sm:flex-row"><input id="email" type="email" required class="input-field min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100" placeholder="ایمیل خود را وارد کنید"><button class="rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-violet-700" type="submit">عضویت</button></div><p id="form-message" class="mt-3 min-h-5 text-xs text-emerald-600" role="status"></p><p class="mt-4 text-[11px] leading-6 text-slate-400">با عضویت، با دریافت ایمیل‌های آموزشی و اطلاع‌رسانی موافقت می‌کنی.</p></form></div></section>
  </main>

  <footer class="border-t border-slate-800 bg-[#0b1120] py-12 text-white"><div class="container-page"><div class="grid gap-10 md:grid-cols-4"><div class="md:col-span-2"><div class="text-xl font-black">${escapeHtml(academyBrand.name)}</div><p class="mt-4 max-w-sm text-sm leading-7 text-slate-400">یادگیری هدفمند برای ساختن آینده‌ای بهتر. مهارت‌های کاربردی را با ما تجربه کن.</p></div><div><h3 class="font-bold">دسترسی سریع</h3><div class="mt-4 grid gap-3 text-sm text-slate-400"><a href="#courses" class="hover:text-white">دوره‌ها</a><a href="#instructors" class="hover:text-white">مدرسین</a><a href="#about" class="hover:text-white">درباره ما</a></div></div><div><h3 class="font-bold">ارتباط با ما</h3><div class="mt-4 grid gap-3 text-sm text-slate-400"><a href="mailto:hello@ashkanacademy.example" class="hover:text-white">hello@ashkanacademy.example</a><span>شنبه تا پنجشنبه · ۹ تا ۱۷</span></div></div></div><div class="mt-10 border-t border-white/10 pt-6 text-center text-xs text-slate-500">© ${new Date().getFullYear()} ${escapeHtml(academyBrand.name)}. تمام حقوق محفوظ است.</div></div></footer>

  <div id="toast" class="pointer-events-none fixed bottom-5 left-5 z-[60] translate-y-5 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white opacity-0 shadow-xl transition-all" role="status"></div>
  `

  bindEvents()
  mountChatbot()
  mountAuthUI()
}

function toast(message) {
  const el = document.querySelector('#toast')
  el.textContent = message
  el.classList.remove('translate-y-5', 'opacity-0')
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => el.classList.add('translate-y-5', 'opacity-0'), 2600)
}

function bindEvents() {
  document.querySelector('#menu-toggle').addEventListener('click', e => {
    const menu = document.querySelector('#mobile-menu')
    const open = menu.classList.toggle('hidden') === false
    e.currentTarget.setAttribute('aria-expanded', String(open))
    e.currentTarget.textContent = open ? '×' : '☰'
  })
  document.querySelectorAll('#mobile-menu a').forEach(a => a.addEventListener('click', () => document.querySelector('#mobile-menu').classList.add('hidden')))
  document.querySelector('#theme-toggle')?.addEventListener('click', () => { state.dark = !state.dark; render() })
  document.querySelector('#locale-toggle')?.addEventListener('click', () => { state.language = cycleLocale(state.language); setLocale(state.language); render() })
  document.querySelectorAll('[data-category]').forEach(btn => btn.addEventListener('click', () => {
    state.category = btn.dataset.category
    document.querySelectorAll('[data-category]').forEach(b => b.className = `filter-btn rounded-full border px-5 py-2.5 text-xs font-bold transition ${b.dataset.category === state.category ? 'border-violet-600 bg-violet-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-600'}`)
    updateCourses()
  }))
  document.querySelector('#course-search').addEventListener('input', e => { state.search = e.target.value; updateCourses() })
  document.querySelector('#course-grid').addEventListener('click', e => { const link = e.target.closest('a[href^="#course/"]'); if (link) window.scrollTo({top:0,behavior:'smooth'}) })
  document.querySelector('#all-courses').addEventListener('click', () => { state.category = 'همه'; state.search = ''; document.querySelector('#course-search').value = ''; document.querySelector('[data-category="همه"]').click() })
  document.querySelector('#newsletter-form').addEventListener('submit', e => {
    e.preventDefault()
    const email = document.querySelector('#email')
    document.querySelector('#form-message').textContent = 'در نسخه نمایشی، فرم با موفقیت اعتبارسنجی شد. اتصال سرویس خبرنامه در مرحله بعد انجام می‌شود.'
    email.value = ''
  })
}

function updateCourses() {
  const visible = courses.filter(c => (state.category === 'همه' || c.category === state.category) && (c.title + c.instructor + c.category).toLowerCase().includes(state.search.toLowerCase()))
  document.querySelector('#course-grid').innerHTML = visible.map(courseCard).join('')
  document.querySelector('#empty-state').classList.toggle('hidden', visible.length > 0)
}

async function handlePaymentReturn() {
  const params = new URLSearchParams(window.location.search)
  const status = params.get('payment')
  const orderNumber = params.get('order')
  if (!status || !orderNumber) return
  if (status === 'cancelled') {
    toast('پرداخت لغو شد؛ سفارش در صورت عدم پرداخت فعال نمی‌شود.')
  } else if (status === 'success') {
    try {
      const response = await fetch(`/api/me/orders/${encodeURIComponent(orderNumber)}`, { credentials: 'include' })
      const data = await response.json().catch(() => ({}))
      if (response.ok && data.order?.status === 'paid') toast('پرداخت تأیید شد و دسترسی دوره فعال است.')
      else if (response.ok) toast('بازگشت از درگاه انجام شد؛ تأیید نهایی پرداخت در حال دریافت است.')
      else toast('برای بررسی وضعیت سفارش وارد حساب کاربری شوید.')
    } catch {
      toast('بازگشت از درگاه انجام شد؛ وضعیت سفارش را در داشبورد بررسی کنید.')
    }
  }
  params.delete('payment')
  params.delete('order')
  const query = params.toString()
  window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
}

window.addEventListener('hashchange', render)
document.querySelector('#app').innerHTML = '<div class="container-page py-24 text-center text-sm text-slate-500">در حال بارگذاری آکادمی…</div>'
fetch('/api/public/tenant').then(response => response.ok ? response.json() : null).then(async result => {
  if (result?.academy) {
    tenantMode = true
    academyBrand.name = result.academy.branding?.name || result.academy.name || academyBrand.name
    academyBrand.branding = result.academy.branding || {}
    const primary = academyBrand.branding.primaryColor
    const accent = academyBrand.branding.accentColor
    if (primary) { document.documentElement.style.setProperty('--academy-primary', primary); document.documentElement.style.setProperty('--color-violet-600', primary) }
    if (accent) { document.documentElement.style.setProperty('--academy-accent', accent); document.documentElement.style.setProperty('--color-indigo-600', accent) }
    if (result.academy.default_locale && ['fa','en','de'].includes(result.academy.default_locale)) {
      state.language = result.academy.default_locale
      setLocale(state.language)
    }
  }
  try {
    const response = await fetch('/api/courses')
    const payload = response.ok ? await response.json() : null
    if (Array.isArray(payload?.courses) && (payload.courses.length > 0 || tenantMode)) {
      const tones = ['from-violet-500 to-indigo-600','from-cyan-500 to-teal-500','from-amber-500 to-orange-500','from-pink-500 to-rose-500']
      courses = payload.courses.map((course,index) => ({
        id:course.id,category:course.category,title:course.title,instructor:course.instructorName||'تیم آموزشی',
        level:course.level||'همه سطوح',duration:`${course.durationHours||0} ساعت`,
        price:new Intl.NumberFormat(state.language==='fa'?'fa-IR':state.language==='de'?'de-DE':'en-GB').format(course.price||0),
        oldPrice:'',rating:'—',students:'—',icon:'✦',tone:tones[index%tones.length],tag:'',description:course.description||'',
      }))
    }
  } catch { if (tenantMode) courses = [] }
  tenantContextReady = true
  render()
}).catch(error => {
  // Keep the built-in catalogue available when the API is temporarily offline.
  console.warn('Academy API is unavailable; using the local demo catalogue.', error)
  tenantMode = false
  tenantContextReady = true
  render()
})
handlePaymentReturn()


// Stage 12: installable PWA shell. API requests are intentionally never cached.
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  window.__aaInstallPrompt = event
  window.dispatchEvent(new Event('aa-pwa-install-ready'))
})

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(error => console.warn('PWA service worker registration failed:', error)));
}
