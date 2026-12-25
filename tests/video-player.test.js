import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeVideoSource, normalizeCaptionSource, buildVideoEmbed } from '../server/video-player.js'

test('accepts supported HTTPS video providers and direct media files', () => {
  assert.deepEqual(normalizeVideoSource('https://youtu.be/abcdefghijk'), { provider: 'youtube', id: 'abcdefghijk' })
  assert.deepEqual(normalizeVideoSource('https://vimeo.com/12345678'), { provider: 'vimeo', id: '12345678' })
  assert.equal(normalizeVideoSource('https://cdn.example.org/lesson.mp4').provider, 'file')
  assert.match(buildVideoEmbed('https://youtube.com/watch?v=abcdefghijk'), /youtube-nocookie\.com/)
})

test('rejects unsafe or unsupported video URLs', () => {
  for (const value of ['http://cdn.example.org/a.mp4', 'javascript:alert(1)', 'https://evil.example/embed/abcdefghijk', 'https://user:pass@vimeo.com/12345678', 'not a url']) assert.equal(normalizeVideoSource(value), null)
})

test('accepts only HTTPS WebVTT caption sources', () => {
  assert.match(normalizeCaptionSource('https://cdn.example.org/fa.vtt'), /fa\.vtt$/)
  assert.equal(normalizeCaptionSource('http://cdn.example.org/fa.vtt'), null)
  assert.equal(normalizeCaptionSource('https://cdn.example.org/subtitle.srt'), null)
})
