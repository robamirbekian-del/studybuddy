import { OPTIONS_PER_QUESTION } from './constants.js'

/**
 * Turn Claude's raw text reply into a JS object.
 * Structured outputs should already give us bare JSON, but we tolerate a
 * stray ```json fence or leading/trailing prose just in case.
 * Returns null if nothing parseable is found.
 */
export function extractJson(raw) {
  if (typeof raw !== 'string') return null
  const unfenced = raw.replace(/```(?:json)?/gi, '').trim()

  try {
    return JSON.parse(unfenced)
  } catch {
    // Fall back to the outermost {...} block, if there is one.
    const start = unfenced.indexOf('{')
    const end = unfenced.lastIndexOf('}')
    if (start === -1 || end <= start) return null
    try {
      return JSON.parse(unfenced.slice(start, end + 1))
    } catch {
      return null
    }
  }
}

const isNonEmptyString = v => typeof v === 'string' && v.trim().length > 0

/**
 * Check that `data` matches the quiz shape exactly:
 *   { title, questions: [{ question, options[4], correctIndex, explanation }] }
 *
 * Returns { ok: true, quiz } with trimmed, extra-key-free data, or
 * { ok: false, error } describing the first problem found.
 * If `expectedCount` is given, the number of questions must match it.
 */
export function validateQuiz(data, expectedCount) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'Quiz must be an object' }
  }
  if (!isNonEmptyString(data.title)) {
    return { ok: false, error: 'Quiz title is missing' }
  }
  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    return { ok: false, error: 'Quiz has no questions' }
  }
  if (expectedCount !== undefined && data.questions.length !== expectedCount) {
    return { ok: false, error: `Expected ${expectedCount} questions, got ${data.questions.length}` }
  }

  const questions = []
  for (let i = 0; i < data.questions.length; i++) {
    const q = data.questions[i]
    const label = `Question ${i + 1}`

    if (!q || typeof q !== 'object') return { ok: false, error: `${label} is not an object` }
    if (!isNonEmptyString(q.question)) return { ok: false, error: `${label} has no text` }
    if (!Array.isArray(q.options) || q.options.length !== OPTIONS_PER_QUESTION) {
      return { ok: false, error: `${label} must have exactly ${OPTIONS_PER_QUESTION} options` }
    }
    if (!q.options.every(isNonEmptyString)) {
      return { ok: false, error: `${label} has an empty option` }
    }
    // Duplicate options would make the "correct" answer ambiguous.
    const normalized = q.options.map(o => o.trim().toLowerCase())
    if (new Set(normalized).size !== normalized.length) {
      return { ok: false, error: `${label} has duplicate options` }
    }
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= OPTIONS_PER_QUESTION) {
      return { ok: false, error: `${label} has an invalid correctIndex` }
    }
    if (!isNonEmptyString(q.explanation)) {
      return { ok: false, error: `${label} has no explanation` }
    }

    questions.push({
      question: q.question.trim(),
      options: q.options.map(o => o.trim()),
      correctIndex: q.correctIndex,
      explanation: q.explanation.trim(),
    })
  }

  return { ok: true, quiz: { title: data.title.trim(), questions } }
}
