import test from 'node:test'
import assert from 'node:assert/strict'
import { validateOrganization, validateJob, validateApplication, validateApplicationStatus, calculateSkillMatch } from '../server/employer-center.js'

test('organization validation accepts HTTPS and rejects insecure websites',()=>{
  const valid=validateOrganization({name:'Ashkan Labs',website:'https://example.com',industry:'Software',location:'Amsterdam',description:'A learning technology company.'})
  assert.equal(valid.error,undefined)
  assert.equal(valid.value.website,'https://example.com/')
  assert.match(validateOrganization({name:'Acme',website:'http://example.com'}).error,/HTTPS/)
  assert.ok(validateOrganization({name:'x'}).error)
  assert.ok(validateOrganization({name:'Valid Company',website:42}).error)
})

test('job validation enforces enumerations, salary range and bounded skills',()=>{
  const valid=validateJob({title:'Junior Frontend Developer',description:'Build accessible interfaces with a product team and collaborate with designers.',location:'Amsterdam',employmentType:'full_time',workMode:'hybrid',experienceLevel:'junior',salaryMin:30000,salaryMax:45000,currency:'EUR',skills:['JavaScript','CSS']})
  assert.equal(valid.error,undefined)
  assert.equal(valid.value.salaryMax,45000)
  assert.ok(validateJob({title:'Developer',description:'This is a sufficiently long job description for the role.',salaryMin:500,salaryMax:100}).error)
  assert.ok(validateJob({title:'Developer',description:'This is a sufficiently long job description for the role.',workMode:'anywhere'}).error)
})

test('application and employer status validation is bounded',()=>{
  assert.equal(validateApplication({coverLetter:'I am interested in this role.'}).value.coverLetter,'I am interested in this role.')
  assert.ok(validateApplication({coverLetter:'x'.repeat(3001)}).error)
  assert.deepEqual(validateApplicationStatus({status:'interview',note:'Please select a time.'}).value,{status:'interview',note:'Please select a time.'})
  assert.ok(validateApplicationStatus({status:'hired'}).error)
})

test('skill match is deterministic, case-insensitive and handles no requirements',()=>{
  assert.equal(calculateSkillMatch(['JavaScript','CSS','SQL'],['javascript','css']),67)
  assert.equal(calculateSkillMatch([],['JavaScript']),0)
  assert.equal(calculateSkillMatch(['JavaScript'],[]),0)
})
