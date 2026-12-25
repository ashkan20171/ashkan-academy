const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const WEBHOOK_PATHS = new Set(['/api/webhooks/stripe', '/api/webhooks/mollie'])

export function isAllowedMutationOrigin({ method, path, origin, host, protocol = 'http', fetchSite, configuredOrigin = '' }) {
  const verb = String(method || 'GET').toUpperCase()
  if (SAFE_METHODS.has(verb) || WEBHOOK_PATHS.has(String(path || '').split('?')[0])) return true
  if (String(fetchSite || '').toLowerCase() === 'cross-site') return false
  if (!origin) return true // Non-browser API clients; browser cookies remain SameSite=Strict.
  let parsed
  try { parsed = new URL(origin) } catch { return false }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) return false
  if (configuredOrigin) {
    try { return parsed.origin === new URL(configuredOrigin).origin } catch { return false }
  }
  return parsed.host.toLowerCase() === String(host || '').toLowerCase()
    && parsed.protocol === `${String(protocol || 'http').toLowerCase()}:`
}

export function csrfGuard(req, res, next) {
  const allowed = isAllowedMutationOrigin({
    method: req.method,
    path: req.originalUrl || req.path,
    origin: req.get('origin'),
    host: req.get('host'),
    protocol: req.protocol,
    fetchSite: req.get('sec-fetch-site'),
    configuredOrigin: process.env.APP_ORIGIN || '',
  })
  if (!allowed) return res.status(403).json({ error: 'درخواست بین‌مبدأ مجاز نیست.' })
  return next()
}
