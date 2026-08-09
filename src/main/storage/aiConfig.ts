import { safeStorage } from 'electron'
import {
  AI_DEFAULT_BASE_URL,
  AI_DEFAULT_MODEL,
  type AIConfig,
  type AIConfigPatch
} from '@shared/types/ai'
import { getDb } from './db'

const ROW_ID = 'default'

interface AiConfigRow {
  base_url: string
  model: string
  api_key_encrypted: string | null
}

function getRow(): AiConfigRow {
  const db = getDb()
  const row = db
    .prepare('SELECT base_url, model, api_key_encrypted FROM ai_config WHERE id = ?')
    .get(ROW_ID) as AiConfigRow | undefined
  if (row) return row

  const defaults: AiConfigRow = {
    base_url: AI_DEFAULT_BASE_URL,
    model: AI_DEFAULT_MODEL,
    api_key_encrypted: null
  }
  db.prepare(
    'INSERT INTO ai_config (id, base_url, model, api_key_encrypted) VALUES (?, ?, ?, ?)'
  ).run(ROW_ID, defaults.base_url, defaults.model, defaults.api_key_encrypted)
  return defaults
}

/** `safeStorage` is backed by the real macOS Keychain — the encrypted blob
 * is what actually lives in SQLite; a raw key is never written to disk. */
function decryptKey(encrypted: string | null): string | null {
  if (!encrypted) return null
  try {
    return safeStorage.decryptString(Buffer.from(encrypted, 'base64'))
  } catch {
    return null
  }
}

export function getAIConfig(): AIConfig {
  const row = getRow()
  const key = decryptKey(row.api_key_encrypted)
  return {
    baseUrl: row.base_url,
    model: row.model,
    hasApiKey: !!key,
    keyPreview: key ? `${key.slice(0, 3)}...${key.slice(-4)}` : null
  }
}

/** Only ever called from the request-sending code path — never exposed
 * over IPC. */
export function getAPIKeyForRequest(): string | null {
  return decryptKey(getRow().api_key_encrypted)
}

export function setAIConfig(patch: AIConfigPatch): AIConfig {
  const current = getRow()
  const baseUrl = patch.baseUrl ?? current.base_url
  const model = patch.model ?? current.model
  let apiKeyEncrypted = current.api_key_encrypted
  if (patch.apiKey !== undefined) {
    apiKeyEncrypted = patch.apiKey
      ? safeStorage.encryptString(patch.apiKey).toString('base64')
      : null
  }
  getDb()
    .prepare('UPDATE ai_config SET base_url = ?, model = ?, api_key_encrypted = ? WHERE id = ?')
    .run(baseUrl, model, apiKeyEncrypted, ROW_ID)
  return getAIConfig()
}
