import path from 'node:path'

export const HLS_VARIANTS = Object.freeze([
  { name: '360p', width: 640, height: 360, videoBitrate: '800k', maxRate: '856k', buffer: '1200k', audioBitrate: '96k' },
  { name: '720p', width: 1280, height: 720, videoBitrate: '2800k', maxRate: '2996k', buffer: '4200k', audioBitrate: '128k' },
  { name: '1080p', width: 1920, height: 1080, videoBitrate: '5000k', maxRate: '5350k', buffer: '7500k', audioBitrate: '192k' },
])

export function selectHlsVariants(sourceHeight) {
  const height = Number(sourceHeight)
  if (!Number.isSafeInteger(height) || height < 1 || height > 16384) return []
  return HLS_VARIANTS.filter(item => item.height <= height)
}

export function buildHlsArguments(source, outputDir, sourceHeight) {
  const variants = selectHlsVariants(sourceHeight)
  if (!variants.length) throw new TypeError('Unsupported source video dimensions.')
  const filters = variants.map((v, i) => `[0:v]scale=w=${v.width}:h=${v.height}:force_original_aspect_ratio=decrease:force_divisible_by=2[v${i}]`).join(';')
  const args = ['-hide_banner','-loglevel','error','-y','-i',source,'-filter_complex',filters]
  variants.forEach((v, i) => {
    args.push('-map',`[v${i}]`)
    args.push('-map','0:a:0?')
    args.push(`-c:v:${i}`,'libx264',`-b:v:${i}`,v.videoBitrate,`-maxrate:v:${i}`,v.maxRate,`-bufsize:v:${i}`,v.buffer)
    args.push(`-c:a:${i}`,'aac',`-b:a:${i}`,v.audioBitrate)
    args.push(`-preset`,'veryfast','-sc_threshold','0')
  })
  const streamMap = variants.map((_, i) => `v:${i},a:${i},name:${variants[i].name}`).join(' ')
  args.push('-f','hls','-hls_time','6','-hls_playlist_type','vod','-hls_flags','independent_segments','-master_pl_name','master.m3u8','-var_stream_map',streamMap,'-hls_segment_filename',path.join(outputDir,'%v','segment_%05d.ts'),path.join(outputDir,'%v','index.m3u8'))
  return args
}

export function resolveHlsAsset(baseDir, relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length > 200 || relativePath.includes('\\\\') || relativePath.split('/').some(part => !part || part === '.' || part === '..' || !/^[a-zA-Z0-9._-]+$/.test(part))) return null
  const base = path.resolve(baseDir), file = path.resolve(base, relativePath)
  return file.startsWith(base + path.sep) ? file : null
}
