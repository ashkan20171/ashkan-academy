const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const SENSITIVE_PATH = /^\/api\/(auth|admin|checkout|payments|webhooks|organizations|academies|jobs|applications|employer|hiring|wallet|certificates|subscription|subscriptions)(\/|$)/

export function shouldAuditRequest(method, path, statusCode, actorUserId) {
  return !SAFE_METHODS.has(String(method).toUpperCase())
    && SENSITIVE_PATH.test(String(path))
    && Number.isSafeInteger(Number(actorUserId)) && Number(actorUserId) > 0
    && Number.isInteger(Number(statusCode)) && Number(statusCode) >= 200
}

export function buildAuditRecord({ method, path, statusCode, actorUserId, requestId }) {
  const cleanPath = String(path ?? '').split('?')[0].slice(0, 180)
  const parts = cleanPath.split('/').filter(Boolean)
  return {
    actorUserId: Number(actorUserId),
    action: `${String(method).toUpperCase()} ${cleanPath}`.slice(0, 160),
    resourceType: parts[1] || 'http',
    resourceId: /^\d+$/.test(parts.at(-1) || '') ? parts.at(-1) : '',
    method: String(method).toUpperCase().slice(0, 12),
    statusCode: Number(statusCode),
    requestId: String(requestId ?? '').slice(0, 64),
  }
}
