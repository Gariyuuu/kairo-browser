import { useEffect, useRef, useState } from 'react'
import { History, Loader2, Plus, Send, Settings2, Trash2, X } from 'lucide-react'
import type { AIConfig, AIConversationSummary, AIMessage, AIPageContext } from '@shared/types/ai'
import { useTabsStore } from '@renderer/app/useTabsStore'
import { playNotification } from '@renderer/app/sounds'
import './AIChatPanel.css'

interface ChatMessage extends AIMessage {
  id: string
}

function deriveTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === 'user')
  if (!firstUser) return 'New chat'
  return firstUser.content.length > 60 ? `${firstUser.content.slice(0, 60)}…` : firstUser.content
}

/**
 * Shared chat UI used by both AISidebar (an overlay within the chrome
 * shell, with access to the currently browsed tab) and AskPage (a
 * standalone kairo://ask tab, which — being a tab itself — has no "other
 * current tab" to share context from). Conversations are persisted to
 * SQLite (main/storage/aiConversations.ts) as soon as a message exchange
 * completes — not batched or saved only on close, so nothing is lost on
 * a crash or force-quit.
 */
export function AIChatPanel({
  allowPageContext,
  onClose
}: {
  allowPageContext: boolean
  onClose?: () => void
}): React.JSX.Element {
  const activeTab = useTabsStore((s) => (allowPageContext ? s.activeTab : null))

  const [config, setConfig] = useState<AIConfig | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [baseUrlDraft, setBaseUrlDraft] = useState('')
  const [modelDraft, setModelDraft] = useState('')
  const [apiKeyDraft, setApiKeyDraft] = useState('')

  const [shareContext, setShareContext] = useState(false)
  const [pageContext, setPageContext] = useState<AIPageContext | null>(null)

  const [conversationId, setConversationId] = useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [conversations, setConversations] = useState<AIConversationSummary[]>([])

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [srAnnouncement, setSrAnnouncement] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const assistantContentRef = useRef('')

  useEffect(() => {
    window.kairo?.ai.getConfig().then((c) => {
      setConfig(c)
      setBaseUrlDraft(c.baseUrl)
      setModelDraft(c.model)
    })
  }, [])

  function refreshConversations(): void {
    window.kairo?.ai.listConversations().then(setConversations)
  }

  useEffect(() => {
    if (!historyOpen) return
    refreshConversations()
    return window.kairo?.ai.onConversationsChanged(refreshConversations)
  }, [historyOpen])

  function startNewChat(): void {
    setMessages([])
    setConversationId(null)
    setInput('')
    setError(null)
    setHistoryOpen(false)
  }

  async function openConversation(id: string): Promise<void> {
    const conv = await window.kairo?.ai.getConversation(id)
    if (!conv) return
    setMessages(conv.messages.map((m) => ({ ...m, id: crypto.randomUUID() })))
    setConversationId(conv.id)
    setHistoryOpen(false)
    setError(null)
  }

  async function removeConversation(id: string, e: React.MouseEvent): Promise<void> {
    e.stopPropagation()
    await window.kairo?.ai.deleteConversation(id)
    if (id === conversationId) startNewChat()
  }

  useEffect(() => {
    if (!shareContext || !activeTab?.id || !window.kairo) {
      setPageContext(null)
      return
    }
    window.kairo.ai.extractPageContext(activeTab.id).then(setPageContext)
  }, [shareContext, activeTab?.id])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages])

  async function saveSettings(): Promise<void> {
    try {
      const next = await window.kairo?.ai.setConfig({
        baseUrl: baseUrlDraft.trim(),
        model: modelDraft.trim(),
        apiKey: apiKeyDraft.trim() ? apiKeyDraft.trim() : undefined
      })
      if (next) setConfig(next)
      setApiKeyDraft('')
      setSettingsOpen(false)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  async function send(): Promise<void> {
    if (!input.trim() || sending || !window.kairo) return
    if (!config?.hasApiKey) {
      setError('Add an API key in AI settings first.')
      setSettingsOpen(true)
      return
    }

    const contextBlock =
      shareContext && pageContext
        ? `Context from the page "${pageContext.title}" (${pageContext.url}):\n\n${pageContext.text}\n\n---\n\n`
        : ''
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: input.trim() }
    const assistantMessage: ChatMessage = { id: crypto.randomUUID(), role: 'assistant', content: '' }
    const outgoing: AIMessage[] = [
      ...messages.map(({ role, content }) => ({ role, content })),
      { role: 'user' as const, content: contextBlock + userMessage.content }
    ]

    const priorMessages = messages
    setMessages((m) => [...m, userMessage, assistantMessage])
    setInput('')
    setSending(true)
    setError(null)
    assistantContentRef.current = ''

    const requestId = crypto.randomUUID()
    const off = window.kairo.ai.onStreamChunk((id, delta) => {
      if (id !== requestId) return
      assistantContentRef.current += delta
      setMessages((m) =>
        m.map((msg) => (msg.id === assistantMessage.id ? { ...msg, content: msg.content + delta } : msg))
      )
    })

    try {
      await window.kairo.ai.sendMessage(requestId, outgoing)
      const finalMessages: ChatMessage[] = [
        ...priorMessages,
        userMessage,
        { ...assistantMessage, content: assistantContentRef.current }
      ]
      const saved = await window.kairo.ai.saveConversation(
        conversationId,
        deriveTitle(finalMessages),
        finalMessages.map(({ role, content }) => ({ role, content }))
      )
      setConversationId(saved.id)
      playNotification()
      // Announced once, on completion — not per streamed chunk. A live
      // region that re-announces on every delta would fire a screen-reader
      // interruption per character; this fires exactly once per real
      // finished response, which is the useful signal.
      setSrAnnouncement(`Assistant replied: ${assistantContentRef.current}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setMessages((m) => m.filter((msg) => msg.id !== assistantMessage.id))
    } finally {
      off()
      setSending(false)
    }
  }

  return (
    <div className="kairo-ai">
      <div className="kairo-ai__header">
        <span className="kairo-ai__title">Ask</span>
        <div className="kairo-ai__header-actions">
          <button className="kairo-ai__icon-btn" aria-label="New chat" onClick={startNewChat}>
            <Plus size={14} />
          </button>
          <button
            className="kairo-ai__icon-btn"
            aria-label="Conversation history"
            onClick={() => {
              setSettingsOpen(false)
              setHistoryOpen((v) => !v)
            }}
          >
            <History size={14} />
          </button>
          <button
            className="kairo-ai__icon-btn"
            aria-label="AI settings"
            onClick={() => {
              setHistoryOpen(false)
              setSettingsOpen((v) => !v)
            }}
          >
            <Settings2 size={14} />
          </button>
          {onClose && (
            <button className="kairo-ai__icon-btn" aria-label="Close" onClick={onClose}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {historyOpen && (
        <div className="kairo-ai__history">
          {conversations.length === 0 && (
            <p className="kairo-ai__empty">No saved conversations yet.</p>
          )}
          {conversations.map((c) => (
            <div
              key={c.id}
              className={`kairo-ai__history-item${c.id === conversationId ? ' kairo-ai__history-item--active' : ''}`}
            >
              <button
                className="kairo-ai__history-title"
                onClick={() => void openConversation(c.id)}
              >
                {c.title}
              </button>
              <button
                className="kairo-ai__history-delete"
                aria-label={`Delete conversation "${c.title}"`}
                onClick={(e) => void removeConversation(c.id, e)}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {settingsOpen && (
        <div className="kairo-ai__settings">
          <label className="kairo-ai__label" htmlFor="ai-base-url">
            Base URL
          </label>
          <input
            id="ai-base-url"
            value={baseUrlDraft}
            onChange={(e) => setBaseUrlDraft(e.target.value)}
            placeholder="https://api.openai.com/v1"
          />
          <label className="kairo-ai__label" htmlFor="ai-model">
            Model
          </label>
          <input
            id="ai-model"
            value={modelDraft}
            onChange={(e) => setModelDraft(e.target.value)}
            placeholder="gpt-4o-mini"
          />
          <label className="kairo-ai__label" htmlFor="ai-api-key">
            API key {config?.keyPreview ? `(current: ${config.keyPreview})` : '(none set)'}
          </label>
          <input
            id="ai-api-key"
            type="password"
            value={apiKeyDraft}
            onChange={(e) => setApiKeyDraft(e.target.value)}
            placeholder={config?.hasApiKey ? 'Leave blank to keep current key' : 'sk-...'}
          />
          <button className="kairo-ai__save" onClick={saveSettings}>
            Save
          </button>
        </div>
      )}

      {/* Visually hidden — updated once per completed response (see send()),
          not per streamed chunk, so a screen reader gets one meaningful
          announcement instead of one per character. The visible transcript
          below is deliberately not itself a live region: making a
          rapidly-mutating streaming container `aria-live` would announce
          every delta as it arrives. */}
      <div className="kairo-ai__sr-only" role="status" aria-live="polite">
        {srAnnouncement}
      </div>

      <div className="kairo-ai__messages" ref={scrollRef} role="log" aria-label="Conversation">
        {messages.length === 0 && !settingsOpen && (
          <p className="kairo-ai__empty">
            {config?.hasApiKey
              ? `Ask anything. Using ${config.model} via ${config.baseUrl}.`
              : 'No API key configured yet — click the gear icon to add one.'}
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`kairo-ai__msg kairo-ai__msg--${m.role}`}>
            {m.content || (m.role === 'assistant' && sending ? '…' : '')}
          </div>
        ))}
        {error && (
          <p className="kairo-ai__error" role="alert">
            {error}
          </p>
        )}
      </div>

      {allowPageContext && (
        <label className="kairo-ai__context-toggle">
          <input
            type="checkbox"
            checked={shareContext}
            onChange={(e) => setShareContext(e.target.checked)}
          />
          {shareContext && pageContext
            ? `Sharing: ${pageContext.title || pageContext.url}`
            : 'Share this page as context'}
        </label>
      )}

      <div className="kairo-ai__input-row">
        <input
          className="kairo-ai__input"
          value={input}
          placeholder="Message..."
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send()
            }
          }}
        />
        <button
          className="kairo-ai__send"
          aria-label="Send"
          disabled={sending || !input.trim()}
          onClick={() => void send()}
        >
          {sending ? <Loader2 size={14} className="kairo-ai__spin" /> : <Send size={14} />}
        </button>
      </div>
    </div>
  )
}
