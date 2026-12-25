export function parsePageDraft(value) {
  return String(value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    if (line.startsWith('# ')) return { type: 'heading', text: line.slice(2) }
    if (line.startsWith('link|')) { const [, text, url] = line.split('|'); return { type: 'link', text: text || '', url: url || '' } }
    return { type: 'text', text: line }
  })
}

export function serializePageDraft(blocks) {
  return blocks.map(block => block.type === 'heading' ? `# ${block.text}` : block.type === 'link' ? `link|${block.text}|${block.url}` : block.text).join('\n')
}

export function movePageBlock(blocks, from, to) {
  if (!Array.isArray(blocks) || !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= blocks.length || to >= blocks.length) return blocks
  const result = [...blocks]
  const [item] = result.splice(from, 1)
  result.splice(to, 0, item)
  return result
}
