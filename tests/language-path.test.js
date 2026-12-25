import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLanguagePath, summarizeLanguageProgress, validateLanguageGoal, normalizeCefrLevel } from '../server/language-path.js'

test('builds a bounded weekly plan from placement level',()=>{
 const plan=buildLanguagePath({level:'B1',language:'de',weeks:3,goal:'conversation'})
 assert.equal(plan.currentLevel,'B1');assert.equal(plan.targetLevel,'B2');assert.equal(plan.weekly.length,3);assert.equal(plan.language,'de')
})
test('normalizes invalid levels and clamps plan duration',()=>{
 assert.equal(normalizeCefrLevel('xx'),'A1')
 assert.equal(buildLanguagePath({weeks:40}).weeks,12)
})
test('summarizes score movement over recent attempts',()=>{
 assert.deepEqual(summarizeLanguageProgress([{score:75},{score:60}]),{attempts:2,latestScore:75,previousScore:60,delta:15,trend:'improving'})
 assert.equal(summarizeLanguageProgress([]).trend,'no_data')
})
test('validates goals and bounded durations',()=>{
 assert.equal(validateLanguageGoal({language:'de',goal:'work',weeks:8}).valid,true)
 assert.equal(validateLanguageGoal({language:'xx',goal:'x',weeks:8}).valid,false)
 assert.equal(validateLanguageGoal({language:'en',goal:'work',weeks:13}).valid,false)
})
