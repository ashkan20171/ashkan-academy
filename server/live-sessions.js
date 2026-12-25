export function validateLiveSession(input) {
  const title = typeof input?.title === 'string' ? input.title.trim() : ''
  const description = typeof input?.description === 'string' ? input.description.trim() : ''
  const startsAt = typeof input?.startsAt === 'string' ? input.startsAt : ''
  const endsAt = typeof input?.endsAt === 'string' ? input.endsAt : ''
  const capacity = Number(input?.capacity ?? 30)
  const start = Date.parse(startsAt)
  const end = Date.parse(endsAt)
  if (title.length < 3 || title.length > 160) return { error: 'عنوان جلسه باید بین ۳ تا ۱۶۰ نویسه باشد.' }
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return { error: 'زمان شروع و پایان جلسه معتبر نیست.' }
  if (end - start > 8 * 60 * 60 * 1000) return { error: 'مدت جلسه نمی‌تواند بیشتر از ۸ ساعت باشد.' }
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) return { error: 'ظرفیت باید بین ۱ تا ۵۰۰ نفر باشد.' }
  const meetingUrl = typeof input?.meetingUrl === 'string' ? input.meetingUrl.trim() : ''
  if (meetingUrl) {
    try { const url = new URL(meetingUrl); if (url.protocol !== 'https:') throw new Error() }
    catch { return { error: 'لینک جلسه باید یک نشانی HTTPS معتبر باشد.' } }
  }
  return { value: { title, description: description.slice(0,2000), startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), capacity, meetingUrl } }
}


export function validateLiveSessionFeedback(input) {
  const rating = Number(input?.rating)
  const comment = typeof input?.comment === 'string' ? input.comment.trim() : ''
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: 'امتیاز باید عددی بین ۱ تا ۵ باشد.' }
  if (comment.length > 1200) return { error: 'متن بازخورد نمی‌تواند بیشتر از ۱۲۰۰ نویسه باشد.' }
  return { value: { rating, comment } }
}
