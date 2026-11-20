'use client'

import { MIN_ARTICLE_CHARS, MAX_ARTICLE_CHARS, QUESTION_COUNTS, DIFFICULTIES } from '@/lib/quiz/constants'

/** Accessible segmented radio group (fieldset + legend, arrow keys work natively). */
function Segmented({ legend, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="setting-label">{legend}</legend>
      <div className="seg">
        {options.map(opt => (
          <label key={opt}>
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={opt}
              checked={value === opt}
              onChange={() => onChange(opt)}
            />
            {opt}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function ArticleForm({ text, onTextChange, count, onCountChange, difficulty, onDifficultyChange, error, onSubmit }) {
  // Count trimmed length, matching what the server checks.
  const length = text.trim().length
  const tooShort = length < MIN_ARTICLE_CHARS
  const tooLong = length > MAX_ARTICLE_CHARS

  let status
  if (length === 0) status = { text: `Paste at least ${MIN_ARTICLE_CHARS} characters to get started.` }
  else if (tooShort) status = { text: `${MIN_ARTICLE_CHARS - length} more characters needed.`, cls: 'warn' }
  else if (tooLong) status = { text: `That's a long one! Please trim ${(length - MAX_ARTICLE_CHARS).toLocaleString()} characters — the limit is ${MAX_ARTICLE_CHARS.toLocaleString()}.`, cls: 'over' }
  else status = { text: 'Looks good — ready when you are.' }

  function handleSubmit(e) {
    e.preventDefault()
    if (!tooShort && !tooLong) onSubmit()
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1 className="page-title">Article to Quiz</h1>
      <p className="page-sub">Paste any article or block of text and we'll turn it into an interactive quiz — every question answerable from the text alone.</p>

      {error && <div className="auth-error" role="alert">{error}</div>}

      <div className="aq-card">
        <label htmlFor="aq-text" className="setting-label">Article text</label>
        <textarea
          id="aq-text"
          className="aq-textarea"
          placeholder="Paste your article, notes, or textbook excerpt here…"
          value={text}
          onChange={e => onTextChange(e.target.value)}
          aria-describedby="aq-text-status aq-text-count"
          aria-invalid={tooLong || undefined}
        />
        <div className="aq-meta">
          <span id="aq-text-status" className={status.cls}>{status.text}</span>
          <span id="aq-text-count" className={`aq-count ${tooLong ? 'over' : ''}`}>
            {length.toLocaleString()} / {MAX_ARTICLE_CHARS.toLocaleString()} characters
          </span>
        </div>

        <div className="aq-options">
          <Segmented legend="Number of questions" name="count" options={QUESTION_COUNTS} value={count} onChange={onCountChange} />
          <Segmented legend="Difficulty" name="difficulty" options={DIFFICULTIES} value={difficulty} onChange={onDifficultyChange} />
        </div>

        <button type="submit" className="btn-purple" disabled={tooShort || tooLong}>
          Generate Quiz ✨
        </button>
      </div>
    </form>
  )
}
