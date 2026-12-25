import test from 'node:test'
import assert from 'node:assert/strict'
import { validatePost, validateComment } from '../server/community.js'

test('community post validation trims valid content',()=>{
  assert.deepEqual(validatePost({title:'  پرسش من  ',body:'  متن کامل پرسش  '}),{valid:true,title:'پرسش من',body:'متن کامل پرسش'})
})
test('community post rejects short and oversized fields',()=>{
  assert.equal(validatePost({title:'ab',body:'متن کافی'}).valid,false)
  assert.equal(validatePost({title:'عنوان مناسب',body:'x'.repeat(4001)}).valid,false)
})
test('community comment validates body boundaries',()=>{
  assert.deepEqual(validateComment({body:' پاسخ ' }),{valid:true,body:'پاسخ'})
  assert.equal(validateComment({body:'x'}).valid,false)
  assert.equal(validateComment({body:'x'.repeat(1501)}).valid,false)
})
