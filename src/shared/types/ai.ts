/** Kairo talks to exactly one kind of backend: any OpenAI-compatible
 * `/chat/completions` endpoint — a real provider (OpenAI itself), a
 * self-hosted gateway, or a local model server. The interface
 * (`main/ai/openAICompatibleProvider.ts`) is kept separate from the IPC/
 * storage layer specifically so a second concrete provider (e.g. a native
 * Anthropic Messages API adapter) could be added later without touching
 * settings storage, IPC channels, or the renderer UI. */
export const AI_DEFAULT_BASE_URL = 'https://api.openai.com/v1'
export const AI_DEFAULT_MODEL = 'gpt-4o-mini'

/** Hard cap on how much of a page's visible text gets sent as context —
 * keeps a single "Share this page" click from silently attaching an
 * enormous, costly payload. */
export const AI_CONTEXT_MAX_CHARS = 6000

export interface AIConfig {
  baseUrl: string
  model: string
  /** True only if a key is actually stored (decrypts successfully) — never
   * the key itself. */
  hasApiKey: boolean
  /** A masked preview (e.g. "sk-...ab12") derived from the real stored
   * key, shown so the user can confirm *which* key is saved without ever
   * re-displaying the full secret. null when no key is stored. */
  keyPreview: string | null
}

export interface AIConfigPatch {
  baseUrl?: string
  model?: string
  /** undefined = leave the stored key unchanged; null or '' = clear it;
   * any other string = replace it. */
  apiKey?: string | null
}

export type AIRole = 'user' | 'assistant'

export interface AIMessage {
  role: AIRole
  content: string
}

export interface AIPageContext {
  url: string
  title: string
  /** Real extracted `document.body.innerText` from the tab, truncated to
   * AI_CONTEXT_MAX_CHARS — never fabricated or summarized client-side. */
  text: string
}

/** A conversation's full message list is stored as one JSON column rather
 * than a normalized messages table — chat histories are small text and
 * always read/written as a whole conversation, never queried per-message,
 * matching the existing `*_json` column convention elsewhere (themes'
 * `background_json`, modes' `pinned_links_json`). */
export interface AIConversationSummary {
  id: string
  title: string
  updatedAt: number
}

export interface AIConversation extends AIConversationSummary {
  messages: AIMessage[]
}
