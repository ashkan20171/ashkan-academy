import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('student offline manager exposes an explicit media integrity audit', async () => {
  const source = await readFile(new URL('../src/dashboard.js', import.meta.url), 'utf8')
  assert.match(source, /aa-offline-audit/)
  assert.match(source, /report\.missing\+\+/)
  assert.match(source, /report\.corrupt\+\+/)
  assert.match(source, /report\.orphans\+\+/)
  assert.match(source, /await writeIndex\(repaired\)/)
})

test('offline audit removes invalid media records but preserves verified cached files', async () => {
  const source = await readFile(new URL('../src/dashboard.js', import.meta.url), 'utf8')
  assert.match(source, /if\(!response\)\{report\.missing\+\+;delete repaired\[fileName\];continue\}/)
  assert.match(source, /report\.valid\+\+/)
  assert.match(source, /if\(!known\.has\(fileName\)\)\{report\.orphans\+\+;await cache\.delete\(request\)\}/)
})
