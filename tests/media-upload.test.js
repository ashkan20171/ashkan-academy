import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectUploadedMedia } from '../server/media-upload.js'
test('accepts supported file signatures independent of filename',()=>{
 assert.equal(inspectUploadedMedia(Buffer.from([137,80,78,71,13,10,26,10])).ext,'png')
 assert.equal(inspectUploadedMedia(Buffer.from([255,216,255,0,1])).ext,'jpg')
 assert.equal(inspectUploadedMedia(Buffer.concat([Buffer.from('RIFF'),Buffer.alloc(4),Buffer.from('WEBP')])).ext,'webp')
 assert.equal(inspectUploadedMedia(Buffer.from('%PDF-1.7')).ext,'pdf')
})
test('rejects spoofed, empty and oversized uploads',()=>{
 assert.equal(inspectUploadedMedia(Buffer.from('<svg onload=alert(1)>')),null)
 assert.equal(inspectUploadedMedia(Buffer.alloc(0)),null)
 assert.equal(inspectUploadedMedia(Buffer.alloc(8*1024*1024+1)),null)
})

test('supports a configurable per-file byte limit',()=>{
 const png=Buffer.from([137,80,78,71,13,10,26,10,1,2,3,4])
 assert.equal(inspectUploadedMedia(png,16).ext,'png')
 assert.equal(inspectUploadedMedia(png,8),null)
})
