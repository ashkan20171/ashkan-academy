import test from 'node:test'
import assert from 'node:assert/strict'
import { SKILL_QUESTIONS, validateAssessmentAnswers, scoreAssessment, recommendCareerPaths, buildAdaptivePlan } from '../server/adaptive-learning.js'

const perfectAnswers = SKILL_QUESTIONS.map(question=>({questionId:question.id,option:question.answer}))

test('diagnostic assessment rejects incomplete, duplicate and invalid answers',()=>{
  assert.ok(validateAssessmentAnswers(perfectAnswers.slice(1)).error)
  assert.ok(validateAssessmentAnswers([...perfectAnswers,{...perfectAnswers[0]}]).error)
  assert.ok(validateAssessmentAnswers(perfectAnswers.map((item,index)=>index===0?{...item,option:9}:item)).error)
})

test('diagnostic assessment calculates total and per-skill scores',()=>{
  const result=scoreAssessment(perfectAnswers)
  assert.equal(result.score,100)
  assert.equal(result.totalCorrect,10)
  assert.equal(result.skills.web.score,100)
  assert.equal(result.skills.communication.correct,2)
})

test('career recommendations are ranked by skill match and never return answer keys',()=>{
  const result=scoreAssessment(perfectAnswers)
  const paths=recommendCareerPaths(result.skills)
  assert.ok(paths.length>=3)
  assert.equal(paths[0].match,100)
  assert.equal('answer' in paths[0],false)
})

test('adaptive plan prioritizes weak skills and course/quiz gaps',()=>{
  const plan=buildAdaptivePlan({skills:{web:{score:25,label:'توسعه وب'},data:{score:50,label:'داده'}},progress:20,quizAverage:40})
  assert.ok(plan.length>=3)
  assert.match(plan[0].title,/توسعه وب/)
  assert.ok(plan.some(item=>item.skill==='course-progress'))
  assert.ok(plan.some(item=>item.skill==='assessment'))
})
