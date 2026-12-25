import test from 'node:test'
import assert from 'node:assert/strict'
import { getAssessmentQuestions, scoreAssessment, validateAssessment } from '../server/language-assessment.js'

test('returns localized question sets without exposing answer keys',()=>{
  for(const language of ['en','de','fa','ar']){
    const questions=getAssessmentQuestions(language)
    assert.equal(questions.length,8)
    assert.ok(questions.every(q=>q.options.length===3 && !('answer' in q)))
  }
})
test('scores answers and estimates a CEFR band',()=>{
  const answers={'1':'goes','2':'watched','3':'since','4':'to meeting','5':'had','6':'was finished','7':'unwilling','8':'would have come'}
  const result=scoreAssessment('en',answers)
  assert.equal(result.score,100)
  assert.equal(result.level,'C1')
  assert.equal(result.correct,8)
})
test('requires a supported language and all eight answers',()=>{
  assert.equal(validateAssessment('xx',{}).valid,false)
  assert.equal(validateAssessment('en',{'1':'goes'}).valid,false)
})
test('identifies lower-level weak areas from answer patterns',()=>{
  const result=scoreAssessment('de',{'1':'komme','2':'haben','3':'mit'})
  assert.ok(result.weakAreas.includes('B2'))
})
