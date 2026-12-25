import test from 'node:test'
import assert from 'node:assert/strict'
import { validateCareerRoadmap, buildCareerRoadmap } from '../server/career-roadmap.js'

test('validates target role and optional target date',()=>{
  assert.equal(validateCareerRoadmap({targetRole:'Frontend Developer'}).value.targetRole,'Frontend Developer')
  assert.ok(validateCareerRoadmap({targetRole:'x'}).error)
  assert.ok(validateCareerRoadmap({targetRole:'Developer',targetDate:'not-a-date'}).error)
})
test('deduplicates focus skills and rejects oversized lists',()=>{
  assert.deepEqual(validateCareerRoadmap({targetRole:'Developer',focusSkills:['React','React']}).value.focusSkills,['React'])
  assert.ok(validateCareerRoadmap({targetRole:'Developer',focusSkills:Array(21).fill('Skill')}).error)
})
test('builds ordered roadmap with skill gaps and level-adjusted duration',()=>{
  const plan=buildCareerRoadmap({targetRole:'Frontend Developer',currentLevel:'beginner',profileSkills:['HTML'],assessmentSkills:{react:{score:40,label:'React'}},focusSkills:['TypeScript']})
  assert.deepEqual(plan.skillGaps,['TypeScript','React'])
  assert.equal(plan.milestones.length,4)
  assert.ok(plan.milestones.every((item,index)=>item.order===index+1))
  assert.equal(plan.estimatedWeeks,6)
})
test('does not report already-known focus skills as gaps',()=>{
  const plan=buildCareerRoadmap({targetRole:'Developer',profileSkills:['React'],focusSkills:['React']})
  assert.deepEqual(plan.skillGaps,[])
})
