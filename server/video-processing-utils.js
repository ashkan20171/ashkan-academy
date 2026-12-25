export function normalizeProbeMetadata(value) {
  if (!value || typeof value !== 'object') return null
  const stream = Array.isArray(value.streams) ? value.streams.find(item => item?.codec_type === 'video') : null
  if (!stream) return null
  const duration = Number(value.format?.duration)
  const width = Number(stream.width), height = Number(stream.height)
  return {
    durationSeconds: Number.isFinite(duration) && duration > 0 && duration < 60 * 60 * 24 * 30 ? Math.round(duration * 10) / 10 : null,
    width: Number.isSafeInteger(width) && width > 0 && width <= 16384 ? width : null,
    height: Number.isSafeInteger(height) && height > 0 && height <= 16384 ? height : null,
  }
}
