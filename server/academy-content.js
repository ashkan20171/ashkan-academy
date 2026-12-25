export function validAcademyPageSlug(value) {
  return /^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$/i.test(String(value || ''))
}

export function normalizeAcademyPageBlocks(input) {
  if (!Array.isArray(input) || input.length > 40) return null
  const blocks = []
  for (const item of input) {
    if (!item || !['heading', 'text', 'link'].includes(item.type)) return null
    const text = String(item.text || '').trim()
    if (!text || text.length > (item.type === 'text' ? 5000 : 240)) return null
    if (item.type === 'link') {
      let url
      try { url = new URL(String(item.url || '')) } catch { return null }
      if (url.protocol !== 'https:') return null
      blocks.push({ type: 'link', text, url: url.toString() })
    } else blocks.push({ type: item.type, text })
  }
  return blocks
}

export function normalizeAcademyMediaUrl(value) {
  try {
    const url = new URL(String(value || ''))
    return url.protocol === 'https:' && url.href.length <= 2048 ? url.toString() : null
  } catch { return null }
}
