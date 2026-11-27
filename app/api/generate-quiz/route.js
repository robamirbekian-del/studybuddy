import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'

export async function POST(request) {
  try {
    // Only signed-in users may spend the server's Anthropic credits.
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Please log in to generate a quiz.' }, { status: 401 })
    }

    // The key lives only in the server environment (Vercel env vars / .env.local) — never in the browser.
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      console.error('[generate-quiz] ANTHROPIC_API_KEY is not set')
      return NextResponse.json(
        { error: "Quiz generation isn't set up on the server yet. Please try again later." },
        { status: 500 }
      )
    }

    const { text, difficulty, qType, count } = await request.json()

    if (!text || text.length < 50) {
      return NextResponse.json(
        { error: 'Article text too short' },
        { status: 400 }
      )
    }

    const isTF = qType?.includes('True')
    const typeDesc = isTF
      ? 'True/False — each question has exactly 2 options: "True" and "False"'
      : 'single choice with exactly 4 options (A, B, C, D), exactly one correct answer'

    const prompt = `Analyse this article and create exactly ${count} quiz questions. Difficulty: ${difficulty}. Type: ${typeDesc}.

Return ONLY valid JSON, no markdown, no explanation:
{"topic":"Short topic name","questions":[{"q":"Question?","opts":["A","B","C","D"],"ans":0}]}

Rules:
- "ans" is the 0-based index of the correct option
- For True/False, opts must be exactly ["True","False"]
- All questions must be based strictly on the article content
- Vary difficulty across questions

ARTICLE:
${text.substring(0, 4000)}`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) {
      if (response.status === 401) {
        console.error('[generate-quiz] Anthropic rejected the server API key')
        return NextResponse.json(
          { error: 'The quiz service is misconfigured. Please try again later.' },
          { status: 502 }
        )
      }
      const err = await response.json().catch(() => null)
      throw new Error(err?.error?.message || 'Anthropic API error')
    }

    const data = await response.json()
    const raw = data.content
      .map(b => b.text || '')
      .join('')
      .replace(/```json|```/g, '')
      .trim()

    const start = raw.indexOf('{')
    const end = raw.lastIndexOf('}')
    const parsed = JSON.parse(start >= 0 ? raw.slice(start, end + 1) : raw)
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error('The AI returned no questions. Please try again.')
    }

    return NextResponse.json(parsed)
  } catch (error) {
    console.error('Quiz generation error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate quiz' },
      { status: 500 }
    )
  }
}