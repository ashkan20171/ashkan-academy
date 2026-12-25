import fs from 'node:fs/promises'
import path from 'node:path'
import { getStorage } from '../server/storage/index.js'

const apply = process.argv.includes('--apply')
const sourceRoot = path.resolve(process.env.UPLOAD_DIR || './uploads', 'videos')
const storage = await getStorage()

async function walk(directory, relative = '') {
  let entries
  try { entries = await fs.readdir(directory, { withFileTypes: true }) }
  catch (error) { if (error.code === 'ENOENT') return []; throw error }
  const files = []
  for (const entry of entries) {
    const child = relative ? `${relative}/${entry.name}` : entry.name
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await walk(absolute, child))
    else if (entry.isFile()) files.push({ absolute, relative: child })
  }
  return files
}

const files = await walk(sourceRoot)
let copied = 0, skipped = 0, bytes = 0
console.log(`Video storage migration: ${files.length} local files; mode=${apply ? 'APPLY' : 'DRY-RUN'}`)
for (const file of files) {
  const key = `videos/${file.relative}`
  const stat = await fs.stat(file.absolute)
  const existing = await storage.statObject(key)
  if (existing) { skipped++; console.log(`SKIP ${key} (already exists)`); continue }
  if (apply) await storage.putFile(key, file.absolute, { cacheControl: 'private, no-store' })
  copied++
  bytes += stat.size
  console.log(`${apply ? 'COPY' : 'WOULD COPY'} ${key} (${stat.size} bytes)`)
}
console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', copied, skipped, bytes }, null, 2))
if (!apply) console.log('No files were changed. Re-run with --apply to copy the files; source files are never deleted.')
