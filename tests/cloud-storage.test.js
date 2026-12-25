import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs/promises'
import { LocalStorage } from '../server/storage/local-storage.js'
import { S3Storage } from '../server/storage/s3-storage.js'
import { normalizeStorageKey, resolveStoragePath } from '../server/storage/keys.js'
import { createStorage } from '../server/storage/index.js'

test('storage keys reject traversal and unsafe separators', () => {
  for (const key of ['../secret', '/absolute', 'media/../../secret', 'media\\\\secret', 'media//file']) {
    assert.throws(() => normalizeStorageKey(key))
  }
  assert.equal(normalizeStorageKey('media/file-01.png'), 'media/file-01.png')
  assert.throws(() => resolveStoragePath('/tmp/storage', '../escape'))
})

test('local storage writes, reads, stats and deletes objects safely', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ashkan-storage-'))
  try {
    const storage = new LocalStorage(dir)
    const body = Buffer.from('sample media')
    const result = await storage.putObject('media/sample.bin', body)
    assert.equal(result.size, body.length)
    assert.deepEqual(await storage.getObject('media/sample.bin'), body)
    assert.equal((await storage.statObject('media/sample.bin')).size, body.length)
    const sourcePath = path.join(dir,'source.bin')
    await fs.writeFile(sourcePath,body)
    await storage.putFile('videos/source.bin',sourcePath)
    const streamed = await storage.getObjectStream('videos/source.bin',{start:0,end:5})
    const chunks=[]; for await (const chunk of streamed.stream) chunks.push(chunk)
    assert.equal(Buffer.concat(chunks).toString(),'sample')
    assert.deepEqual((await storage.listObjects('videos/')).map(x=>x.key),['videos/source.bin'])
    assert.equal(await storage.deleteObject('media/sample.bin'), true)
    assert.equal(await storage.getObject('media/sample.bin'), null)
    assert.equal(await storage.deleteObject('media/sample.bin'), false)
  } finally { await fs.rm(dir, { recursive: true, force: true }) }
})

test('S3 adapter maps object operations to injected SDK commands', async () => {
  const sent = []
  const makeCommand = () => class { constructor(input) { this.input = input } }
  const commands = { PutObjectCommand:makeCommand(), GetObjectCommand:makeCommand(), DeleteObjectCommand:makeCommand(), HeadObjectCommand:makeCommand(), ListObjectsV2Command:makeCommand() }
  const client = { async send(command) {
    sent.push(command)
    if (command instanceof commands.GetObjectCommand) return { Body: { async transformToByteArray() { return Buffer.from('cloud') } } }
    if (command instanceof commands.HeadObjectCommand) return { ContentLength:5, ETag:'"etag"' }
    if (command instanceof commands.ListObjectsV2Command) return { Contents:[{Key:'videos/demo.mp4',Size:5}], IsTruncated:false }
    if (command instanceof commands.PutObjectCommand) return { ETag:'"put"' }
    return {}
  } }
  const storage = new S3Storage({ client, commands, bucket:'academy-media', publicBaseUrl:'https://cdn.example.test' })
  assert.equal((await storage.putObject('media/a.png',Buffer.from('cloud'),{contentType:'image/png'})).etag,'"put"')
  assert.equal((await storage.getObject('media/a.png')).toString(),'cloud')
  assert.equal((await storage.statObject('media/a.png')).size,5)
  assert.equal(await storage.deleteObject('media/a.png'),true)
  assert.equal(await storage.getPublicUrl('media/a.png'),'https://cdn.example.test/media/a.png')
  assert.deepEqual(await storage.listObjects('videos/'),[{key:'videos/demo.mp4',size:5,lastModified:null}])
  assert.equal(sent.length,5)
  assert.equal(sent[0].input.Bucket,'academy-media')
})

test('storage configuration defaults to local and validates S3 settings', async () => {
  assert.ok(await createStorage({ STORAGE_DRIVER:'local', UPLOAD_DIR:'./tmp-uploads' }) instanceof LocalStorage)
  await assert.rejects(() => createStorage({ STORAGE_DRIVER:'s3' }), /Missing S3 configuration/)
  await assert.rejects(() => createStorage({ STORAGE_DRIVER:'remote' }), /Unsupported STORAGE_DRIVER/)
})
