'use client'

import { useState, useEffect, useRef } from 'react'

const LETTERS = ['A', 'B', 'C', 'D']

/**
 * Plays the quiz one question at a time.
 * Parent remounts this (via `key`) for a retake, which resets all state.
 */
export default function QuizRunner({ quiz, difficulty, onFinish }) {
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState(null)
  const [answers, setAnswers] = useState([]) // chosen option index per question
  const questionRef = useRef(null)
  const nextRef = useRef(null)

  const total = quiz.questions.length
  const q = quiz.questions[current]
  const answered = answers.length > current
  const isCorrect = answered && answers[current] === q.correctIndex
  const score = answers.filter((a, i) => a === quiz.questions[i].correctIndex).length
  const isLast = current + 1 === total

  // Move focus to each new question so keyboard and screen-reader users start there.
  useEffect(() => { questionRef.current?.focus() }, [current])
  // After answering, focus "Next" so Enter/Space continues.
  useEffect(() => { if (answered) nextRef.current?.focus() }, [answered])

  function submitAnswer(e) {
    e.preventDefault()
    if (selected === null || answered) return
    setAnswers(prev => [...prev, selected])
  }

  function next() {
    if (isLast) {
      onFinish(answers)
    } else {
      setCurrent(c => c + 1)
      setSelected(null)
    }
  }

  function optClass(idx) {
    if (!answered) return selected === idx ? 'opt sel' : 'opt'
    if (idx === q.correctIndex) return 'opt ok'
    if (idx === answers[current]) return 'opt bad'
    return 'opt done'
  }

  return (
    <>
      <div className="quiz-header">
        <div className="quiz-meta">
          <div className="qtopic">{quiz.title}</div>
          <div className="qprog">Question {current + 1} of {total}</div>
        </div>
        <div className="score-box" aria-label={`Score: ${score} of ${total}`}>
          <span className="snum" aria-hidden="true">{score}</span>
          <span className="slbl" aria-hidden="true">/ {total}</span>
        </div>
      </div>

      <div
        className="prog-wrap"
        role="progressbar"
        aria-label="Quiz progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answers.length}
      >
        <div className="prog-fill" style={{ width: `${(answers.length / total) * 100}%` }}></div>
      </div>

      <form onSubmit={submitAnswer}>
        <div className={`q-card difficulty-${difficulty}`}>
          {/* The heading names the radio group and receives focus on each new question. */}
          <fieldset className="opts-fieldset" aria-labelledby="aq-question">
            <h2 id="aq-question" className="q-text" ref={questionRef} tabIndex={-1}>{q.question}</h2>
            <div className="opts">
              {q.options.map((opt, idx) => (
                <label key={idx} className={optClass(idx)}>
                  <input
                    type="radio"
                    className="sr-only"
                    name={`q-${current}`}
                    value={idx}
                    checked={(answered ? answers[current] : selected) === idx}
                    onChange={() => setSelected(idx)}
                    disabled={answered}
                  />
                  <span className="opt-letter" aria-hidden="true">{LETTERS[idx]}</span>
                  <span className="opt-text">{opt}</span>
                  {answered && idx === q.correctIndex && <span className="opt-mark">✓ Correct answer</span>}
                  {answered && idx === answers[current] && !isCorrect && <span className="opt-mark">✗ Your answer</span>}
                </label>
              ))}
            </div>
          </fieldset>

          {/* Announced to screen readers as soon as it appears. */}
          <div role="status" aria-live="polite">
            {answered && (
              <div className={`aq-explain ${isCorrect ? 'ok' : 'bad'}`}>
                <strong>{isCorrect ? '✓ Correct!' : `✗ Not quite — the answer is ${LETTERS[q.correctIndex]}.`}</strong>{' '}
                {q.explanation}
              </div>
            )}
          </div>
        </div>

        <div className="q-actions">
          <div className={`feedback ${answered ? (isCorrect ? 'ok' : 'bad') : ''}`} aria-hidden="true">
            {answered ? (isCorrect ? '✓ Correct!' : '✗ Not quite.') : ''}
          </div>
          {!answered ? (
            <button type="submit" className="btn-submit" disabled={selected === null}>Submit</button>
          ) : (
            <button type="button" className="btn-submit" ref={nextRef} onClick={next}>
              {isLast ? 'See Results' : 'Next →'}
            </button>
          )}
        </div>
      </form>
    </>
  )
}
