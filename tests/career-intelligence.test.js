import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeCareerFit, buildTalentSnapshot } from '../server/career-intelligence.js'
test('career fit uses normalized profile and project skills with transparent gaps',()=>{
 const rows=analyzeCareerFit({skills:['React'],projects:[{technologies:['TypeScript']}]},[
  {id:1,title:'Frontend',skills:['react','TypeScript','SQL']},{id:2,title:'Designer',skills:['Figma']}])
 assert.equal(rows[0].jobId,1);assert.equal(rows[0].skillMatch,67)
 assert.deepEqual(rows[0].missingSkills,['SQL']);assert.equal(rows[1].skillMatch,0)
})
test('talent snapshot calculates profile completeness and next steps',()=>{
 const result=buildTalentSnapshot({headline:'Developer',skills:['React']},[{technologies:['TypeScript']}])
 assert.equal(result.profileCompleteness,50);assert.equal(result.approvedProjectCount,1)
 assert.ok(result.skills.includes('TypeScript'));assert.equal(result.nextSteps.length,3)
})
test('career intelligence handles empty data',()=>{
 assert.deepEqual(analyzeCareerFit({},[]),[])
 assert.equal(buildTalentSnapshot({},[]).profileCompleteness,0)
})
