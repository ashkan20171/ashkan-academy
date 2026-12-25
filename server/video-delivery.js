import { createHmac, timingSafeEqual } from 'node:crypto'

const DEFAULT_TTL = 300
const MAX_TTL = 3600

function safePath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\r\n]/.test(value) || value.split('/').some(part => part === '.' || part === '..')) {
    throw new TypeError('Invalid delivery path.')
  }
  return value
}

function signature(path, expires, secret) {
  return createHmac('sha256', secret).update(`${path}\n${expires}`).digest('base64url')
}

export function createSignedDeliveryUrl(path, { secret, ttlSeconds = DEFAULT_TTL, now = Date.now(), baseUrl = '' } = {}) {
  const safe = safePath(path)
  if (typeof secret !== 'string' || secret.length < 32) throw new Error('VIDEO_DELIVERY_SECRET must contain at least 32 characters.')
  const ttl = Math.max(30, Math.min(MAX_TTL, Math.floor(Number(ttlSeconds) || DEFAULT_TTL)))
  const expires = Math.floor(now / 1000) + ttl
  const sig = signature(safe, expires, secret)
  const origin = String(baseUrl || '').replace(/\/$/, '')
  return `${origin}${safe}?expires=${expires}&sig=${encodeURIComponent(sig)}`
}

export function verifySignedDeliveryUrl(path, query, { secret, now = Date.now() } = {}) {
  try {
    const safe = safePath(path)
    if (typeof secret !== 'string' || secret.length < 32) return false
    const expires = Number(query?.expires)
    const supplied = String(query?.sig || '')
    const current = Math.floor(now / 1000)
    if (!Number.isSafeInteger(expires) || expires < current || expires > current + MAX_TTL || !/^[A-Za-z0-9_-]{43}$/.test(supplied)) return false
    const expected = signature(safe, expires, secret)
    const a = Buffer.from(supplied), b = Buffer.from(expected)
    return a.length === b.length && timingSafeEqual(a, b)
  } catch { return false }
}

export function videoCachePolicy({ signed = false, asset = '' } = {}) {
  if (!signed) return 'private, no-store'
  const isManifest = String(asset).endsWith('.m3u8')
  return isManifest ? 'public, max-age=30, s-maxage=30, stale-while-revalidate=15' : 'public, max-age=300, s-maxage=300, immutable'
}

export function rewriteHlsPlaylist(playlist, { routePrefix, secret, ttlSeconds = 300, baseUrl = '', now = Date.now() } = {}) {
  if (typeof playlist !== 'string' || !playlist.startsWith('#EXTM3U')) throw new TypeError('Invalid HLS playlist.')
  const prefix = String(routePrefix || '').replace(/\/$/, '')
  return playlist.split(/\r?\n/).map(line => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) return line
    if (!/^(?:(?:360p|720p|1080p)\/index\.m3u8|index\.m3u8|segment_\d{5}\.ts)$/.test(trimmed)) return line
    const route = `${prefix}/${trimmed}`
    return createSignedDeliveryUrl(route,{secret,ttlSeconds,baseUrl,now})
  }).join('\n')
}
