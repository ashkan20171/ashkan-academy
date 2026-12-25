import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateOfflineDownloadBytes, validateOfflineVideoAsset } from '../server/offline-downloads.js'

test('offline media accepts only generated video filenames and known formats', () => {
  const name = 'a'.repeat(48) + '.mp4'
  assert.deepEqual(validateOfflineVideoAsset(name, 1024), { valid: true, fileName: name, size: 1024, mime: 'video/mp4' })
  assert.equal(validateOfflineVideoAsset('../private.mp4', 100).valid, false)
  assert.equal(validateOfflineVideoAsset('a'.repeat(48)+'.exe', 100).valid, false)
})
test('offline media size is positive, safe and capped at two gigabytes', () => {
  const name='b'.repeat(48)+'.webm'
  assert.equal(validateOfflineVideoAsset(name, 0).valid, false)
  assert.equal(validateOfflineVideoAsset(name, 2*1024*1024*1024+1).valid, false)
  assert.equal(validateOfflineVideoAsset(name, 500).valid, true)
})
test('offline download byte totals ignore invalid entries', () => {
  assert.equal(calculateOfflineDownloadBytes([{size:100},{size:200},{size:-1},{size:'bad'}]),300)
})

test('service worker activation preserves the offline media cache across shell updates', async () => {
  const { readFile } = await import('node:fs/promises')
  const worker = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
  assert.match(worker, /key !== OFFLINE_MEDIA_CACHE/)
  assert.match(worker, /const OFFLINE_MEDIA_CACHE = 'ashkan-academy-offline-media-v1'/)
})
