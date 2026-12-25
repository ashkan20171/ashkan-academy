import test from 'node:test'
import assert from 'node:assert/strict'
import { createSignedDeliveryUrl, verifySignedDeliveryUrl, videoCachePolicy, rewriteHlsPlaylist } from '../server/video-delivery.js'

const secret='test-video-delivery-secret-that-is-long-enough-123456'
const now=Date.UTC(2026,0,1)

test('creates short-lived signed URLs and validates exact path scope',()=>{
  const url=createSignedDeliveryUrl('/api/lesson-videos/demo.mp4',{secret,ttlSeconds:120,now,baseUrl:'https://cdn.example.test'})
  const parsed=new URL(url)
  assert.equal(parsed.origin,'https://cdn.example.test')
  assert.equal(verifySignedDeliveryUrl(parsed.pathname,{expires:parsed.searchParams.get('expires'),sig:parsed.searchParams.get('sig')},{secret,now}),true)
  assert.equal(verifySignedDeliveryUrl('/api/lesson-videos/other.mp4',{expires:parsed.searchParams.get('expires'),sig:parsed.searchParams.get('sig')},{secret,now}),false)
})

test('rejects expired, malformed, tampered and overlong signatures',()=>{
  const url=new URL(createSignedDeliveryUrl('/private/video',{secret,ttlSeconds:30,now,baseUrl:'https://cdn.example.test'}))
  const query={expires:url.searchParams.get('expires'),sig:url.searchParams.get('sig')}
  assert.equal(verifySignedDeliveryUrl('/private/video',query,{secret,now:now+31_000}),false)
  assert.equal(verifySignedDeliveryUrl('/private/video',{...query,sig:'invalid'},{secret,now}),false)
  assert.equal(verifySignedDeliveryUrl('/private/video',{...query,expires:String(Number(query.expires)+5000)},{secret,now}),false)
  assert.throws(()=>createSignedDeliveryUrl('//evil.test/video',{secret,now}))
  assert.throws(()=>createSignedDeliveryUrl('/private/../video',{secret,now}))
})

test('rewrites only known HLS child assets into signed CDN URLs',()=>{
  const source='#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=800000\n360p/index.m3u8\n'
  const output=rewriteHlsPlaylist(source,{routePrefix:'/api/lesson-videos/demo.mp4/hls',secret,now,baseUrl:'https://cdn.example.test'})
  const line=output.split('\n')[2]
  const url=new URL(line)
  assert.equal(url.origin,'https://cdn.example.test')
  assert.equal(url.pathname,'/api/lesson-videos/demo.mp4/hls/360p/index.m3u8')
  assert.equal(verifySignedDeliveryUrl(url.pathname,{expires:url.searchParams.get('expires'),sig:url.searchParams.get('sig')},{secret,now}),true)
  const unsafe='#EXTM3U\nhttps://attacker.example/file.ts\n'
  assert.equal(rewriteHlsPlaylist(unsafe,{routePrefix:'/api/x',secret,now}),unsafe)
})

test('sets cache policy according to signed delivery and asset type',()=>{
  assert.equal(videoCachePolicy({signed:false,asset:'segment.ts'}),'private, no-store')
  assert.match(videoCachePolicy({signed:true,asset:'index.m3u8'}),/s-maxage=30/)
  assert.match(videoCachePolicy({signed:true,asset:'segment.ts'}),/immutable/)
})
