import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLearningOverview, percentage, csvCell, toCsv } from '../server/learning-analytics.js'

test('overview aggregates course and learning completion metrics', () => {
  const result = buildLearningOverview({
    courses: [{ status: 'published' }, { status: 'draft' }],
    enrollments: [{ status: 'completed' }, { status: 'active' }],
    lessons: [{ lesson_count: 3 }, { lesson_count: 1 }],
    completedLessons: [{ completed_count: 2 }, { completed_count: 1 }],
    revenue: 125000, activeStudents: 2
  })
  assert.deepEqual(result, { courses: 2, publishedCourses: 1, enrollments: 2, activeStudents: 2, completedEnrollments: 1, completionRate: 50, lessonCompletionRate: 75, lessons: 4, completedLessons: 3, revenue: 125000 })
})

test('zero denominators safely produce zero percentages', () => {
  assert.equal(percentage(3, 0), 0)
  assert.equal(buildLearningOverview().completionRate, 0)
})

test('CSV escapes delimiters, quotes and line breaks', () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""')
  assert.equal(toCsv([{ name: 'Ali, Jr', count: 2 }], [{ key: 'name', label: 'Name' }, { key: 'count', label: 'Count' }]), 'Name,Count\r\n"Ali, Jr",2')
})
