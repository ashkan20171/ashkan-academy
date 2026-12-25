import test from 'node:test'
import assert from 'node:assert/strict'
import { validateCareerProfile, validatePortfolioItem, validateInterviewStart, validateInterviewAnswer } from '../server/career-center.js'

test('career profile accepts bounded structured resume data and rejects oversized fields',()=>{
  const valid=validateCareerProfile({headline:'Frontend Developer',summary:'I build accessible web apps.',skills:['JavaScript','CSS'],languages:['English B2'],experience:[{title:'Developer',company:'Example',period:'2024-2025',description:'Built UI'}],education:[{degree:'BSc',institution:'University',period:'2020-2024',description:''}]})
  assert.equal(valid.error,undefined)
  assert.equal(valid.value.experience.length,1)
  assert.ok(validateCareerProfile({summary:'x'.repeat(4000)}).error)
  assert.ok(validateCareerProfile({skills:Array(50).fill('skill')}).error)
})

test('portfolio links must be HTTPS and fields are bounded',()=>{
  assert.equal(validatePortfolioItem({title:'Learning app',url:'https://example.com',technologies:['Vite']}).value.url,'https://example.com/')
  assert.match(validatePortfolioItem({title:'My app',url:'http://example.com'}).error,/HTTPS/)
  assert.ok(validatePortfolioItem({title:'x'}).error)
})

test('mock interview settings and answers are validated',()=>{
  assert.deepEqual(validateInterviewStart({targetRole:'Backend Developer',language:'de',level:'advanced',interviewType:'technical'}).value,{targetRole:'Backend Developer',language:'de',level:'advanced',interviewType:'technical'})
  assert.ok(validateInterviewStart({targetRole:'X',language:'xx'}).error)
  assert.ok(validateInterviewAnswer({answer:'short'}).error)
  assert.equal(validateInterviewAnswer({answer:'A detailed example answer.'}).value,'A detailed example answer.')
})
