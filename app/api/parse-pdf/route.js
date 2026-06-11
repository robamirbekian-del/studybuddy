import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'

// No external worker process — run all PDF parsing inline in the serverless function
GlobalWorkerOptions.workerSrc = ''

export async function POST(request) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!file || file.type !== 'application/pdf') {
      return Response.json({ error: 'Please upload a valid PDF file.' }, { status: 400 })
    }

    const buffer = await file.arrayBuffer()
    const uint8Array = new Uint8Array(buffer)

    const loadingTask = getDocument({
      data: uint8Array,
      useWorkerFetch: false,
      isEvalSupported: false,
    })

    const pdf = await loadingTask.promise
    const pageTexts = []

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      const pageText = content.items.map(item => item.str ?? '').join(' ')
      pageTexts.push(pageText)
    }

    const text = pageTexts.join('\n').trim()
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
