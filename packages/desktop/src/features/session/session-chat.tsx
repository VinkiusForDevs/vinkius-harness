import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUp, ChevronLeft, LoaderCircle } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Button, PRESETS, Spinner, cn, useTranslation, type TranslationKey } from '@vinkius/ui'
import { HISTORY, type SeedMessage, type SessionMeta } from '../../mocks/seed'
import { generateResponse, type GenerationHandle } from '../../mocks/generation-stream'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
}

interface SessionChatProps {
  session: SessionMeta
  onBack: () => void
}

/** The icon button every SessionBar action wears. */
const ICON_BUTTON =
  'focus-ring relative inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-fast ease-standard hover:bg-workbench-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent [&_svg]:size-4'

/**
 * A Session's conversation: SessionBar header, the conversation column
 * (max-w-3xl, plain message rows) and the PromptInput composer. Side panels
 * (browser, knowledge, connectors, insights), model/agent pickers,
 * attachments and steering are out of scope for this shell: the composer
 * keeps text, send and cancel.
 */
export function SessionChat({ session, onBack }: SessionChatProps) {
  const { t } = useTranslation()
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    (HISTORY[session.id] ?? []).map((message: SeedMessage) => ({ ...message })),
  )
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const handleRef = useRef<GenerationHandle | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const composerRef = useRef<HTMLFormElement>(null)
  const reduceMotion = useReducedMotion()
  // Messages on screen at mount are history: the column fades in once and the
  // rows stay put. Only messages that arrive later (a sent prompt, a streamed
  // answer) get their own entrance.
  const historyIdsRef = useRef<ReadonlySet<string>>(new Set(messages.map((message) => message.id)))

  useEffect(() => () => handleRef.current?.cancel(), [])
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, status])

  // PromptInputTextarea grows with the text, capped at 192px.
  useLayoutEffect(() => {
    const textarea = composerRef.current?.querySelector('textarea')
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 192)}px`
  }, [draft, messages, streaming])

  const send = () => {
    const text = draft.trim()
    if (!text || streaming) return
    setDraft('')
    let nextId = messages.length
    setMessages((current) => [...current, { id: `m-${nextId + 1}-u`, role: 'user', text }])
    setStreaming(true)
    setStatus(t('chat.generating'))
    const assistantId = `m-${nextId + 1}-a`
    handleRef.current = generateResponse(text, (frame) => {
      if (frame.kind === 'status') {
        setStatus(frame.label)
        return
      }
      if (frame.kind === 'delta') {
        setMessages((current) => {
          const existing = current.findLast((message) => message.id === assistantId)
          if (existing) {
            return current.map((message) =>
              message.id === assistantId ? { ...message, text: message.text + frame.text } : message,
            )
          }
          return [...current, { id: assistantId, role: 'assistant', text: frame.text }]
        })
        return
      }
      setStreaming(false)
      setStatus(null)
      handleRef.current = null
    })
  }

  const submitDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    send()
  }

  return (
    <section
      className="@container relative flex h-full min-h-0 min-w-0 flex-1 flex-col bg-workbench-editor"
      aria-label={t('chat.label')}
      data-chat-surface=""
    >
      <header
        data-slot="session-bar"
        data-live={streaming || undefined}
        className="relative z-30 flex h-14 shrink-0 items-center gap-2 bg-workbench-editor px-3 sm:gap-3 sm:px-4"
      >
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-border/60" />
        <AnimatePresence>
          {streaming ? (
            <motion.span
              key="live-edge"
              aria-hidden
              {...(reduceMotion ? {} : PRESETS.fade)}
              className="session-bar-live pointer-events-none absolute inset-x-0 bottom-0 h-px"
            />
          ) : null}
        </AnimatePresence>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
          <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
            <div className="min-w-0 truncate text-sm font-semibold leading-5 tracking-tight text-foreground" data-slot="session-bar-title">
              {session.title}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center">
          <div role="toolbar" aria-label={t('chat.bar.actions')} className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onBack}
              aria-label={t('workspace.sessions.title')}
              title={t('workspace.sessions.title')}
              className={ICON_BUTTON}
            >
              <ChevronLeft strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      {/* The conversation column: a vertically scrolling wrap with max-w-3xl
          content. overflow-anchor:none: this surface places its own scroll
          (the bottom anchor below), and the browser's anchoring would snap a
          new prompt to the top in one frame. scrollbar-gutter keeps the
          content gutter-stable on both edges. */}
      <div className="relative min-h-0 flex-1" data-scroll-owner="" data-slot="conversation">
        <div
          className="flex h-full min-w-0 flex-col overflow-y-auto overscroll-contain [overflow-anchor:none] [scrollbar-gutter:stable_both-edges]"
          aria-live="polite"
          aria-relevant="additions text"
        >
          <div className="flex flex-1 flex-col px-3 transition-[margin-right] duration-layout ease-emphasized sm:px-6 lg:px-7">
            <div data-conversation-content="" className="relative mx-auto w-full max-w-3xl pt-8 pb-8 sm:pb-10 lg:pb-12">
              {messages.length > 0 || streaming ? (
                <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-base motion-safe:ease-emphasized">
                  {messages.map((message) => (
                    <article
                      key={message.id}
                      data-slot="message"
                      data-from={message.role}
                      className={cn(
                        'group/message flex w-full items-start gap-3',
                        message.role === 'user' && 'justify-end',
                        !historyIdsRef.current.has(message.id) && 'animate-message-in',
                      )}
                    >
                      <div
                        className={cn(
                          'min-w-0 text-sm leading-6 text-foreground',
                          message.role === 'user'
                            ? 'max-w-[min(82%,42rem)] rounded-lg rounded-br-md bg-secondary/86 px-4 py-2.5'
                            : 'max-w-full flex-1',
                        )}
                      >
                        {message.text}
                      </div>
                    </article>
                  ))}
                  {streaming ? (
                    <div role="status" className="animate-message-in flex items-center gap-2 py-1">
                      <Spinner className="size-4" />
                      <span className="text-sm font-medium text-muted-foreground">
                        {status ?? t('chat.generating')}
                      </span>
                    </div>
                  ) : null}
                  <div ref={bottomRef} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      {/* The composer: PromptInput surface, textarea and toolbar. */}
      <div className="relative z-10 shrink-0 bg-workbench-editor px-3 pt-2 pb-2.5 sm:px-6 sm:pt-2.5 lg:px-7">
        <div className="relative mx-auto w-full max-w-3xl">
          <form ref={composerRef} onSubmit={submitDraft} data-slot="prompt-input" className="prompt-surface group/composer">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              rows={1}
              data-slot="prompt-input-textarea"
              className="prompt-textarea"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              autoComplete="off"
              data-gramm="false"
              placeholder={t('chat.composer.placeholder')}
              aria-label={t('chat.composer.placeholder')}
              disabled={streaming}
            />
            <div data-slot="prompt-input-toolbar" className="prompt-toolbar">
              <div className="flex min-w-0 items-center gap-0.5">
                <span className="hidden text-2xs text-muted-foreground/70 xl:inline">
                  {t('chat.composer.hint')}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type={streaming ? 'button' : 'submit'}
                  size="icon-sm"
                  disabled={streaming ? false : !draft.trim()}
                  onClick={streaming ? () => handleRef.current?.cancel() : undefined}
                  className={cn(
                    'size-7 rounded-lg border-0 shadow-xs focus-visible:ring-1 focus-visible:ring-ring transition-[transform,background-color,box-shadow] duration-fast ease-emphasized active:scale-95 motion-reduce:transform-none',
                    !streaming && draft.trim().length > 0 && 'shadow-glow',
                  )}
                  aria-label={t((streaming ? 'chat.composer.cancel' : 'chat.composer.send') as TranslationKey)}
                >
                  {streaming ? (
                    <LoaderCircle className="size-3.5 animate-spin" strokeWidth={1.9} />
                  ) : (
                    <ArrowUp className="size-3.5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-75 duration-base ease-emphasized" strokeWidth={2.2} />
                  )}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}