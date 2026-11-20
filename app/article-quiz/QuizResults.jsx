'use client'

import { useEffect, useRef } from 'react'
import { scoreQuiz, resultMessage } from '@/lib/quiz/scoring'

const LETTERS = ['A', 'B', 'C', 'D']

export default function QuizResults({ quiz, answers, onRetake, onNewArticle }) {
  const { correct, total, percent, missed } = scoreQuiz(quiz.questions, answers)
  const { emoji, text } = resultMessage(percent)
  const pctColor = percent >= 80 ? 'var(--success)' : percent >= 60 ? 'var(--purple)' : 'var(--danger)'
  const headingRef = useRef(null)

  useEffect(() => { headingRef.current?.focus() }, [])

  return (
    <div className="aq-results">
      <span className="congrats-emoji" aria-hidden="true">{emoji}</span>
      <h1 className="congrats-title" ref={headingRef} tabIndex={-1}>Quiz complete!</h1>
      <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--mid)', marginBottom: 10 }}>
        {quiz.title}
      </div>
      <div className="congrats-pct" style={{ color: pctColor }}>{percent}%</div>
      <p className="congrats-frac">You got {correct} out of {total} correct</p>
      <p className="congrats-msg" style={{ margin: '0 auto 28px' }}>{text}</p>

      <div className="congrats-btns">
        <button type="button" className="btn-outline" onClick={onRetake}>Retake quiz ↺</button>
        <button type="button" className="btn-purple" style={{ width: 'auto', padding: '12px 24px', marginTop: 0 }} onClick={onNewArticle}>
          Try a new article
        </button>
      </div>

      {missed.length === 0 ? (
        <p className="aq-perfect">🎯 Perfect score — nothing to review!</p>
      ) : (
        <section className="aq-review" aria-labelledby="aq-review-title">
          <h2 id="aq-review-title">Review: {missed.length} missed question{missed.length > 1 ? 's' : ''}</h2>
          <ol>
            {missed.map(({ index, question, selectedIndex }) => (
              <li key={index}>
                <div className="rq">Q{index + 1}: {question.question}</div>
                <div className="ra bad">
                  ✗ You answered: {selectedIndex !== null ? `${LETTERS[selectedIndex]}. ${question.options[selectedIndex]}` : '—'}
                </div>
                <div className="ra ok">
                  ✓ Correct: {LETTERS[question.correctIndex]}. {question.options[question.correctIndex]}
                </div>
                <div className="rx">{question.explanation}</div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
