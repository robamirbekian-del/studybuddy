import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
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
    console.log('API KEY:', process.env.ANTHROPIC_API_KEY?.substring(0, 10))
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) {
      const err = await response.json()
      throw new Error(err.error?.message || 'Anthropic API error')
    }

    const data = await response.json()
    const raw = data.content
      .map(b => b.text || '')
      .join('')
      .replace(/```json|```/g, '')
      .trim()

    const parsed = JSON.parse(raw)

    return NextResponse.json(parsed)
  } catch (error) {
    console.error('Quiz generation error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate quiz' },
      { status: 500 }
    )
  }
}