// Shared limits for the Article to Quiz feature.
// Imported by both the page (for instant UI feedback) and the API route
// (the server re-checks everything — never trust the browser).

export const MIN_ARTICLE_CHARS = 200
export const MAX_ARTICLE_CHARS = 20000

export const QUESTION_COUNTS = [5, 10, 15]
export const DIFFICULTIES = ['easy', 'medium', 'hard']

export const OPTIONS_PER_QUESTION = 4
