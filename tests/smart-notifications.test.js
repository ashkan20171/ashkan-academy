import test from 'node:test'
import assert from 'node:assert/strict'
import {getReminderCandidates,isQuietTime,validateNotificationPreferences} from '../server/smart-notifications.js'

test('validates notification preferences and rejects malformed times',()=>{
 assert.equal(validateNotificationPreferences({reminderTime:'20:15',quietStart:'23:00',quietEnd:'07:00'}).valid,true)
 assert.equal(validateNotificationPreferences({reminderTime:'25:90'}).valid,false)
})
test('supports quiet windows crossing midnight',()=>{
 assert.equal(isQuietTime('23:30','22:00','08:00'),true)
 assert.equal(isQuietTime('07:59','22:00','08:00'),true)
 assert.equal(isQuietTime('08:00','22:00','08:00'),false)
 assert.equal(isQuietTime('12:00','09:00','17:00'),true)
})
test('creates due-review and daily-goal reminders outside quiet hours',()=>{
 const reminders=getReminderCandidates({now:new Date('2026-12-24T20:00:00'),preferences:{reviewReminders:true,studyReminders:true,reminderTime:'19:00',quietStart:'22:00',quietEnd:'08:00'},dueReviews:[{id:7,title:'واژگان آلمانی'}],studyMinutes:10,dailyGoalMinutes:30})
 assert.equal(reminders.length,2);assert.match(reminders[0].message,/واژگان آلمانی/);assert.match(reminders[1].message,/20/)
})
test('does not send reminders during quiet hours or after goal completion',()=>{
 const quiet=getReminderCandidates({now:new Date('2026-12-24T23:00:00'),preferences:{quietStart:'22:00',quietEnd:'08:00',reminderTime:'19:00'},dueReviews:[{id:1}],dailyGoalMinutes:30})
 const done=getReminderCandidates({now:new Date('2026-12-24T20:00:00'),preferences:{quietStart:'22:00',quietEnd:'08:00',reminderTime:'19:00'},studyMinutes:30,dailyGoalMinutes:30})
 assert.equal(quiet.length,0);assert.equal(done.length,0)
})
