'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin() {
    if (!email.trim()) return setError('Please enter your email.')
    if (!password.trim()) return setError('Please enter your password.')

    setLoading(true)
    setError('')

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (loginError) {
      setError('Incorrect email or password. Please try again.')
      setLoading(false)
      return
    }

    router.push('/dashboard')
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setError('Enter your email above first, then click Forgot Password.')
      return
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    if (error) {
      setError(error.message)
    } else {
      setError('')
      alert('Password reset email sent! Check your inbox.')
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-left">
        <div className="auth-card">
          <div className="auth-logo">StudyBuddy<span>.</span></div>
          <h1 className="auth-title">Sign In</h1>
          <p className="auth-sub">Welcome back. Let's pick up where you left off.</p>

          {error && <div className="auth-error">{error}</div>}

          <div className="auth-field">
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
            />
          </div>
          <div className="auth-field">
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
            />
          </div>

          <button
            className="btn-auth"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>

          <a className="auth-link" onClick={handleForgotPassword}>
            Forgot your password?
          </a>

          <div className="auth-foot" style={{ marginTop: '12px' }}>
            Don't have an account?{' '}
            <Link href="/">Sign up</Link>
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