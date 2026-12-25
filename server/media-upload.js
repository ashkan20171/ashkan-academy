const SIGNATURES = [
  { ext: 'png', mime: 'image/png', test: b => b.length >= 8 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) },
  { ext: 'jpg', mime: 'image/jpeg', test: b => b.length >= 3 && b[0]===255 && b[1]===216 && b[2]===255 },
  { ext: 'webp', mime: 'image/webp', test: b => b.length >= 12 && b.subarray(0,4).toString()==='RIFF' && b.subarray(8,12).toString()==='WEBP' },
  { ext: 'pdf', mime: 'application/pdf', test: b => b.length >= 5 && b.subarray(0,5).toString()==='%PDF-' },
]
export function inspectUploadedMedia(value, maxBytes = 8 * 1024 * 1024) {
  if (!Buffer.isBuffer(value) || value.length < 5 || value.length > maxBytes) return null
  return SIGNATURES.find(item => item.test(value)) ?? null
}
