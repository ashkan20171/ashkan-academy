import test from 'node:test'
import assert from 'node:assert/strict'
import { buildHlsArguments, selectHlsVariants, resolveHlsAsset } from '../server/hls.js'

test('selects only renditions not exceeding source height',()=>{
  assert.deepEqual(selectHlsVariants(360).map(x=>x.name),['360p'])
  assert.deepEqual(selectHlsVariants(1080).map(x=>x.name),['360p','720p','1080p'])
  assert.deepEqual(selectHlsVariants(480).map(x=>x.name),['360p'])
  assert.deepEqual(selectHlsVariants(0),[])
})
test('builds bounded HLS VOD arguments with a master playlist',()=>{
  const args=buildHlsArguments('/tmp/source.mp4','/tmp/out',1080)
  assert.ok(args.includes('master.m3u8'))
  assert.ok(args.includes('independent_segments'))
  assert.ok(args.includes('v:0,a:0,name:360p v:1,a:1,name:720p v:2,a:2,name:1080p'))
  assert.ok(args.some(x=>x.includes('%v/segment_%05d.ts')))
})
test('resolves safe HLS assets and rejects traversal',()=>{
  assert.equal(resolveHlsAsset('/srv/hls','360p/index.m3u8'),'/srv/hls/360p/index.m3u8')
  assert.equal(resolveHlsAsset('/srv/hls','../secret'),null)
  assert.equal(resolveHlsAsset('/srv/hls','360p\\\\secret'),null)
  assert.equal(resolveHlsAsset('/srv/hls',''),null)
})
