import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectUploadedVideo, parseVideoRange } from '../server/video-upload.js'

test('recognizes MP4, WebM and Ogg by file signature', () => {
  assert.equal(inspectUploadedVideo(Buffer.concat([Buffer.alloc(4), Buffer.from('ftypisom'), Buffer.alloc(8)])).ext, 'mp4')
  assert.equal(inspectUploadedVideo(Buffer.from([0x1a,0x45,0xdf,0xa3,0,0,0,0,0,0,0,0])).ext, 'webm')
  assert.equal(inspectUploadedVideo(Buffer.from('OggS' + '12345678')).ext, 'ogv')
})

test('rejects spoofed, empty and oversized video uploads', () => {
  assert.equal(inspectUploadedVideo(Buffer.from('<html>video</html>')), null)
  assert.equal(inspectUploadedVideo(Buffer.alloc(0)), null)
  assert.equal(inspectUploadedVideo(Buffer.alloc(13), 12), null)
})

test('parses valid byte ranges and rejects malformed or unsatisfiable ranges', () => {
  assert.deepEqual(parseVideoRange('bytes=10-19', 100), { start: 10, end: 19 })
  assert.deepEqual(parseVideoRange('bytes=90-', 100), { start: 90, end: 99 })
  assert.deepEqual(parseVideoRange('bytes=-10', 100), { start: 90, end: 99 })
  assert.deepEqual(parseVideoRange('bytes=100-', 100), { invalid: true })
  assert.deepEqual(parseVideoRange('items=1-2', 100), { invalid: true })
})
