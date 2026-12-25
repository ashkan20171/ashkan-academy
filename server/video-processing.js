import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { db } from './database.js'
import { getStorage } from './storage/index.js'
import { normalizeProbeMetadata } from './video-processing-utils.js'
import { buildHlsArguments, selectHlsVariants } from './hls.js'
export { normalizeProbeMetadata } from './video-processing-utils.js'

function run(command, args, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore','pipe','pipe'], windowsHide: true })
    let stdout = '', stderr = '', settled = false
    const timer = setTimeout(() => { child.kill('SIGKILL'); finish(new Error('Video processing timed out.')) }, timeoutMs)
    const finish = error => { if (settled) return; settled = true; clearTimeout(timer); error ? reject(error) : resolve(stdout) }
    child.stdout.on('data', chunk => { if (stdout.length < 2_000_000) stdout += chunk.toString() })
    child.stderr.on('data', chunk => { if (stderr.length < 16_000) stderr += chunk.toString() })
    child.on('error', error => finish(error))
    child.on('close', code => finish(code === 0 ? null : new Error(stderr.trim().slice(-1200) || `Process exited with ${code}`)))
  })
}

async function listFiles(directory, prefix = '') {
  const output = []
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) output.push(...await listFiles(absolute, relative))
    else if (entry.isFile()) output.push({ absolute, relative })
  }
  return output
}

let workerRunning = false
let workerTimer = null

export function enqueueVideoProcessing({ lessonId, sourceFile }) {
  if (!Number.isSafeInteger(lessonId) || lessonId < 1 || typeof sourceFile !== 'string' || !/^[a-f0-9]{48}\.(mp4|webm|ogv)$/.test(sourceFile)) {
    throw new TypeError('Invalid video processing job.')
  }
  const result = db.prepare(`INSERT INTO video_processing_jobs (lesson_id,source_file,status) VALUES (?, ?, 'queued')`).run(lessonId,sourceFile)
  scheduleVideoProcessing()
  return Number(result.lastInsertRowid)
}

export function getVideoProcessingStatus(lessonId) {
  return db.prepare(`SELECT id,source_file,status,duration_seconds,width,height,poster_file,hls_dir,error_message,attempts,created_at,started_at,completed_at
    FROM video_processing_jobs WHERE lesson_id=? ORDER BY id DESC LIMIT 1`).get(lessonId) || null
}

async function processJob(job) {
  const storage = await getStorage()
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ashkan-video-'))
  const source = path.join(tempRoot, job.source_file)
  const posterName = `${path.parse(job.source_file).name}.jpg`
  const poster = path.join(tempRoot, posterName)
  const hlsDirName = `${path.parse(job.source_file).name}-hls`
  const hlsDir = path.join(tempRoot, hlsDirName)
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'
  const ffprobe = process.env.FFPROBE_PATH || 'ffprobe'
  try {
    const downloaded = await storage.getObjectToFile(`videos/${job.source_file}`, source)
      || await storage.getObjectToFile(job.source_file, source)
    if (!downloaded) throw new Error('Source video was not found in configured storage.')
    const metadataText = await run(ffprobe,['-v','error','-select_streams','v:0','-show_entries','format=duration:stream=width,height,codec_type','-of','json',source],60000)
    const metadata = normalizeProbeMetadata(JSON.parse(metadataText))
    if (!metadata) throw new Error('Video metadata could not be read.')
    await run(ffmpeg,['-hide_banner','-loglevel','error','-y','-ss','1','-i',source,'-frames:v','1','-vf','scale=640:-2:force_original_aspect_ratio=decrease','-q:v','4',poster],120000)
    const posterStat = await fs.stat(poster)
    if (!posterStat.isFile() || posterStat.size < 100) throw new Error('Thumbnail generation failed.')
    const variants = selectHlsVariants(metadata.height)
    if (!variants.length) throw new Error('Video resolution is not supported for adaptive streaming.')
    await fs.mkdir(hlsDir,{recursive:true})
    for (const variant of variants) await fs.mkdir(path.join(hlsDir,variant.name),{recursive:true})
    await run(ffmpeg,buildHlsArguments(source,hlsDir,metadata.height),Math.max(300000,Math.min(60*60*1000,(metadata.durationSeconds || 60)*3000)))
    const masterText = await fs.readFile(path.join(hlsDir,'master.m3u8'),'utf8')
    if (!masterText.includes('#EXTM3U') || !variants.some(item => masterText.includes(item.name))) throw new Error('HLS playlist generation failed.')

    await storage.putFile(`videos/${posterName}`,poster,{contentType:'image/jpeg',cacheControl:'private, no-store'})
    const assets = await listFiles(hlsDir)
    for (const asset of assets) {
      const contentType = asset.relative.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'video/mp2t'
      await storage.putFile(`videos/${hlsDirName}/${asset.relative}`,asset.absolute,{contentType,cacheControl:'private, no-store'})
    }
    db.prepare(`UPDATE video_processing_jobs SET status='completed',duration_seconds=?,width=?,height=?,poster_file=?,hls_dir=?,error_message='',completed_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(metadata.durationSeconds,metadata.width,metadata.height,posterName,hlsDirName,job.id)
  } finally {
    await fs.rm(tempRoot,{recursive:true,force:true})
  }
}

async function processNext() {
  if (workerRunning) return
  workerRunning = true
  try {
    const job = db.prepare(`SELECT * FROM video_processing_jobs WHERE status='queued' ORDER BY id LIMIT 1`).get()
    if (!job) return
    db.prepare(`UPDATE video_processing_jobs SET status='processing',started_at=CURRENT_TIMESTAMP,attempts=attempts+1 WHERE id=?`).run(job.id)
    try { await processJob(job) }
    catch (error) {
      db.prepare(`UPDATE video_processing_jobs SET status='failed',error_message=?,completed_at=CURRENT_TIMESTAMP WHERE id=?`)
        .run(String(error?.message || 'Processing failed').slice(0,1200),job.id)
      console.error('Video processing failed:',error?.message || error)
    }
  } finally {
    workerRunning = false
    if (db.prepare("SELECT 1 FROM video_processing_jobs WHERE status='queued' LIMIT 1").get()) scheduleVideoProcessing(250)
  }
}

export function scheduleVideoProcessing(delayMs = 100) {
  if (workerTimer) return
  workerTimer = setTimeout(() => { workerTimer = null; void processNext() },Math.max(0,delayMs))
  workerTimer.unref?.()
}

export function startVideoProcessingWorker() {
  db.prepare("UPDATE video_processing_jobs SET status='queued',error_message='Retry after server restart' WHERE status='processing'").run()
  scheduleVideoProcessing()
}
