import jwt from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import { db } from './database.js'

const COOKIE_NAME = 'ashkan_session'
const maxAgeMs = 7 * 24 * 60 * 60 * 1000

export function requireJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.')
  }
  return secret
}

export function issueSession(res, user, req = null) {
  const secret = requireJwtSecret()
  const now = Date.now()
  const expiresAt = new Date(now + maxAgeMs).toISOString()
  const jti = randomUUID()
  // Keep the number of active sessions bounded for each account.
  db.prepare(`DELETE FROM auth_sessions WHERE user_id = ? AND (revoked_at IS NOT NULL OR expires_at <= ?)`)
    .run(user.id, new Date(now).toISOString())
  const active = db.prepare(`SELECT id FROM auth_sessions WHERE user_id=? AND revoked_at IS NULL ORDER BY rowid DESC`).all(user.id)
  if (active.length >= 10) {
    const revoke = db.prepare(`UPDATE auth_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?`)
    for (const session of active.slice(9)) revoke.run(session.id, user.id)
  }
  db.prepare(`INSERT INTO auth_sessions (id,user_id,user_agent,expires_at) VALUES (?,?,?,?)`)
    .run(jti, user.id, String(req?.get?.('user-agent') ?? '').slice(0, 300), expiresAt)
  const token = jwt.sign(
    { sub: String(user.id), role: user.role, jti },
    secret,
    { expiresIn: '7d', issuer: 'ashkan-academy', audience: 'ashkan-academy-web' }
  )
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'strict',
    path: '/',
    maxAge: maxAgeMs,
  })
  return jti
}

export function revokeSession(req) {
  try {
    const token = req.cookies?.[COOKIE_NAME]
    if (!token) return false
    const payload = jwt.verify(token, requireJwtSecret(), {
      issuer: 'ashkan-academy', audience: 'ashkan-academy-web',
    })
    if (!payload.jti) return false
    return db.prepare(`UPDATE auth_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND revoked_at IS NULL`)
      .run(String(payload.jti), Number(payload.sub)).changes > 0
  } catch {
    return false
  }
}

export function clearSession(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'strict',
    path: '/',
  })
}

export function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME]
    if (!token) return res.status(401).json({ error: 'برای ادامه ابتدا وارد حساب شوید.' })
    const payload = jwt.verify(token, requireJwtSecret(), {
      issuer: 'ashkan-academy', audience: 'ashkan-academy-web',
    })
    if (typeof payload.jti !== 'string' || !payload.jti) {
      clearSession(res)
      return res.status(401).json({ error: 'نشست شما منقضی شده است؛ دوباره وارد شوید.' })
    }
    const session = db.prepare(`SELECT id,user_id,expires_at,revoked_at,last_seen_at FROM auth_sessions WHERE id=? AND user_id=?`)
      .get(payload.jti, Number(payload.sub))
    if (!session || session.revoked_at || Date.parse(session.expires_at) <= Date.now()) {
      clearSession(res)
      return res.status(401).json({ error: 'نشست شما لغو شده یا منقضی شده است؛ دوباره وارد شوید.' })
    }
    const user = db.prepare('SELECT id, role, is_active FROM users WHERE id = ?').get(Number(payload.sub))
    if (!user || !user.is_active) {
      db.prepare(`UPDATE auth_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE id=?`).run(payload.jti)
      clearSession(res)
      return res.status(401).json({ error: 'حساب کاربری فعال نیست.' })
    }
    if (Date.now() - Date.parse(session.last_seen_at) > 5 * 60 * 1000) {
      db.prepare(`UPDATE auth_sessions SET last_seen_at=CURRENT_TIMESTAMP WHERE id=?`).run(payload.jti)
    }
    req.auth = { userId: user.id, role: user.role, sessionId: payload.jti }
    return next()
  } catch {
    clearSession(res)
    return res.status(401).json({ error: 'نشست شما معتبر نیست؛ دوباره وارد شوید.' })
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ error: 'شما مجوز انجام این عملیات را ندارید.' })
    }
    return next()
  }
}

export function publicUser(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  }
}
