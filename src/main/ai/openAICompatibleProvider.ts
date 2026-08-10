import { getAIConfig, getAPIKeyForRequest } from '@main/storage/aiConfig'
import type { AIMessage } from '@shared/types/ai'

/**
 * Talks to any OpenAI-compatible `/chat/completions` endpoint — real
 * OpenAI, a self-hosted gateway, or a local model server, selected purely
 * by the user's configured base URL. Streams via Server-Sent Events and
 * invokes `onChunk` with each real text delta as it arrives; throws a real
 * `Error` (propagated back through `ipcMain.handle` to the renderer) on
 * any non-2xx response or network failure — never swallows a failure into
 * a fake "done" state.
 */
export async function streamChatCompletion(
  messages: AIMessage[],
  onChunk: (delta: string) => void
): Promise<void> {
  const config = getAIConfig()
  const apiKey = getAPIKeyForRequest()
  if (!apiKey) {
    throw new Error('No API key configured. Add one in AI settings first.')
  }

  const url = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`
  // The user's self-hosted Qwen3 gateway (api.gariyuuu.com) defaults to a
  // verbose "thinking" mode that adds real latency and burns extra output
  // tokens against its small 8192-token context — this field turns that
  // off. Scoped to that one host rather than sent unconditionally so it
  // doesn't risk breaking compatibility with a real OpenAI-compatible
  // provider that might reject an unrecognized body field.
  const isYuuGateway = /(^|\.)api\.gariyuuu\.com$/.test(new URL(config.baseUrl).hostname)
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: true,
        ...(isYuuGateway ? { reasoning: { enabled: false } } : {})
      })
    })
  } catch (err) {
    throw new Error(`Could not reach ${url}: ${err instanceof Error ? err.message : String(err)}`)
  }

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => '')
    throw new Error(
      `AI request failed: ${res.status} ${res.statusText}${text ? ` — ${text.slice(0, 300)}` : ''}`
    )
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const data = trimmed.slice(5).trim()
      if (data === '[DONE]') return
      try {
        const parsed = JSON.parse(data)
        const delta = parsed.choices?.[0]?.delta?.content
        if (typeof delta === 'string' && delta) onChunk(delta)
      } catch {
        // Malformed/partial SSE line — ignore and keep reading.
      }
    }
  }
}
