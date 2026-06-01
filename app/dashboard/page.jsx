'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [articles, setArticles] = useState([])
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [ddOpen, setDdOpen] = useState(false)

  // Add article modal
  const [modalOpen, setModalOpen] = useState(false)
  const [articleText, setArticleText] = useState('')
  const [articleName, setArticleName] = useState('')
  const [saving, setSaving] = useState(false)
  const [pdfUploading, setPdfUploading] = useState(false)
  const fileInputRef = useRef(null)

  // Quiz settings modal
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [selectedArticle, setSelectedArticle] = useState(null)
  const [difficulty, setDifficulty] = useState('Medium')
  const [qType, setQType] = useState('Single Choice')
  const [qCount, setQCount] = useState(7)
  const [generating, setGenerating] = useState(false)

  // History modal
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyArticle, setHistoryArticle] = useState(null)
  const [historyAttempts, setHistoryAttempts] = useState([])

  // Selected rows for delete
  const [selected, setSelected] = useState([])

  useEffect(() => {
    checkUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) setUser(session.user)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      router.push('/')
      return
    }
    const { data: { user: freshUser } } = await supabase.auth.getUser()
    setUser(freshUser ?? session.user)
    await fetchArticles(session.user.id)
    await fetchAttempts(session.user.id)
    setLoading(false)
  }

  async function fetchArticles(userId) {
    const { data } = await supabase
      .from('articles')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    setArticles(data || [])
  }

  async function fetchAttempts(userId) {
    const { data } = await supabase
      .from('quiz_attempts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    setAttempts(data || [])
  }

  function getLatestAttempt(articleId) {
    return attempts.find(a => a.article_id === articleId)
  }

  function getArticleAttempts(articleId) {
    return attempts.filter(a => a.article_id === articleId)
  }

  async function saveArticle() {
    if (articleText.trim().length < 50) {
      alert('Please paste at least 50 characters.')
      return
    }
    setSaving(true)
    const name = articleName.trim() || articleText.split(/\s+/).slice(0, 5).join(' ') + '…'
    const { error } = await supabase.from('articles').insert({
      user_id: user.id,
      name,
      content: articleText.trim(),
    })
    if (error) {
      alert('Error saving article: ' + error.message)
    } else {
      await fetchArticles(user.id)
      setModalOpen(false)
      setArticleText('')
      setArticleName('')
    }
    setSaving(false)
  }

  async function handlePdfUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setPdfUploading(true)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('/api/parse-pdf', { method: 'POST', body: form })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setArticleText(data.text)
      if (!articleName.trim()) setArticleName(file.name.replace(/\.pdf$/i, ''))
    } catch (err) {
      alert('Error reading PDF: ' + err.message)
    } finally {
      setPdfUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function deleteSelected() {
    await supabase.from('articles').delete().in('id', selected)
    await fetchArticles(user.id)
    setSelected([])
  }

  function toggleSelect(id) {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  async function startQuiz() {
    if (!selectedArticle) return
    setGenerating(true)

    try {
      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: selectedArticle.content,
          difficulty,
          qType,
          count: qCount,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)

      // Store quiz data in sessionStorage for the quiz page
      sessionStorage.setItem('quizData', JSON.stringify({
        questions: data.questions,
        topic: data.topic,
        articleId: selectedArticle.id,
        articleName: selectedArticle.name,
        userId: user.id,
      }))

      router.push('/quiz')
    } catch (e) {
      alert('Error generating quiz: ' + e.message)
    }
    setGenerating(false)
    setSettingsOpen(false)
  }

  async function openHistory(article) {
    setHistoryArticle(article)
    const articleAttempts = getArticleAttempts(article.id)
    setHistoryAttempts(articleAttempts)
    setHistoryOpen(true)
  }

  async function logout() {
    await supabase.auth.signOut()
    router.push('/')
  }

  const userName = user?.user_metadata?.full_name || user?.email || 'Student'
  const firstName = userName.split(' ')[0]

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" style={{ display: 'block' }}></div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

      {/* TOPBAR */}
      <div className="topbar">
        <div className="topbar-logo">StudyBuddy<span>.</span></div>
        <div className="topbar-right">
          <span className="greeting">Hello, <strong>{firstName}!</strong></span>
          <button className="settings-btn" onClick={() => setDdOpen(!ddOpen)}>Settings</button>
          <div className="avatar" onClick={() => setDdOpen(!ddOpen)}>
            👤
            {ddOpen && (
              <div className="dropdown open">
                <div className="dd-item" onClick={() => router.push('/account')}>My Account</div>
                <div className="dd-item red" onClick={logout}>Logout</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="body-wrap">
        <h1 className="page-title">My Study Articles</h1>
        <p className="page-sub">Select an article and hit Test to generate a personalised quiz.</p>
        <div className="hint">☑️ Tick boxes to select articles, then press <strong style={{ marginLeft: 3 }}>Delete</strong> to remove them.</div>

        {/* TABLE */}
        <div className="tcard">
          <div className="thead">
            <div className="c-chk"></div>
            <div className="c-name">Article</div>
            <div className="c-score">Last Score</div>
            <div className="c-hist">History</div>
            <div className="c-action">Action</div>
          </div>

          {articles.length === 0 && (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--light)', fontSize: '0.9rem' }}>
              No articles yet. Click "Add new…" to get started.
            </div>
          )}

          {articles.map(article => {
            const latest = getLatestAttempt(article.id)
            const pct = latest?.pct
            const scoreClass = pct >= 80 ? 'hi' : pct >= 60 ? 'mid' : 'lo'
            const articleAttempts = getArticleAttempts(article.id)

            return (
              <div key={article.id} className={`trow ${selected.includes(article.id) ? 'sel' : ''}`}>
                <div className="c-chk">
                  <input
                    type="checkbox"
                    checked={selected.includes(article.id)}
                    onChange={() => toggleSelect(article.id)}
                  />
                </div>
                <div className="c-name">
                  <span className="art-link" title={article.name}>{article.name}</span>
                </div>
                <div className="c-score">
                  {pct !== undefined
                    ? <span className={`score-badge ${scoreClass}`}>{pct}%</span>
                    : <span style={{ color: 'var(--light)', fontSize: '0.83rem' }}>—</span>
                  }
                </div>
                <div className="c-hist">
                  {articleAttempts.length > 0 && (
                    <button className="btn-hist" onClick={() => openHistory(article)}>
                      See Quiz History
                    </button>
                  )}
                </div>
                <div className="c-action">
                  <button
                    className={latest ? 'btn-retry' : 'btn-test'}
                    onClick={() => { setSelectedArticle(article); setSettingsOpen(true) }}
                  >
                    {latest ? 'Try Again ↺' : 'Test'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="tbl-actions">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              className="btn-del"
              disabled={selected.length === 0}
              onClick={deleteSelected}
            >
              Delete
            </button>
            {selected.length > 0 && (
              <span style={{ fontSize: '0.83rem', color: 'var(--mid)' }}>
                <strong>{selected.length}</strong> selected
              </span>
            )}
          </div>
          <button className="btn-add" onClick={() => setModalOpen(true)}>Add new…</button>
        </div>
      </div>

      {/* ADD ARTICLE MODAL */}
      {modalOpen && (
        <div className="overlay open" onClick={e => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="modal">
            <div className="modal-title">Add a new article</div>
            <div className="modal-sub">Give it a name, paste content, or upload a PDF.</div>
            <div style={{ marginBottom: 12 }}>
              <input
                type="text"
                placeholder="Article name (optional)"
                value={articleName}
                onChange={e => setArticleName(e.target.value)}
                style={{ width: '100%', padding: '11px 13px', background: 'var(--input-bg)', border: '2px solid transparent', borderRadius: 9, fontFamily: 'Manrope', fontSize: '0.9rem', outline: 'none', marginBottom: 10 }}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                style={{ display: 'none' }}
                onChange={handlePdfUpload}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={pdfUploading}
                style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10, padding: '9px 16px', background: 'var(--input-bg)', border: '2px dashed var(--border)', borderRadius: 9, fontFamily: 'Manrope', fontSize: '0.88rem', fontWeight: 600, color: pdfUploading ? 'var(--light)' : 'var(--purple)', cursor: pdfUploading ? 'not-allowed' : 'pointer' }}
              >
                {pdfUploading ? '⏳ Extracting text…' : '📄 Upload PDF'}
              </button>
              <textarea
                placeholder="Paste your article, notes, or textbook excerpt here…"
                value={articleText}
                onChange={e => setArticleText(e.target.value)}
              />
            </div>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-save" onClick={saveArticle} disabled={saving}>
                {saving ? 'Saving…' : 'Save Article'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUIZ SETTINGS MODAL */}
      {settingsOpen && (
        <div className="overlay open" onClick={e => e.target === e.currentTarget && setSettingsOpen(false)}>
          <div className="modal">
            <div className="modal-title">Quiz Settings</div>
            <div className="modal-sub">📄 {selectedArticle?.name}</div>

            <div className="setting-group">
              <span className="setting-label">Difficulty Level</span>
              <select className="setting-select" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
                <option>Mixed</option>
              </select>
            </div>

            <div className="setting-group">
              <span className="setting-label">Question Type</span>
              <select className="setting-select" value={qType} onChange={e => setQType(e.target.value)}>
                <option>Single Choice</option>
                <option>True / False</option>
              </select>
            </div>

            <div className="setting-group">
              <span className="setting-label">Number of Questions</span>
              <div className="slider-row">
                <input
                  type="range" min="3" max="12" value={qCount}
                  onChange={e => setQCount(parseInt(e.target.value))}
                />
                <div className="slider-val">{qCount}</div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setSettingsOpen(false)}>Cancel</button>
              <button className="btn-save" onClick={startQuiz} disabled={generating}>
                {generating ? 'Generating…' : 'Generate Quiz'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HISTORY MODAL */}
      {historyOpen && historyArticle && (
        <div className="overlay open" onClick={e => e.target === e.currentTarget && setHistoryOpen(false)}>
          <div className="modal" style={{ maxWidth: 640 }}>
            <div className="modal-title">Quiz History</div>
            <div className="modal-sub">📄 {historyArticle.name}</div>

            {historyAttempts.length === 0 ? (
              <p style={{ color: 'var(--mid)', fontSize: '0.9rem' }}>No attempts yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 400, overflowY: 'auto' }}>
                {historyAttempts.map((attempt, i) => {
                  const bc = attempt.pct >= 80 ? 'var(--success)' : attempt.pct >= 60 ? '#f59e0b' : 'var(--danger)'
                  const bdg = attempt.pct >= 80 ? 'hi' : attempt.pct >= 60 ? 'mid' : 'lo'
                  const date = new Date(attempt.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                  const best = Math.max(...historyAttempts.map(a => a.pct))
                  return (
                    <div key={attempt.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', background: attempt.pct === best ? '#f5f3ff' : 'var(--bg)', borderRadius: 10, border: '1px solid var(--border)' }}>
                      <div style={{ fontFamily: 'Sora', fontWeight: 700, color: 'var(--mid)', minWidth: 32 }}>#{historyAttempts.length - i}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 500 }}>{date}</div>
                        <div style={{ height: 5, background: 'var(--border)', borderRadius: 3, marginTop: 5, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${attempt.pct}%`, background: bc, borderRadius: 3 }}></div>
                        </div>
                      </div>
                      <span className={`score-badge ${bdg}`}>{attempt.pct}%</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--light)' }}>{attempt.score}/{attempt.total}</span>
                      {attempt.pct === best && <span className="best-tag">⭐ Best</span>}
                    </div>
                  )
                })}
              </div>
            )}

            <div className="modal-actions" style={{ marginTop: 16 }}>
              <button className="btn-cancel" onClick={() => setHistoryOpen(false)}>Close</button>
              <button className="btn-save" onClick={() => { setHistoryOpen(false); setSelectedArticle(historyArticle); setSettingsOpen(true) }}>
                Try Again ↺
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}