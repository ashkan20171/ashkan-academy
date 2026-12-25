import test from 'node:test'
import assert from 'node:assert/strict'
import { validateProjectRubric, validateRubricScores } from '../server/project-learning.js'

test('accepts rubric whose criteria total exactly equals project score',()=>{
 const result=validateProjectRubric([{title:'Quality',maxPoints:40},{title:'Documentation',maxPoints:60}],100)
 assert.equal(result.value.length,2)
})
test('rejects invalid, duplicate or unbalanced rubric criteria',()=>{
 assert.ok(validateProjectRubric([{title:'x',maxPoints:100}],100).error)
 assert.ok(validateProjectRubric([{title:'Quality',maxPoints:40},{title:'quality',maxPoints:60}],100).error)
 assert.ok(validateProjectRubric([{title:'Quality',maxPoints:40}],100).error)
})
test('validates rubric scores and calculates the total',()=>{
 const criteria=[{id:1,max_points:40},{id:2,max_points:60}]
 const result=validateRubricScores([{criterionId:1,score:35},{criterionId:2,score:50}],criteria)
 assert.equal(result.total,85)
 assert.ok(validateRubricScores([{criterionId:1,score:41},{criterionId:2,score:50}],criteria).error)
 assert.ok(validateRubricScores([{criterionId:1,score:35}],criteria).error)
})
test('allows legacy assignments without a rubric',()=>{
 assert.deepEqual(validateProjectRubric(undefined,100).value,[])
 assert.equal(validateRubricScores([],[]).value,null)
})
