import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeProbeMetadata } from '../server/video-processing-utils.js'

test('normalizes valid ffprobe metadata and bounds dimensions and duration',()=>{
  assert.deepEqual(normalizeProbeMetadata({format:{duration:'123.456'},streams:[{codec_type:'audio'},{codec_type:'video',width:1920,height:1080}]}),{durationSeconds:123.5,width:1920,height:1080})
  assert.deepEqual(normalizeProbeMetadata({format:{duration:'-1'},streams:[{codec_type:'video',width:99999,height:0}]}),{durationSeconds:null,width:null,height:null})
})

test('rejects absent or malformed ffprobe metadata',()=>{
  assert.equal(normalizeProbeMetadata(null),null)
  assert.equal(normalizeProbeMetadata({streams:[]}),null)
})
