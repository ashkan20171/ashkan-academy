/** Web Push input validation and payload helpers. */
const clean = value => String(value ?? '').trim()
export function validatePushSubscription(input = {}) {
  const endpoint = clean(input.endpoint)
  const keys = input.keys && typeof input.keys === 'object' ? input.keys : {}
  const p256dh = clean(keys.p256dh), auth = clean(keys.auth)
  let parsed; try { parsed = new URL(endpoint) } catch { return { valid:false, error:'نشانی اشتراک Push معتبر نیست.' } }
  if (parsed.protocol !== 'https:' || endpoint.length > 2048 || !p256dh || p256dh.length > 256 || !auth || auth.length > 128) return { valid:false, error:'اطلاعات اشتراک Push معتبر نیست.' }
  const expirationTime = input.expirationTime == null ? null : Number(input.expirationTime)
  if (expirationTime !== null && (!Number.isFinite(expirationTime) || expirationTime < 0)) return { valid:false, error:'زمان انقضای اشتراک معتبر نیست.' }
  return { valid:true, subscription:{ endpoint, keys:{p256dh,auth}, expirationTime } }
}
export function buildPushPayload(notification = {}) {
  const safe = value => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return { title:safe(notification.title).slice(0,100)||'Ashkan Academy', body:safe(notification.message).slice(0,240), url:/^\/(?!\/)/.test(String(notification.link||''))?String(notification.link).slice(0,300):'/#dashboard', tag:`aa-notification-${Number(notification.id)||'general'}`, notificationId:Number(notification.id)||null }
}
export function validatePushPreferences(input = {}) { if(typeof input.enabled!=='boolean')return{valid:false,error:'وضعیت اعلان Push معتبر نیست.'};return{valid:true,enabled:input.enabled} }
