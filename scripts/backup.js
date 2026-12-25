import 'dotenv/config'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

const sourcePath = path.resolve(process.env.DATABASE_PATH || './data/ashkan-academy.sqlite')
const backupDir = path.resolve(process.env.BACKUP_DIR || './backups')
const retentionDays = Math.min(365, Math.max(1, Number(process.env.BACKUP_RETENTION_DAYS) || 14))

if (!fs.existsSync(sourcePath)) {
  console.error(`Database not found: ${sourcePath}`)
  process.exit(1)
}
fs.mkdirSync(backupDir, { recursive: true })
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const destination = path.join(backupDir, `ashkan-academy-${stamp}.sqlite`)
const source = new Database(sourcePath, { readonly: true, fileMustExist: true })
try {
  const integrity = source.pragma('integrity_check', { simple: true })
  if (integrity !== 'ok') throw new Error(`Source database integrity check failed: ${integrity}`)
  await source.backup(destination)
} finally {
  source.close()
}
const check = new Database(destination, { readonly: true, fileMustExist: true })
try {
  const integrity = check.pragma('integrity_check', { simple: true })
  if (integrity !== 'ok') throw new Error(`Backup integrity check failed: ${integrity}`)
} finally {
  check.close()
}
const cutoff = Date.now() - retentionDays * 86400000
for (const name of fs.readdirSync(backupDir)) {
  if (!/^ashkan-academy-.*\.sqlite$/.test(name)) continue
  const file = path.join(backupDir, name)
  if (file !== destination && fs.statSync(file).mtimeMs < cutoff) fs.rmSync(file)
}
console.log(JSON.stringify({ status: 'ok', backup: destination, retentionDays }))
