import { NextResponse } from 'next/server'
import { resolveApiKey } from '@/lib/apiKey'

export async function POST(request) {
  try {
    const { text, difficulty, qType, count } = await request.json()

    if (!text || text.length < 50) {
      return NextResponse.json(
        { error: 'Article text too short' },
        { status: 400 }
      )
    }

    const apiKey = resolveApiKey(request)
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Add your Anthropic API key under Settings → My Account to generate quizzes.' },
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
        return NextResponse.json(
          { error: 'Your Anthropic API key was rejected. Check it under Settings → My Account.' },
          { status: 401 }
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