export function validateQuizPayload(payload) {
  if (!payload || typeof payload.title !== 'string' || payload.title.trim().length < 3 || payload.title.length > 180) return 'عنوان آزمون باید بین ۳ تا ۱۸۰ نویسه باشد.'
  if (!Number.isInteger(payload.durationMinutes) || payload.durationMinutes < 1 || payload.durationMinutes > 300) return 'مدت آزمون باید بین ۱ تا ۳۰۰ دقیقه باشد.'
  if (!Number.isInteger(payload.passingScore) || payload.passingScore < 0 || payload.passingScore > 100) return 'حدنصاب قبولی باید بین صفر تا ۱۰۰ باشد.'
  if (!Array.isArray(payload.questions) || payload.questions.length < 1 || payload.questions.length > 100) return 'آزمون باید حداقل یک و حداکثر ۱۰۰ سؤال داشته باشد.'
  for (const [index, question] of payload.questions.entries()) {
    if (typeof question.prompt !== 'string' || question.prompt.trim().length < 3 || question.prompt.length > 2000) return `متن سؤال ${index + 1} معتبر نیست.`
    if (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > 6 || question.options.some(option => typeof option !== 'string' || !option.trim() || option.length > 500)) return `گزینه‌های سؤال ${index + 1} معتبر نیستند.`
    if (!Number.isInteger(question.correctOption) || question.correctOption < 0 || question.correctOption >= question.options.length) return `پاسخ صحیح سؤال ${index + 1} معتبر نیست.`
    if (!Number.isInteger(question.points) || question.points < 1 || question.points > 100) return `امتیاز سؤال ${index + 1} باید بین ۱ تا ۱۰۰ باشد.`
  }
  return null
}

export function gradeAnswers(questions, answers) {
  const normalized = new Map()
  if (Array.isArray(answers)) for (const item of answers) {
    if (item && Number.isInteger(item.questionId) && Number.isInteger(item.optionIndex)) normalized.set(item.questionId, item.optionIndex)
  }
  let earned = 0
  let total = 0
  const details = questions.map(question => {
    total += question.points
    const selected = normalized.get(question.id)
    const correct = selected === question.correct_option
    if (correct) earned += question.points
    return { questionId: question.id, selectedOption: Number.isInteger(selected) ? selected : null, correct, earnedPoints: correct ? question.points : 0, totalPoints: question.points }
  })
  return { earned, total, percentage: total ? Math.round(earned / total * 100) : 0, details }
}
