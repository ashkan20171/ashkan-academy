import 'dotenv/config'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

const sourcePath = process.argv[2] ? path.resolve(process.argv[2]) : ''
const targetPath = path.resolve(process.env.DATABASE_PATH || './data/ashkan-academy.sqlite')
if (!sourcePath || !fs.existsSync(sourcePath)) {
  console.error('Usage: npm run db:restore -- ./backups/ashkan-academy-YYYY-MM-DD.sqlite')
  process.exit(2)
}
if (sourcePath === targetPath) throw new Error('Backup source and database target must be different files.')
fs.mkdirSync(path.dirname(targetPath), { recursive: true })
const temporary = `${targetPath}.restore-${process.pid}.tmp`
fs.rmSync(temporary, { force: true })
try {
  const source = new Database(sourcePath, { readonly: true, fileMustExist: true })
  try {
    const integrity = source.pragma('integrity_check', { simple: true })
    if (integrity !== 'ok') throw new Error(`Backup integrity check failed: ${integrity}`)
    await source.backup(temporary)
  } finally { source.close() }
  const restored = new Database(temporary, { readonly: true, fileMustExist: true })
  try {
    const integrity = restored.pragma('integrity_check', { simple: true })
    if (integrity !== 'ok') throw new Error(`Restored database integrity check failed: ${integrity}`)
  } finally { restored.close() }
  // Stop the API before restore. Replace atomically on the same filesystem.
  for (const suffix of ['-wal', '-shm']) fs.rmSync(`${targetPath}${suffix}`, { force: true })
  fs.renameSync(temporary, targetPath)
  console.log(JSON.stringify({ status: 'restored', target: targetPath }))
} catch (error) {
  fs.rmSync(temporary, { force: true })
  throw error
}
