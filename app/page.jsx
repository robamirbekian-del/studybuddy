'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
const supabase = createClient('https://tojfdqqbbrfkcbzzbhro.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvamZkcXFiYnJma2NienpiaHJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxMzk5MzIsImV4cCI6MjA5NDcxNTkzMn0.jCubiSRzjSFAIi1gYEONE9-Olyf7_JEuOnWTp259pC8')
import Link from 'next/link'

export default function SignUpPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSignUp() {
    if (!fullName.trim()) return setError('Please enter your full name.')
    if (!email.trim()) return setError('Please enter your email.')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    if (!agreed) return setError('Please agree to the Terms and Conditions.')

    setLoading(true)
    setError('')

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName }
      }
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    router.push('/dashboard')
  }

  return (
    <div className="auth-wrap">
      <div className="auth-left">
        <div className="auth-card">
          <div className="auth-logo">StudyBuddy<span>.</span></div>
          <h1 className="auth-title">Create your account</h1>
          <p className="auth-sub">Join our modern platform today.</p>

          {error && <div className="auth-error">{error}</div>}

          <div className="auth-field">
            <input
              type="text"
              placeholder="Full Name"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
            />
          </div>
          <div className="auth-field">
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div className="auth-field">
            <input
              type="password"
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          <div className="auth-cb">
            <input
              type="checkbox"
              checked={agreed}
              onChange={e => setAgreed(e.target.checked)}
              id="terms"
            />
            <label htmlFor="terms">I agree to the Terms and Conditions</label>
          </div>

          <button
            className="btn-auth"
            onClick={handleSignUp}
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Get Started'}
          </button>

          <div className="auth-foot">
            Already have an account?{' '}
            <Link href="/login">Sign in</Link>
          </div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-tagline">
          AI Tutor<br />meeting where<br />you are
        </div>
      </div>
    </div>
  )
}