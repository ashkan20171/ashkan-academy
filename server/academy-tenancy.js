export function canManageAcademyRole(memberRole, globalRole = 'student') {
  return globalRole === 'admin' || memberRole === 'owner' || memberRole === 'admin'
}

export function validateLegacyMigrationConfirmation(academySlug, confirmation) {
  if (typeof academySlug !== 'string' || typeof confirmation !== 'string') return false
  return academySlug.length >= 3 && academySlug.length <= 60 && confirmation === academySlug
}

export function normalizeAcademyUsage(counts = {}) {
  const fields = ['courses', 'students', 'members', 'publishedJobs']
  const result = {}
  for (const field of fields) {
    const value = Number(counts[field] ?? 0)
    if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(`Invalid academy usage: ${field}`)
    result[field] = value
  }
  return result
}

export function isWithinPlanLimit(usage, limit) {
  if (!Number.isSafeInteger(usage) || usage < 0 || !Number.isSafeInteger(limit)) throw new TypeError('Invalid plan limit')
  return limit < 0 || usage < limit
}

export function academySubscriptionIsCurrent(subscription, now = Date.now()) {
  if (!subscription || !['active', 'trialing'].includes(subscription.status)) return false
  if (!subscription.current_period_end) return true
  const end = Date.parse(subscription.current_period_end)
  return Number.isFinite(end) && end > now
}


export const ACADEMY_PERMISSIONS = Object.freeze([
  'manage_members', 'manage_courses', 'manage_billing', 'view_reports', 'manage_branding', 'manage_domains',
])

export function normalizeAcademyPermissions(value) {
  if (!Array.isArray(value) || value.length > ACADEMY_PERMISSIONS.length) throw new TypeError('Invalid academy permissions')
  const normalized = [...new Set(value)]
  if (normalized.some(permission => !ACADEMY_PERMISSIONS.includes(permission))) throw new TypeError('Unknown academy permission')
  return normalized.sort()
}

export function canAccessAcademyPermission({ globalRole, memberRole, permissions = [] }, permission) {
  if (globalRole === 'admin' || memberRole === 'owner') return true
  if (!ACADEMY_PERMISSIONS.includes(permission)) return false
  if (memberRole === 'admin') return true
  return Array.isArray(permissions) && permissions.includes(permission)
}

export function isValidInviteAcceptance(invite, userEmail, now = Date.now()) {
  if (!invite || invite.accepted_at || invite.revoked_at) return false
  if (String(invite.email).toLowerCase() !== String(userEmail).toLowerCase()) return false
  const expires = Date.parse(invite.expires_at)
  return Number.isFinite(expires) && expires > now
}

export function canTransferAcademyOwnership({ actorRole, targetRole, actorId, targetId }) {
  return actorRole === 'owner' && Number.isSafeInteger(targetId) && targetId > 0 && targetId !== actorId &&
    ['admin', 'instructor', 'student'].includes(targetRole)
}
