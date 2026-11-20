// Run with: npm test   (uses Node's built-in test runner, no extra dependencies)
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { extractJson, validateQuiz } from '../lib/quiz/validateQuiz.js'
import { scoreQuiz, resultMessage } from '../lib/quiz/scoring.js'

const makeQuestion = (overrides = {}) => ({
  question: 'What colour is the sky in the article?',
  options: ['Blue', 'Green', 'Red', 'Yellow'],
  correctIndex: 0,
  explanation: 'The article says the sky is blue.',
  ...overrides,
})
const makeQuiz = (overrides = {}) => ({
  title: 'Sky Facts',
  questions: [makeQuestion(), makeQuestion({ question: 'Second?', correctIndex: 2 })],
  ...overrides,
})

describe('extractJson', () => {
  test('parses plain JSON', () => {
    assert.deepEqual(extractJson('{"a":1}'), { a: 1 })
  })
  test('strips markdown code fences', () => {
    assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 })
  })
  test('finds JSON surrounded by prose', () => {
    assert.deepEqual(extractJson('Here you go: {"a":1} Enjoy!'), { a: 1 })
  })
  test('returns null for garbage or non-strings', () => {
    assert.equal(extractJson('not json at all'), null)
    assert.equal(extractJson('{"a":'), null)
    assert.equal(extractJson(undefined), null)
  })
})

describe('validateQuiz', () => {
  test('accepts a valid quiz and trims strings', () => {
    const result = validateQuiz(makeQuiz({ title: '  Sky Facts  ' }), 2)
    assert.equal(result.ok, true)
    assert.equal(result.quiz.title, 'Sky Facts')
    assert.equal(result.quiz.questions.length, 2)
  })

  test('drops unexpected extra keys', () => {
    const quiz = makeQuiz({ extra: true, questions: [makeQuestion({ hint: 'x' })] })
    const result = validateQuiz(quiz)
    assert.equal(result.ok, true)
    assert.deepEqual(Object.keys(result.quiz), ['title', 'questions'])
    assert.deepEqual(Object.keys(result.quiz.questions[0]), ['question', 'options', 'correctIndex', 'explanation'])
  })

  test('rejects non-objects and arrays', () => {
    assert.equal(validateQuiz(null).ok, false)
    assert.equal(validateQuiz('quiz').ok, false)
    assert.equal(validateQuiz([]).ok, false)
  })

  test('rejects a missing or blank title', () => {
    assert.equal(validateQuiz(makeQuiz({ title: undefined })).ok, false)
    assert.equal(validateQuiz(makeQuiz({ title: '   ' })).ok, false)
  })

  test('rejects missing or empty questions', () => {
    assert.equal(validateQuiz(makeQuiz({ questions: undefined })).ok, false)
    assert.equal(validateQuiz(makeQuiz({ questions: [] })).ok, false)
  })

  test('rejects the wrong number of questions when a count is expected', () => {
    const result = validateQuiz(makeQuiz(), 5)
    assert.equal(result.ok, false)
    assert.match(result.error, /Expected 5/)
  })

  test('requires exactly 4 non-empty, distinct options', () => {
    const bad = [
      ['A', 'B', 'C'],
      ['A', 'B', 'C', 'D', 'E'],
      ['A', 'B', '', 'D'],
      ['A', 'B', 'C', 4],
      ['Blue', 'blue ', 'C', 'D'],
      'A,B,C,D',
    ]
    for (const options of bad) {
      const result = validateQuiz(makeQuiz({ questions: [makeQuestion({ options })] }))
      assert.equal(result.ok, false, `should reject options ${JSON.stringify(options)}`)
    }
  })

  test('requires correctIndex to be an integer from 0 to 3', () => {
    for (const correctIndex of [-1, 4, 1.5, '0', null, undefined]) {
      const result = validateQuiz(makeQuiz({ questions: [makeQuestion({ correctIndex })] }))
      assert.equal(result.ok, false, `should reject correctIndex ${correctIndex}`)
    }
    assert.equal(validateQuiz(makeQuiz({ questions: [makeQuestion({ correctIndex: 3 })] })).ok, true)
  })

  test('requires question text and an explanation', () => {
    assert.equal(validateQuiz(makeQuiz({ questions: [makeQuestion({ question: '' })] })).ok, false)
    assert.equal(validateQuiz(makeQuiz({ questions: [makeQuestion({ explanation: undefined })] })).ok, false)
  })

  test('reports which question is broken', () => {
    const quiz = makeQuiz({ questions: [makeQuestion(), makeQuestion({ correctIndex: 9 })] })
    assert.match(validateQuiz(quiz).error, /Question 2/)
  })
})

describe('scoreQuiz', () => {
  const questions = [
    makeQuestion({ correctIndex: 0 }),
    makeQuestion({ correctIndex: 1 }),
    makeQuestion({ correctIndex: 2 }),
    makeQuestion({ correctIndex: 3 }),
  ]

  test('perfect score', () => {
    const r = scoreQuiz(questions, [0, 1, 2, 3])
    assert.deepEqual({ correct: r.correct, total: r.total, percent: r.percent }, { correct: 4, total: 4, percent: 100 })
    assert.deepEqual(r.missed, [])
  })

  test('partial score lists missed questions with the user’s answer', () => {
    const r = scoreQuiz(questions, [0, 0, 2, 1])
    assert.equal(r.correct, 2)
    assert.equal(r.percent, 50)
    assert.deepEqual(r.missed.map(m => [m.index, m.selectedIndex]), [[1, 0], [3, 1]])
    assert.equal(r.missed[0].question, questions[1])
  })

  test('unanswered questions count as missed', () => {
    const r = scoreQuiz(questions, [0])
    assert.equal(r.correct, 1)
    assert.equal(r.missed.length, 3)
    assert.equal(r.missed[0].selectedIndex, null)
  })

  test('rounds the percentage', () => {
    assert.equal(scoreQuiz(questions.slice(0, 3), [0, 1, 0]).percent, 67)
  })

  test('handles an empty quiz without dividing by zero', () => {
    assert.equal(scoreQuiz([], []).percent, 0)
  })
})

describe('resultMessage', () => {
  test('uses the same tiers as the main quiz page', () => {
    assert.equal(resultMessage(80).emoji, '🏆')
    assert.equal(resultMessage(79).emoji, '🎉')
    assert.equal(resultMessage(60).emoji, '🎉')
    assert.equal(resultMessage(59).emoji, '📚')
  })
})
