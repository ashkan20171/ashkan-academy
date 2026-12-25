const SIGNATURES = [
  { ext: 'mp4', mime: 'video/mp4', test: b => b.length >= 12 && b.subarray(4, 8).toString('ascii') === 'ftyp' },
  { ext: 'webm', mime: 'video/webm', test: b => b.length >= 4 && b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) },
  { ext: 'ogv', mime: 'video/ogg', test: b => b.length >= 4 && b.subarray(0, 4).toString('ascii') === 'OggS' },
]

export function inspectUploadedVideo(value, maxBytes = 100 * 1024 * 1024) {
  if (!Buffer.isBuffer(value) || value.length < 12 || value.length > maxBytes) return null
  return SIGNATURES.find(item => item.test(value)) ?? null
}

export function parseVideoRange(header, size) {
  if (!header) return null
  const match = /^bytes=(\d*)-(\d*)$/.exec(header)
  if (!match || (!match[1] && !match[2])) return { invalid: true }
  let start, end
  if (!match[1]) {
    const suffix = Number(match[2])
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return { invalid: true }
    start = Math.max(0, size - suffix); end = size - 1
  } else {
    start = Number(match[1]); end = match[2] ? Number(match[2]) : size - 1
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) return { invalid: true }
  return { start, end: Math.min(end, size - 1) }
}
