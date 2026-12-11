import { sendRequest } from './index'

export const diagnosisAreasUrl = '/api/customer/diagnosis/areas'

export async function runDiagnosis(fields, signal, onOffers) {
  const { data } = await sendRequest({
    method: 'post',
    url: '/api/customer/diagnosis/live',
    data: fields,
    adapter: 'fetch',
    responseType: 'stream',
    signal,
    timeout: 100000,
  })
  return readDiagnosis(data, onOffers)
}

async function readDiagnosis(stream, onOffers) {
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) throw new Error('Diagnosis stream ended before the result.')
      buffer += value
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        if (!line.trim()) continue
        const frame = JSON.parse(line)
        if (frame.type === 'offers') onOffers(frame.data)
        if (frame.type === 'result') return frame.data
        if (frame.type === 'error') throw new Error('Diagnosis failed.')
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
