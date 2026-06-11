import { PDFParse } from 'pdf-parse'

export async function POST(request) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!file || file.type !== 'application/pdf') {
      return Response.json({ error: 'Please upload a valid PDF file.' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const parser = new PDFParse({ data: buffer })
    const result = await parser.getText()
    await parser.destroy()

    const text = result.text.trim()
    if (!text) {
      return Response.json({ error: 'No text could be extracted from this PDF.' }, { status: 422 })
    }

    return Response.json({ text })
  } catch (error) {
    console.error('[parse-pdf] error:', error?.message ?? error)
    console.error('[parse-pdf] stack:', error?.stack)
    return Response.json({ error: 'Failed to extract text from PDF.' }, { status: 500 })
  }
}
