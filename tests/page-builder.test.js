import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePageDraft, serializePageDraft, movePageBlock } from '../src/page-builder.js'

test('page draft round-trips heading, text and HTTPS link syntax', () => {
  const blocks = parsePageDraft('# Welcome\nA short introduction\nlink|Explore|https://example.com')
  assert.deepEqual(blocks, [
    { type: 'heading', text: 'Welcome' },
    { type: 'text', text: 'A short introduction' },
    { type: 'link', text: 'Explore', url: 'https://example.com' }
  ])
  assert.deepEqual(parsePageDraft(serializePageDraft(blocks)), blocks)
})

test('page blocks can be reordered without mutating original data', () => {
  const original = [{ type: 'text', text: 'A' }, { type: 'text', text: 'B' }]
  assert.deepEqual(movePageBlock(original, 0, 1), [original[1], original[0]])
  assert.deepEqual(original, [{ type: 'text', text: 'A' }, { type: 'text', text: 'B' }])
  assert.equal(movePageBlock(original, -1, 0), original)
})
