'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
export default function QuizPage() {
  const router = useRouter()

  const [quizData, setQuizData] = useState(null)
  const [currentQ, setCurrentQ] = useState(0)
  const [score, setScore] = useState(0)
  const [selected, setSelected] = useState(null)
  const [answered, setAnswered] = useState(false)
  const [answers, setAnswers] = useState([])
  const [showQuit, setShowQuit] = useState(false)
  const [showCongrats, setShowCongrats] = useState(false)
  const [finalScore, setFinalScore] = useState(0)

  useEffect(() => {
    const raw = sessionStorage.getItem('quizData')
    if (!raw) {
      router.push('/dashboard')
      return
    }
    setQuizData(JSON.parse(raw))
  }, [])

  if (!quizData) return null

  const questions = quizData.questions
  const total = questions.length
  const q = questions[currentQ]
  const keys = ['A', 'B', 'C', 'D']
  const progress = (currentQ / total) * 100

  function selectOption(idx) {
    if (answered) return
    setSelected(idx)
  }

  function handleSubmit() {
    if (selected === null) return
    const correct = selected === q.ans
    if (correct) setScore(prev => prev + 1)
    setAnswers(prev => [...prev, { selected, correct: q.ans, isCorrect: correct }])
    setAnswered(true)
  }

  async function handleNext() {
    if (currentQ + 1 < total) {
      setCurrentQ(prev => prev + 1)
      setSelected(null)
      setAnswered(false)
    } else {
      // Quiz finished — save to Supabase
      const finalPct = Math.round((score + (selected === q.ans ? 1 : 0)) / total * 100)
      const finalAnswers = [...answers, { selected, correct: q.ans, isCorrect: selected === q.ans }]

      await supabase.from('quiz_attempts').insert({
        user_id: quizData.userId,
        article_id: quizData.articleId,
        score: score + (selected === q.ans ? 1 : 0),
        total,
        pct: finalPct,
        questions: questions,
        answers: finalAnswers,
      })

      setFinalScore(finalPct)
      setShowCongrats(true)
    }
  }

  function getOptClass(idx) {
    if (!answered) return selected === idx ? 'opt sel' : 'opt'
    if (idx === q.ans) return 'opt ok'
    if (idx === selected) return 'opt bad'
    return 'opt done'
  }

  const pctColor = finalScore >= 80 ? 'var(--success)' : finalScore >= 60 ? 'var(--purple)' : 'var(--danger)'
  const emoji = finalScore >= 80 ? '🏆' : finalScore >= 60 ? '🎉' : '📚'
  const msg = finalScore >= 80
    ? 'Outstanding! You really know this material.'
    : finalScore >= 60
    ? "Great effort! A little more revision and you'll master it."
    : 'Keep studying — every attempt makes you sharper!'

  // ── CONGRATS SCREEN ──
  if (showCongrats) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <div className="topbar">
          <div className="topbar-logo">StudyBuddy<span>.</span></div>
        </div>
        <div className="congrats-inner">
          <span className="congrats-emoji">{emoji}</span>
          <h1 className="congrats-title">Congrats!</h1>
          <div className="congrats-pct" style={{ color: pctColor }}>{finalScore}%</div>
          <div className="congrats-frac">
            You got {score + (selected === q.ans ? 1 : 0)} out of {total} correct
          </div>
          <p className="congrats-msg">{msg}</p>
          <div className="congrats-btns">
            <button className="btn-outline" onClick={() => router.push('/dashboard')}>
              ← Back to Articles
            </button>
            <button
              className="btn-purple"
              style={{ width: 'auto', padding: '12px 24px' }}
              onClick={() => router.push('/dashboard')}
            >
              Try Again ↺
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── QUIT CONFIRMATION ──
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

      {/* TOPBAR */}
      <div className="topbar">
        <div className="topbar-logo">StudyBuddy<span>.</span></div>
        <div className="topbar-right">
          <span
            style={{ fontFamily: 'Sora', fontSize: '0.85rem', fontWeight: 700, background: 'var(--purple)', color: '#fff', padding: '5px 14px', borderRadius: 20 }}
          >
            Score: {score} / {total}
          </span>
          <button
            onClick={() => setShowQuit(true)}
            style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--danger)', background: 'none', border: '2px solid var(--danger)', borderRadius: 8, padding: '5px 12px', cursor: 'pointer' }}
          >
            Quit ✕
          </button>
        </div>
      </div>

      {/* QUIZ BODY */}
      <div className="body-wrap narrow">

        {/* Header */}
        <div className="quiz-header">
          <div className="quiz-meta">
            <div className="qtopic">{quizData.topic}</div>
            <div className="qprog">Question {currentQ + 1} of {total}</div>
          </div>
          <div className="score-box">
            <span className="snum">{score}</span>
            <span className="slbl">/ {total}</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="prog-wrap">
          <div className="prog-fill" style={{ width: `${progress}%` }}></div>
        </div>

        {/* Question card */}
        <div className="q-card">
          <div className="q-text">{q.q}</div>
          <div className="opts">
            {q.opts.map((opt, idx) => (
              <div
                key={idx}
                className={getOptClass(idx)}
                onClick={() => selectOption(idx)}
              >
                <div className="opt-letter">{keys[idx]}</div>
                <div className="opt-text">{opt}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="q-actions">
          <div className={`feedback ${answered ? (selected === q.ans ? 'ok' : 'bad') : ''}`}>
            {answered ? (selected === q.ans ? '✓ Correct!' : '✗ Not quite.') : ''}
          </div>
          {!answered ? (
            <button
              className="btn-submit"
              onClick={handleSubmit}
              disabled={selected === null}
            >
              Submit
            </button>
          ) : (
            <button className="btn-submit" onClick={handleNext}>
              {currentQ + 1 < total ? 'Next →' : 'See Results'}
            </button>
          )}
        </div>
      </div>

      {/* QUIT MODAL */}
      {showQuit && (
        <div className="overlay open" onClick={e => e.target === e.currentTarget && setShowQuit(false)}>
          <div className="modal" style={{ maxWidth: 400, textAlign: 'center' }}>
            <div style={{ fontSize: '2.8rem', marginBottom: 10 }}>🚪</div>
            <div className="modal-title">Are you sure you want to quit?</div>
            <div className="modal-sub" style={{ marginBottom: 22 }}>
              Your progress will be lost and this attempt won't be saved.
            </div>
            <div style={{ display: 'flex', gap: 9, justifyContent: 'center' }}>
              <button className="btn-cancel" onClick={() => setShowQuit(false)}>Keep Going</button>
              <button className="btn-danger-outline" onClick={() => router.push('/dashboard')}>Yes, Quit</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}