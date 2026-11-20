'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'
import { apiKeyHeaders } from '@/lib/apiKey'
import ArticleForm from './ArticleForm'
import QuizRunner from './QuizRunner'
import QuizResults from './QuizResults'
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

// The page moves through: 'input' → 'loading' → 'quiz' → 'results'.
export default function ArticleQuizPage() {
  const router = useRouter()
  const [session, setSession] = useState(null)
  const [phase, setPhase] = useState('input')

  // Form state lives here so it survives a failed generation attempt.
  const [text, setText] = useState('')
  const [count, setCount] = useState(10)
  const [difficulty, setDifficulty] = useState('medium')
  const [error, setError] = useState('')

  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState([])
  const [attempt, setAttempt] = useState(0) // bumped on retake to reset QuizRunner
  const abortRef = useRef(null)

  // Same auth gate as the dashboard: signed-out users go to the sign-up page.
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) router.push('/')
      else setSession(session)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => {
      subscription.unsubscribe()
      abortRef.current?.abort()
    }
  }, [])

  async function generateQuiz() {
    setError('')
    setPhase('loading')
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch('/api/article-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
          ...apiKeyHeaders(),
        },
        body: JSON.stringify({ text, count, difficulty }),
        signal: controller.signal,
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data) {
        throw new Error(data?.error || 'Something went wrong generating your quiz. Please try again.')
      }
      setQuiz(data)
      setAnswers([])
      setAttempt(a => a + 1)
      setPhase('quiz')
    } catch (err) {
      if (err.name === 'AbortError') return // user pressed Cancel; phase already reset
      setError(err.message === 'Failed to fetch' ? 'Network error — check your connection and try again.' : err.message)
      setPhase('input')
    }
  }

  function cancelGeneration() {
    abortRef.current?.abort()
    setPhase('input')
  }

  function finishQuiz(finalAnswers) {
    setAnswers(finalAnswers)
    setPhase('results')
  }

  function retake() {
    setAnswers([])
    setAttempt(a => a + 1)
    setPhase('quiz')
  }

  function newArticle() {
    setQuiz(null)
    setAnswers([])
    setText('')
    setPhase('input')
  }

  if (!session) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" role="status" aria-label="Loading"></div>
      </div>
    )
  }

  const firstName = (session.user?.user_metadata?.full_name || session.user?.email || 'Student').split(' ')[0]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(150deg, #f5f0ff 0%, #eef2ff 35%, #dbeafe 70%, #eff6ff 100%)' }}>
      <header className="topbar">
        <div className="topbar-logo">StudyBuddy<span>.</span></div>
        <nav className="topbar-right" aria-label="Main">
          <span className="greeting">Hello, <strong>{firstName}!</strong></span>
          <Link href="/dashboard" className="settings-btn" style={{ textDecoration: 'none' }}>My Articles</Link>
        </nav>
      </header>

      <main className={`body-wrap ${phase === 'input' ? '' : 'narrow'}`}>
        {phase === 'input' && (
          <ArticleForm
            text={text} onTextChange={setText}
            count={count} onCountChange={setCount}
            difficulty={difficulty} onDifficultyChange={setDifficulty}
            error={error}
            onSubmit={generateQuiz}
          />
        )}

        {phase === 'loading' && (
          <div className="aq-card aq-loading" role="status" aria-live="polite">
            <div className="spinner" aria-hidden="true"></div>
            <div className="loader-text">Building your quiz…</div>
            <div className="loader-sub">Reading your article and writing {count} {difficulty} questions. This can take up to a minute.</div>
            <button type="button" className="btn-cancel" onClick={cancelGeneration} style={{ marginTop: 8 }}>Cancel</button>
          </div>
        )}

        {phase === 'quiz' && quiz && (
          <QuizRunner key={attempt} quiz={quiz} difficulty={difficulty} onFinish={finishQuiz} />
        )}

        {phase === 'results' && quiz && (
          <QuizResults quiz={quiz} answers={answers} onRetake={retake} onNewArticle={newArticle} />
        )}
      </main>
    </div>
  )
}
