import { createRequire } from 'node:module'
import { getRuntimeGuidance, isSupportedNodeVersion } from '../server/runtime-support.js'

const require = createRequire(import.meta.url)
const guidance = getRuntimeGuidance(process.version)
console.log(`Ashkan Academy runtime check · Node.js ${process.version} · ${process.platform}/${process.arch}`)

if (!isSupportedNodeVersion(process.version)) {
  console.error(`\n${guidance.title}`)
  for (const [index, step] of guidance.steps.entries()) console.error(`${index + 1}. ${step}`)
  process.exitCode = 1
} else {
  try {
    const Database = require('better-sqlite3')
    const probe = new Database(':memory:')
    probe.prepare('SELECT sqlite_version() AS version, 1 AS ok').get()
    probe.close()
    console.log('SQLite driver: better-sqlite3 13.x · N-API binding: OK')
  } catch (error) {
    console.error('\nSQLite driver could not be loaded. The API cannot start until dependencies are installed for this project.')
    console.error(`Details: ${error.message.split('\n')[0]}`)
    console.error('\nRun: npm install')
    console.error('Then run: npm run doctor')
    process.exitCode = 1
  }
}
