import { randomUUID } from 'node:crypto'
import type { AIConversation, AIConversationSummary, AIMessage } from '@shared/types/ai'
import { getDb } from './db'

interface ConversationRow {
  id: string
  title: string
  messages_json: string
  updated_at: number
}

export function listConversations(): AIConversationSummary[] {
  const rows = getDb()
    .prepare('SELECT id, title, updated_at FROM ai_conversations ORDER BY updated_at DESC')
    .all() as Pick<ConversationRow, 'id' | 'title' | 'updated_at'>[]
  return rows.map((r) => ({ id: r.id, title: r.title, updatedAt: r.updated_at }))
}

export function getConversation(id: string): AIConversation | null {
  const row = getDb()
    .prepare('SELECT id, title, messages_json, updated_at FROM ai_conversations WHERE id = ?')
    .get(id) as ConversationRow | undefined
  if (!row) return null
  return {
    id: row.id,
    title: row.title,
    updatedAt: row.updated_at,
    messages: JSON.parse(row.messages_json)
  }
}

/** Creates a conversation when `id` is null, otherwise overwrites the
 * existing row's messages/title/updated_at wholesale — the renderer
 * always sends the complete current message list, never a delta. */
export function saveConversation(
  id: string | null,
  title: string,
  messages: AIMessage[]
): AIConversationSummary {
  const db = getDb()
  const now = Date.now()
  const resolvedId = id ?? randomUUID()
  const messagesJson = JSON.stringify(messages)

  if (id && getConversation(id)) {
    db.prepare('UPDATE ai_conversations SET title = ?, messages_json = ?, updated_at = ? WHERE id = ?').run(
      title,
      messagesJson,
      now,
      id
    )
  } else {
    db.prepare(
      'INSERT INTO ai_conversations (id, title, messages_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    ).run(resolvedId, title, messagesJson, now, now)
  }

  return { id: resolvedId, title, updatedAt: now }
}

export function deleteConversation(id: string): void {
  getDb().prepare('DELETE FROM ai_conversations WHERE id = ?').run(id)
}
