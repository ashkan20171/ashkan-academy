export function scheduleNextReview({ repetitions = 0, easeFactor = 2.5, intervalDays = 0 }, quality) {
  if (!Number.isInteger(quality) || quality < 0 || quality > 5) throw new RangeError('quality must be an integer from 0 to 5')
  if (!Number.isInteger(repetitions) || repetitions < 0) throw new RangeError('repetitions must be a non-negative integer')
  const ease = Math.min(3, Math.max(1.3, Number(easeFactor) || 2.5))
  const previousInterval = Math.max(0, Math.min(365, Number(intervalDays) || 0))
  let nextRepetitions = repetitions
  let nextInterval
  let nextEase = ease
  if (quality < 3) {
    nextRepetitions = 0
    nextInterval = 1
  } else {
    nextRepetitions += 1
    nextInterval = nextRepetitions === 1 ? 1 : nextRepetitions === 2 ? 3 : Math.min(365, Math.max(1, Math.round(previousInterval * ease)))
    nextEase = Math.min(3, Math.max(1.3, ease + (0.1 - (5-quality)*(0.08+(5-quality)*0.02))))
  }
  return { repetitions: nextRepetitions, easeFactor: Number(nextEase.toFixed(2)), intervalDays: nextInterval }
}
