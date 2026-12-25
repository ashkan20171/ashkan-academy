const VIDEO_EXTENSIONS = /\.(mp4|webm|ogv)(?:$|\?)/i

export function normalizeVideoSource(value) {
  if (typeof value !== 'string' || value.length > 1000 || !value.trim()) return null
  let url
  try { url = new URL(value.trim()) } catch { return null }
  if (url.protocol !== 'https:' || url.username || url.password) return null
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]
    return /^[\w-]{11}$/.test(id || '') ? { provider: 'youtube', id } : null
  }
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})/)?.[1]
    return /^[\w-]{11}$/.test(id || '') ? { provider: 'youtube', id } : null
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = url.pathname.match(/\/(?:video\/)?(\d{6,12})/)?.[1]
    return id ? { provider: 'vimeo', id } : null
  }
  if (VIDEO_EXTENSIONS.test(url.pathname + url.search)) return { provider: 'file', url: url.toString() }
  return null
}

export function normalizeCaptionSource(value) {
  if (value === undefined || value === null || value === '') return ''
  if (typeof value !== 'string' || value.length > 1000) return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' && /\.vtt(?:$|\?)/i.test(url.pathname + url.search) && !url.username && !url.password ? url.toString() : null
  } catch { return null }
}

export function buildVideoEmbed(source) {
  const normalized = normalizeVideoSource(source)
  if (!normalized) return null
  if (normalized.provider === 'youtube') return `https://www.youtube-nocookie.com/embed/${normalized.id}?rel=0`
  if (normalized.provider === 'vimeo') return `https://player.vimeo.com/video/${normalized.id}`
  return normalized.url
}
