import test from 'node:test'
import assert from 'node:assert/strict'
import { validAcademyPageSlug, normalizeAcademyPageBlocks, normalizeAcademyMediaUrl } from '../server/academy-content.js'

test('academy page slugs accept safe lowercase URL segments',()=>{
  assert.equal(validAcademyPageSlug('about-us'),true)
  assert.equal(validAcademyPageSlug('a'),false)
  assert.equal(validAcademyPageSlug('../admin'),false)
  assert.equal(validAcademyPageSlug('hello world'),false)
})

test('page blocks allow text, headings and HTTPS links only',()=>{
  assert.deepEqual(normalizeAcademyPageBlocks([{type:'heading',text:'About'},{type:'text',text:'Welcome'},{type:'link',text:'Visit',url:'https://example.com'}]),[
    {type:'heading',text:'About'},{type:'text',text:'Welcome'},{type:'link',text:'Visit',url:'https://example.com/'}
  ])
  assert.equal(normalizeAcademyPageBlocks([{type:'html',text:'<script>alert(1)</script>'}]),null)
  assert.equal(normalizeAcademyPageBlocks([{type:'link',text:'Bad',url:'javascript:alert(1)'}]),null)
  assert.equal(normalizeAcademyPageBlocks(Array.from({length:41},()=>({type:'text',text:'x'}))),null)
})

test('media links require HTTPS and bounded URL length',()=>{
  assert.equal(normalizeAcademyMediaUrl('https://cdn.example.com/image.png'),'https://cdn.example.com/image.png')
  assert.equal(normalizeAcademyMediaUrl('http://example.com/a'),null)
  assert.equal(normalizeAcademyMediaUrl('javascript:alert(1)'),null)
  assert.equal(normalizeAcademyMediaUrl('not a url'),null)
})
