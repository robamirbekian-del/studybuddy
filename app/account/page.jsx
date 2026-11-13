'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getApiKey, setApiKey, maskApiKey } from '@/lib/apiKey'

export default function AccountPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState({ full_name: '', grade_level: 'High School', country: 'United States' })
  const [loading, setLoading] = useState(true)
  const [ddOpen, setDdOpen] = useState(false)
  const [pwVisible, setPwVisible] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editField, setEditField] = useState('')
  const [editLabel, setEditLabel] = useState('')
  const [editValue, setEditValue] = useState('')
  const [editType, setEditType] = useState('text')
  const [editOptions, setEditOptions] = useState(null)
  const [confirmValue, setConfirmValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [displayPassword, setDisplayPassword] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [articleCount, setArticleCount] = useState(0)
  const [quizCount, setQuizCount] = useState(0)
  const [avgScore, setAvgScore] = useState(0)
  const [supabase, setSupabase] = useState(null)
  const [apiKey, setApiKeyState] = useState('')
  const [editError, setEditError] = useState('')

  useEffect(() => {
    setApiKeyState(getApiKey())
    let authSubscription = null

    async function init() {
      const { createClient } = await import('@supabase/supabase-js')
      const client = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      )
      setSupabase(client)

      const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
        if (session?.user) setUser(session.user)
      })
      authSubscription = subscription

      const { data: { session } } = await client.auth.getSession()
      if (!session) { router.push('/'); return }

      const { data: { user: freshUser } } = await client.auth.getUser()
      setUser(freshUser ?? session.user)

      const { data: profileData } = await client
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()
      if (profileData) setProfile(profileData)

      const { count: articles } = await client
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
      setArticleCount(articles || 0)

      const { data: attempts } = await client
        .from('quiz_attempts')
        .select('pct')
        .eq('user_id', session.user.id)
      setQuizCount(attempts?.length || 0)
      if (attempts?.length > 0) {
        const avg = Math.round(attempts.reduce((s, a) => s + a.pct, 0) / attempts.length)
        setAvgScore(avg)
      }

      setLoading(false)
    }

    init()

    return () => authSubscription?.unsubscribe()
  }, [])

  function openEdit(field, label, type, value, options) {
    setEditField(field)
    setEditLabel(label)
    setEditType(type)
    setEditValue(value || '')
    setEditOptions(options || null)
    setConfirmValue('')
    setEditError('')
    setEditOpen(true)
  }

  function removeApiKey() {
    setApiKey('')
    setApiKeyState('')
  }

  async function saveEdit() {
    if (!editValue.trim()) return
    if (editField === 'api_key') {
      const key = editValue.trim()
      if (!key.startsWith('sk-ant-')) { setEditError('That doesn’t look like an Anthropic key. It should start with "sk-ant-".'); return }
      setApiKey(key)
      setApiKeyState(key)
      setEditOpen(false)
      return
    }
    setSaving(true)
    if (editField === 'password') {
      if (editValue !== confirmValue) { alert('Passwords do not match!'); setSaving(false); return }
      await supabase.auth.updateUser({ password: editValue })
      setDisplayPassword(editValue)
    } else if (editField === 'email') {
      await supabase.auth.updateUser({ email: editValue })
    } else {
      await supabase.from('profiles').upsert({ id: user.id, ...profile, [editField]: editValue })
      if (editField === 'full_name') {
        const { data } = await supabase.auth.updateUser({ data: { full_name: editValue } })
        if (data?.user) setUser(data.user)
      }
      setProfile(prev => ({ ...prev, [editField]: editValue }))
    }
    setSaving(false)
    setEditOpen(false)
  }

  async function logout() {
    await supabase.auth.signOut()
    router.push('/')
  }

  async function confirmDelete() {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh' }}>
      <div style={{ width:40, height:40, border:'4px solid #eef2ff', borderTopColor:'#6366f1', borderRadius:'50%', animation:'spin 0.8s linear infinite' }}></div>
    </div>
  )

  const fullName = profile?.full_name || user?.user_metadata?.full_name || 'Student'
  const firstName = fullName.split(' ')[0]
  const email = user?.email || ''
  const gradeLevel = profile?.grade_level || 'High School'
  const country = profile?.country || 'United States'
  const joinDate = new Date(user?.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>

      <div className="topbar">
        <div className="topbar-logo">StudyBuddy<span>.</span></div>
        <div className="topbar-right">
          <span className="greeting">Hello, <strong>{firstName}!</strong></span>
          <button className="settings-btn" onClick={() => setDdOpen(!ddOpen)}>Settings</button>
          <div className="avatar" onClick={() => setDdOpen(!ddOpen)}>
            👤
            {ddOpen && (
              <div className="dropdown open">
                <Link href="/article-quiz" className="dd-item">Article to Quiz</Link>
                <div className="dd-item" onClick={() => { setDdOpen(false); router.push('/account') }}>My Account</div>
                <div className="dd-item red" onClick={logout}>Logout</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="body-wrap narrow">
        <button className="back-btn" onClick={() => router.push('/dashboard')}>← Back to articles</button>

        <div className="acct-hero">
          <div className="acct-avatar">🎓</div>
          <div>
            <div className="acct-name-text">{fullName}</div>
            <div className="acct-role">Student — {gradeLevel}</div>
            <div className="acct-joined">📅 Member since {joinDate}</div>
          </div>
        </div>

        <div className="acct-section">
          <div className="acct-section-title">My Progress</div>
          <div className="acct-stats-grid">
            <div className="acct-stat"><div className="acct-stat-num" style={{ color:'var(--purple)' }}>{quizCount}</div><div className="acct-stat-lbl">Quizzes Taken</div></div>
            <div className="acct-stat"><div className="acct-stat-num" style={{ color:'var(--success)' }}>{avgScore}%</div><div className="acct-stat-lbl">Avg. Score</div></div>
            <div className="acct-stat"><div className="acct-stat-num" style={{ color:'#f59e0b' }}>{articleCount}</div><div className="acct-stat-lbl">Articles Saved</div></div>
          </div>
        </div>

        <div className="acct-section">
          <div className="acct-section-title">Achievements</div>
          <div className="acct-badge-row">
            {quizCount >= 1 && <div className="acct-badge"><div className="acct-badge-icon">🎯</div><div><div className="acct-badge-text">First Quiz</div><div className="acct-badge-sub">Completed your first quiz</div></div></div>}
            {avgScore >= 80 && <div className="acct-badge"><div className="acct-badge-icon">🏆</div><div><div className="acct-badge-text">High Scorer</div><div className="acct-badge-sub">Avg score above 80%</div></div></div>}
            {articleCount >= 5 && <div className="acct-badge"><div className="acct-badge-icon">📚</div><div><div className="acct-badge-text">Bookworm</div><div className="acct-badge-sub">Saved 5+ articles</div></div></div>}
            {quizCount === 0 && <div style={{ color:'var(--light)', fontSize:'0.88rem' }}>Complete quizzes to earn badges!</div>}
          </div>
        </div>

        <div className="acct-section">
          <div className="acct-section-title">Account Details</div>
          <div className="acct-card">
            <div className="acct-row">
              <div className="acct-row-left"><div className="acct-row-icon">👤</div><div><div className="acct-row-label">Full Name</div><div className="acct-row-value">{fullName}</div></div></div>
              <button className="acct-row-action" onClick={() => openEdit('full_name','Full Name','text',fullName)}>Edit</button>
            </div>
            <div className="acct-row">
              <div className="acct-row-left"><div className="acct-row-icon">📧</div><div><div className="acct-row-label">Email Address</div><div className="acct-row-value">{email}</div></div></div>
              <button className="acct-row-action" onClick={() => openEdit('email','Email Address','email',email)}>Edit</button>
            </div>
            <div className="acct-row">
              <div className="acct-row-left">
                <div className="acct-row-icon">🔒</div>
                <div>
                  <div className="acct-row-label">Password</div>
                  <div className="pw-wrap">
                    <span className="pw-dots">{pwVisible && displayPassword ? displayPassword : '••••••••••••'}</span>
                    <button className="eye-btn" onClick={() => setPwVisible(!pwVisible)}>{pwVisible ? '🙈' : '👁️'}</button>
                  </div>
                </div>
              </div>
              <button className="acct-row-action" onClick={() => openEdit('password','Password','password','')}>Change</button>
            </div>
            <div className="acct-row">
              <div className="acct-row-left"><div className="acct-row-icon">🎓</div><div><div className="acct-row-label">Grade Level</div><div className="acct-row-value">{gradeLevel}</div></div></div>
              <button className="acct-row-action" onClick={() => openEdit('grade_level','Grade Level','select',gradeLevel,['Middle School','High School','College','Advanced'])}>Edit</button>
            </div>
            <div className="acct-row">
              <div className="acct-row-left"><div className="acct-row-icon">🌍</div><div><div className="acct-row-label">Country</div><div className="acct-row-value">{country}</div></div></div>
              <button className="acct-row-action" onClick={() => openEdit('country','Country','text',country)}>Edit</button>
            </div>
          </div>
        </div>

        <div className="acct-section">
          <div className="acct-section-title">AI Quiz Generation</div>
          <div className="acct-card">
            <div className="acct-row">
              <div className="acct-row-left"><div className="acct-row-icon">🔑</div><div><div className="acct-row-label">Anthropic API Key</div><div className="acct-row-value">{maskApiKey(apiKey)}</div></div></div>
              <div style={{ display:'flex', gap:8 }}>
                {apiKey && <button className="acct-row-action" onClick={removeApiKey}>Remove</button>}
                <button className="acct-row-action" onClick={() => openEdit('api_key','Anthropic API Key','api_key',apiKey)}>{apiKey ? 'Edit' : 'Add'}</button>
              </div>
            </div>
          </div>
        </div>

        <div className="acct-section">
          <div className="acct-section-title">Danger Zone</div>
          <div className="acct-card">
            <div className="acct-row">
              <div className="acct-row-left"><div className="acct-row-icon" style={{ background:'#fff5f5' }}>🗑️</div><div><div className="acct-row-label">Delete Account</div><div className="acct-row-value" style={{ fontSize:'0.85rem', color:'var(--mid)', fontWeight:400 }}>Permanently remove your account and all data</div></div></div>
              <button className="btn-danger-outline" onClick={() => setDeleteOpen(true)}>Delete</button>
            </div>
          </div>
        </div>
      </div>

      {editOpen && (
        <div className="overlay open" onClick={e => e.target === e.currentTarget && setEditOpen(false)}>
          <div className="modal" style={{ maxWidth:400 }}>
            <div className="modal-title">Edit {editLabel}</div>
            {editType === 'api_key' ? (
              <div className="modal-sub">Paste your key to generate quizzes. Get one at <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" style={{ color:'var(--purple)' }}>console.anthropic.com</a>. It&apos;s saved only in this browser.</div>
            ) : (
              <div className="modal-sub">Update your {editLabel.toLowerCase()} below.</div>
            )}
            {editType === 'api_key' ? (
              <>
                <input type="password" placeholder="sk-ant-..." autoComplete="off" autoFocus value={editValue} onChange={e => { setEditValue(e.target.value); setEditError('') }} onKeyDown={e => e.key === 'Enter' && saveEdit()} style={{ width:'100%', padding:'12px 14px', background:'var(--input-bg)', border: editError ? '2px solid var(--danger)' : '2px solid transparent', borderRadius:9, fontFamily:'Manrope', fontSize:'0.93rem', outline:'none', marginBottom: editError ? 6 : 14 }} />
                {editError && <div style={{ color:'var(--danger)', fontSize:'0.82rem', marginBottom:14 }}>{editError}</div>}
              </>
            ) : editType === 'select' ? (
              <select value={editValue} onChange={e => setEditValue(e.target.value)} className="setting-select" style={{ marginBottom:14 }}>
                {editOptions?.map(o => <option key={o}>{o}</option>)}
              </select>
            ) : editType === 'password' ? (
              <>
                <input type="password" placeholder="New password" value={editValue} onChange={e => setEditValue(e.target.value)} style={{ width:'100%', padding:'12px 14px', background:'var(--input-bg)', border:'2px solid transparent', borderRadius:9, fontFamily:'Manrope', fontSize:'0.93rem', outline:'none', marginBottom:10 }} />
                <input type="password" placeholder="Confirm new password" value={confirmValue} onChange={e => setConfirmValue(e.target.value)} style={{ width:'100%', padding:'12px 14px', background:'var(--input-bg)', border:'2px solid transparent', borderRadius:9, fontFamily:'Manrope', fontSize:'0.93rem', outline:'none', marginBottom:14 }} />
              </>
            ) : (
              <input type={editType} value={editValue} onChange={e => setEditValue(e.target.value)} style={{ width:'100%', padding:'12px 14px', background:'var(--input-bg)', border:'2px solid transparent', borderRadius:9, fontFamily:'Manrope', fontSize:'0.93rem', outline:'none', marginBottom:14 }} />
            )}
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn-save" onClick={saveEdit} disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}

      {deleteOpen && (
        <div className="overlay open" onClick={e => e.target === e.currentTarget && setDeleteOpen(false)}>
          <div className="modal" style={{ maxWidth:400, textAlign:'center' }}>
            <div style={{ fontSize:'2.8rem', marginBottom:10 }}>⚠️</div>
            <div className="modal-title" style={{ color:'var(--danger)' }}>Delete Account?</div>
            <div className="modal-sub" style={{ marginBottom:22 }}>This will permanently delete your account and all your data. This cannot be undone.</div>
            <div style={{ display:'flex', gap:9, justifyContent:'center' }}>
              <button className="btn-cancel" onClick={() => setDeleteOpen(false)}>Cancel</button>
              <button className="btn-danger-outline" onClick={confirmDelete}>Yes, Delete Everything</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}