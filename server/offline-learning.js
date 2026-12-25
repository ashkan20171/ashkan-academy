export function validateOfflineProgress(payload = {}) {
  if (typeof payload.completed !== 'boolean') return { valid: false, error: 'وضعیت تکمیل درس معتبر نیست.' }
  if (!Number.isInteger(payload.positionSeconds) || payload.positionSeconds < 0 || payload.positionSeconds > 86400) return { valid: false, error: 'موقعیت پخش معتبر نیست.' }
  return { valid: true, value: { completed: payload.completed, positionSeconds: payload.positionSeconds } }
}
export function canQueueOfflineRequest(method, pathname) {
  return method === 'PUT' && /^\/api\/lessons\/\d+\/progress$/.test(pathname)
}
