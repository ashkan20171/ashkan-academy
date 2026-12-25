const faqs = [
  { keys: ['ثبت نام', 'ثبت‌نام', 'عضویت', 'حساب کاربری', 'ورود'], answer: 'برای ساخت حساب، از گزینه «ورود / ثبت‌نام» استفاده کنید. فرم فعلی رابط کاربری و اعتبارسنجی اولیه دارد؛ احراز هویت واقعی هنوز به بک‌اند کاربران متصل نشده است.' },
  { keys: ['پرداخت', 'قیمت', 'خرید', 'هزینه'], answer: 'قیمت‌های نمایش‌داده‌شده در این نسخه نمونه هستند. درگاه پرداخت و ثبت سفارش واقعی هنوز فعال نشده‌اند؛ پیش از خرید واقعی باید بک‌اند سفارش و پرداخت پیاده‌سازی شود.' },
  { keys: ['گواهی', 'مدرک', 'certificate'], answer: 'گواهی پایان دوره در نقشه راه آکادمی قرار دارد، اما صدور و اعتبارسنجی گواهینامه هنوز در این نسخه فعال نیست.' },
  { keys: ['مدرس', 'استاد', 'instructor'], answer: 'در صفحه اصلی بخش مدرسین را می‌بینید. اطلاعات فعلی نمونه نمایشی هستند و در مراحل بعدی به پروفایل‌های واقعی مدرسین متصل خواهند شد.' },
  { keys: ['دوره', 'آموزش', 'کلاس', 'course'], answer: 'از بخش «همه دوره‌ها» می‌توانید دوره‌ها را بر اساس عنوان، مدرس، دسته‌بندی و سطح جستجو کنید. برای مشاهده سرفصل‌ها روی «مشاهده دوره» بزنید.' },
  { keys: ['پشتیبانی', 'تماس', 'ارتباط'], answer: 'برای پشتیبانی انسانی، در حال حاضر از فرم تماس یا ایمیل hello@ashkanacademy.example استفاده کنید. نشانی ایمیل فعلی نمونه است و باید با ایمیل واقعی آکادمی جایگزین شود.' },
  { keys: ['هوش مصنوعی', 'چت بات', 'چت‌بات', 'ai'], answer: 'من دستیار آموزشی Ashkan Academy هستم. می‌توانم درباره مسیرهای یادگیری، دوره‌ها، سرفصل‌ها و امکانات آکادمی راهنمایی بدهم. با تنظیم OPENAI_API_KEY در سرور، پاسخ‌ها از مدل هوش مصنوعی نیز استفاده می‌کنند.' }
]
export function getKnowledgeAnswer(message) {
  const normalized = String(message ?? '').toLocaleLowerCase('fa').replace(/\s+/g, ' ').trim()
  const match = faqs.find(item => item.keys.some(key => normalized.includes(key.toLocaleLowerCase('fa'))))
  return match?.answer ?? 'خوشحال می‌شوم راهنمایی‌تان کنم. می‌توانید درباره دوره‌ها، دسته‌بندی‌ها، سطح آموزشی، مدرسین، ثبت‌نام یا امکانات آکادمی سؤال کنید. اگر سؤال شما به اطلاعات حساب یا سفارش مربوط است، فعلاً این نسخه به سامانه واقعی کاربران و پرداخت متصل نیست.'
}
export function isValidChatMessages(messages) {
  return Array.isArray(messages) && messages.length >= 1 && messages.length <= 12
    && messages.every(item => item && ['user', 'assistant'].includes(item.role)
      && typeof item.content === 'string' && item.content.trim().length > 0 && item.content.length <= 2000)
}

// Stage 8: payment status must never be represented as a successful bank charge unless verified.
