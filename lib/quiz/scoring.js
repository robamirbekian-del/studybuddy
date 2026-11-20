/**
 * Score a finished quiz.
 *
 * @param questions  validated quiz questions ({ correctIndex, ... })
 * @param answers    the option index the user picked for each question,
 *                   in order (null/undefined = not answered)
 * @returns { correct, total, percent, missed }
 *          `missed` lists every wrong/unanswered question with the user's pick,
 *          ready for the results-screen review.
 */
export function scoreQuiz(questions, answers) {
  const total = questions.length
  const missed = []
  let correct = 0

  questions.forEach((q, index) => {
    const selectedIndex = answers[index] ?? null
    if (selectedIndex === q.correctIndex) {
      correct++
    } else {
      missed.push({ index, question: q, selectedIndex })
    }
  })

  const percent = total === 0 ? 0 : Math.round((correct / total) * 100)
  return { correct, total, percent, missed }
}

/** Friendly headline for the results screen, matching the existing quiz page's tiers. */
export function resultMessage(percent) {
  if (percent >= 80) return { emoji: '🏆', text: 'Outstanding! You really know this material.' }
  if (percent >= 60) return { emoji: '🎉', text: "Great effort! A little more revision and you'll master it." }
  return { emoji: '📚', text: 'Keep studying — every attempt makes you sharper!' }
}
