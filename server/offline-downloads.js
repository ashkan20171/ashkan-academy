const VIDEO_NAME = /^[a-f0-9]{48}\.(mp4|webm|ogv)$/
export function validateOfflineVideoAsset(fileName, size) {
  const bytes = Number(size)
  if (typeof fileName !== 'string' || !VIDEO_NAME.test(fileName)) return { valid: false, error: 'نام فایل ویدئو معتبر نیست.' }
  if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > 2 * 1024 * 1024 * 1024) return { valid: false, error: 'اندازه فایل خارج از محدوده دانلود آفلاین است.' }
  return { valid: true, fileName, size: bytes, mime: fileName.endsWith('.mp4') ? 'video/mp4' : fileName.endsWith('.webm') ? 'video/webm' : 'video/ogg' }
}
export function calculateOfflineDownloadBytes(assets = []) {
  if (!Array.isArray(assets)) return 0
  return assets.reduce((total, asset) => total + (Number.isSafeInteger(Number(asset?.size)) && Number(asset.size) > 0 ? Number(asset.size) : 0), 0)
}
