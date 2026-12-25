import test from 'node:test'
import assert from 'node:assert/strict'
import { validateVerification, validateInterview, buildRuleBasedJobAnalysis, buildCandidateReadiness, validateProjectReview } from '../server/hiring-center.js'

test('company verification validates legal identity and business email',()=>{
  assert.equal(validateVerification({legalName:'Ashkan Labs GmbH',businessEmail:'hr@ashkan.example',registrationReference:'HRB 123'}).value.legalName,'Ashkan Labs GmbH')
  assert.ok(validateVerification({legalName:'x',businessEmail:'not-an-email'}).error)
  assert.ok(validateVerification({legalName:'Valid Company',businessEmail:'hr@example.com',registrationReference:'x'.repeat(121)}).error)
})

test('interview scheduling requires a future bounded slot and HTTPS meeting URL',()=>{
  const start=new Date(Date.now()+60*60_000).toISOString()
  const end=new Date(Date.now()+90*60_000).toISOString()
  assert.equal(validateInterview({startsAt:start,endsAt:end,meetingUrl:'https://meet.example/room'}).value.meetingUrl,'https://meet.example/room')
  assert.ok(validateInterview({startsAt:end,endsAt:start}).error)
  assert.ok(validateInterview({startsAt:start,endsAt:end,meetingUrl:'http://meet.example'}).error)
  assert.ok(validateInterview({startsAt:new Date(Date.now()-60_000).toISOString(),endsAt:end}).error)
})

test('rule-based job analysis reports matching and missing skills without a hiring verdict',()=>{
  const result=buildRuleBasedJobAnalysis({skills:['JavaScript','React','SQL']},{skills:['javascript','React','CSS']})
  assert.equal(result.score,67)
  assert.deepEqual(result.matchedSkills,['JavaScript','React'])
  assert.deepEqual(result.missingSkills,['SQL'])
  assert.match(result.summary,/نباید مبنای تصمیم خودکار استخدام/)
})


test('candidate readiness explains skill gaps and profile completeness without hiring verdicts',()=>{
  const result=buildCandidateReadiness({skills:['React','TypeScript','SQL']},{headline:'Frontend Developer',skills:['react'],summary:'Build web apps',experience:[],education:[],languages:['English'],portfolio:[]})
  assert.equal(result.skillMatch,33)
  assert.deepEqual(result.matchedSkills,['React'])
  assert.deepEqual(result.missingSkills,['TypeScript','SQL'])
  assert.equal(result.profileCompleteness,50)
  assert.ok(result.suggestions.length>=2)
  assert.match(result.disclaimer,/تضمین‌کننده استخدام نیست/)
})

test('candidate readiness handles empty job skills and empty resume safely',()=>{
  const result=buildCandidateReadiness({skills:[]},{})
  assert.equal(result.skillMatch,0)
  assert.equal(result.profileCompleteness,0)
  assert.equal(result.sections.length,6)
  assert.ok(result.suggestions.length>0)
})


test('employer project review validates bounded scores, feedback and interest status',()=>{
 const valid=validateProjectReview({technicalDepth:5,documentation:4,presentation:3,feedback:'Clear architecture and thoughtful implementation with useful documentation.',interestStatus:'follow_up'})
 assert.equal(valid.value.technicalDepth,5)
 assert.equal(valid.value.interestStatus,'follow_up')
 assert.ok(validateProjectReview({technicalDepth:6,documentation:4,presentation:3,feedback:'This feedback is long enough to pass.'}).error)
 assert.ok(validateProjectReview({technicalDepth:3,documentation:4,presentation:3,feedback:'short'}).error)
 assert.ok(validateProjectReview({technicalDepth:3,documentation:4,presentation:3,feedback:'This feedback is long enough to pass.',interestStatus:'hire'}).error)
})
