import test from 'node:test'
import assert from 'node:assert/strict'
import {buildStudySchedule,summarizeStudyHabit,validateSchedulerPreferences,validateStudySession} from '../server/learning-scheduler.js'

test('creates a weekly schedule only on selected study days and includes due reviews',()=>{
 const plan=buildStudySchedule({dailyGoalMinutes:40,studyDays:[2,4],dueReviews:[{id:1,title:'Vocabulary'}],startDate:new Date('2026-12-21T00:00:00Z')})
 assert.equal(plan.length,7);assert.equal(plan[0].isStudyDay,true);assert.equal(plan[0].tasks[0].type,'review');assert.equal(plan[1].goalMinutes,0)
})
test('validates daily goal and selected weekdays',()=>{
 assert.equal(validateSchedulerPreferences({dailyGoalMinutes:45,studyDays:[1,3]}).valid,true)
 assert.equal(validateSchedulerPreferences({dailyGoalMinutes:5,studyDays:[1]}).valid,false)
 assert.equal(validateSchedulerPreferences({dailyGoalMinutes:30,studyDays:[]}).valid,false)
})
test('summarizes daily study time and consecutive-day streak',()=>{
 const now=new Date('2026-12-24T12:00:00Z'),sessions=[{study_date:'2026-12-24',duration_minutes:20},{study_date:'2026-12-23',duration_minutes:30},{study_date:'2026-12-22',duration_minutes:15}]
 const result=summarizeStudyHabit(sessions,30,now);assert.equal(result.todayMinutes,20);assert.equal(result.streak,3);assert.equal(result.goalProgress,67)
})
test('validates study session duration and note length',()=>{
 assert.equal(validateStudySession({durationMinutes:25,note:'Reading'}).valid,true)
 assert.equal(validateStudySession({durationMinutes:0}).valid,false)
})
