export function canAccessOrganization(db, userId, organizationId, role = 'student') {
  if (!Number.isSafeInteger(Number(userId)) || Number(userId) < 1
    || !Number.isSafeInteger(Number(organizationId)) || Number(organizationId) < 1) return false
  if (role === 'admin') return Boolean(db.prepare('SELECT id FROM employer_organizations WHERE id = ?').get(Number(organizationId)))
  return Boolean(db.prepare(`SELECT 1 FROM employer_members WHERE organization_id = ? AND user_id = ?`).get(Number(organizationId), Number(userId)))
}

export function tenantScope(db, userId, role = 'student') {
  if (role === 'admin') return db.prepare('SELECT id, name FROM employer_organizations ORDER BY name').all()
  return db.prepare(`SELECT o.id, o.name, m.member_role
    FROM employer_organizations o JOIN employer_members m ON m.organization_id = o.id
    WHERE m.user_id = ? ORDER BY o.name`).all(Number(userId))
}
