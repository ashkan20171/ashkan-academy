export function validateAssignment(input) {
  const title = typeof input?.title === 'string' ? input.title.trim() : ''
  const instructions = typeof input?.instructions === 'string' ? input.instructions.trim() : ''
  const dueAt = input?.dueAt == null || input.dueAt === '' ? null : input.dueAt
  const maxScore = input?.maxScore ?? 100
  if (title.length < 3 || title.length > 180) return { error: 'عنوان تکلیف باید بین ۳ تا ۱۸۰ نویسه باشد.' }
  if (instructions.length > 10000) return { error: 'توضیحات تکلیف بیش از حد طولانی است.' }
  if (!Number.isInteger(maxScore) || maxScore < 1 || maxScore > 1000) return { error: 'حداکثر نمره معتبر نیست.' }
  if (dueAt !== null && (typeof dueAt !== 'string' || !Number.isFinite(Date.parse(dueAt)))) return { error: 'مهلت تحویل معتبر نیست.' }
  return { value: { title, instructions, dueAt: dueAt ? new Date(dueAt).toISOString() : null, maxScore } }
}

export function validateSubmission(input) {
  const body = typeof input?.body === 'string' ? input.body.trim() : ''
  const attachmentUrl = typeof input?.attachmentUrl === 'string' ? input.attachmentUrl.trim() : ''
  if (body.length > 10000) return { error: 'متن پاسخ بیش از ۱۰ هزار نویسه است.' }
  if (!body && !attachmentUrl) return { error: 'متن پاسخ یا لینک فایل را وارد کنید.' }
  if (attachmentUrl) {
    try { const url = new URL(attachmentUrl); if (url.protocol !== 'https:') throw new Error() }
    catch { return { error: 'لینک فایل باید HTTPS معتبر باشد.' } }
  }
  return { value: { body, attachmentUrl } }
}

export function validateTranscript(input) {
  const transcript = typeof input?.transcript === 'string' ? input.transcript.trim() : ''
  const language = typeof input?.language === 'string' ? input.language.trim().toLowerCase() : 'fa'
  if (!transcript || transcript.length > 200000) return { error: 'متن زیرنویس باید بین ۱ تا ۲۰۰ هزار نویسه باشد.' }
  if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(language)) return { error: 'کد زبان معتبر نیست.' }
  return { value: { transcript, language } }
}

export function validateResource(input) {
  const title = typeof input?.title === 'string' ? input.title.trim() : ''
  const urlValue = typeof input?.url === 'string' ? input.url.trim() : ''
  const type = input?.type ?? 'link'
  if (title.length < 2 || title.length > 160) return { error: 'عنوان منبع باید بین ۲ تا ۱۶۰ نویسه باشد.' }
  if (!['link','document','video','archive'].includes(type)) return { error: 'نوع منبع معتبر نیست.' }
  try { const url = new URL(urlValue); if (url.protocol !== 'https:') throw new Error() }
  catch { return { error: 'نشانی منبع باید HTTPS معتبر باشد.' } }
  return { value: { title, url: urlValue, type } }
}
