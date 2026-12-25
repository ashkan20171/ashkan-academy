export function percentage(part, total) {
  const p = Number(part) || 0, t = Number(total) || 0
  return t > 0 ? Math.round((p / t) * 100) : 0
}

export function buildLearningOverview({ courses = [], enrollments = [], lessons = [], completedLessons = [], revenue = 0, activeStudents = 0 } = {}) {
  const totalCourses = courses.length
  const totalEnrollments = enrollments.length
  const completedEnrollments = enrollments.filter(item => item.status === 'completed').length
  const totalLessons = lessons.reduce((sum, item) => sum + (Number(item.lesson_count) || 0), 0)
  const completed = completedLessons.reduce((sum, item) => sum + (Number(item.completed_count) || 0), 0)
  return {
    courses: totalCourses, publishedCourses: courses.filter(item => item.status === 'published').length,
    enrollments: totalEnrollments, activeStudents: Number(activeStudents) || 0,
    completedEnrollments, completionRate: percentage(completedEnrollments, totalEnrollments),
    lessonCompletionRate: percentage(completed, totalLessons), lessons: totalLessons,
    completedLessons: completed, revenue: Number(revenue) || 0
  }
}

export function csvCell(value) {
  const text = String(value ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function toCsv(rows, columns) {
  return [columns.map(column => csvCell(column.label)).join(','), ...rows.map(row => columns.map(column => csvCell(row[column.key])).join(','))].join('\r\n')
}
