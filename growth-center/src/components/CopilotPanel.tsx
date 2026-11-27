'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Maximize2,
  MessageSquare,
  Minus,
  RotateCcw,
  Send,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import { MarkdownText } from '@/components/MarkdownText';
import type { PendingAction } from '@/lib/copilot';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: string;
  tools_used?: string[];
  citations?: string[];
  pending_action?: PendingAction | null;
  action_status?: 'confirmed' | 'dismissed';
  isError?: boolean;
  retryPrompt?: string;
}

interface CopilotPanelProps {
  isOpen: boolean;
  isMinimized: boolean;
  onClose: () => void;
  onMinimizeToggle: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  asOfDate: string;
  geminiKey: string;
  onExecuteAction: (action: PendingAction) => Promise<void>;
}

const SUGGESTED_QUESTIONS = [
  'Summarize live performance & goal gap',
  'Diagnose bottlenecks and confirmed no-shows',
  'Simulate moving ₹40,000 from C02 to C04',
  'What is our venue capacity limit?',
];

export function CopilotPanel({
  isOpen,
  isMinimized,
  onClose,
  onMinimizeToggle,
  triggerRef,
  asOfDate,
  geminiKey,
  onExecuteAction,
}: CopilotPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Close on Escape and click-outside (only when open & expanded)
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }

    function handlePointerDown(e: PointerEvent) {
      if (isMinimized) return;
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef?.current?.contains(target)) return;
      if (target instanceof Element && target.closest('[data-assistant-trigger="true"]')) return;
      onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen, isMinimized, onClose, triggerRef]);

  // Prevent background scrolling ONLY on mobile when modal sheet is open & expanded
  useEffect(() => {
    if (!isOpen || isMinimized) return;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    if (!isMobile) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isMinimized]);

  // Focus input ONLY when explicitly opened by user click
  useEffect(() => {
    if (isOpen && !isMinimized) {
      const timer = setTimeout(() => inputRef.current?.focus(), 140);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isMinimized]);

  // Smooth auto-scroll on new messages
  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, loading, isOpen, isMinimized]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', content: trimmed };
    const nextHistory = [...messages.filter((m) => !m.isError), userMsg];
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(geminiKey ? { 'x-gemini-api-key': geminiKey } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          asOfDate,
          history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply || 'No response received.',
          mode: data.mode,
          tools_used: data.tools_used,
          citations: data.citations,
          pending_action: data.pending_action ?? null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? `Could not reach assistant (${err.message}).`
              : 'Could not reach assistant. Please retry.',
          isError: true,
          retryPrompt: trimmed,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function confirmAction(msgId: string, action: PendingAction) {
    await onExecuteAction(action);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, action_status: 'confirmed' } : m))
    );
  }

  function dismissAction(msgId: string) {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, action_status: 'dismissed' } : m))
    );
  }

  async function copyContent(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }

  // Strictly hidden until visitor clicks "Talk to Assistant"
  if (!isOpen) return null;

  // Compact minimized pill at bottom-right
  if (isMinimized) {
    return (
      <div
        ref={panelRef}
        className="animate-assistant-in fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-full border border-[#EAEAEA] bg-white py-2 pl-3.5 pr-2 shadow-[0_8px_30px_rgba(23,23,23,0.12)]"
      >
        <button
          type="button"
          onClick={onMinimizeToggle}
          aria-label="Expand AI Assistant"
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-full"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#171717] text-white">
            <MessageSquare className="h-3 w-3" />
          </span>
          <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#171717]">
            AI Assistant
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          </span>
          <span className="hidden text-xs text-[#737373] sm:inline">
            {messages.length > 0 ? `· ${messages.length} msgs` : '· Ready'}
          </span>
        </button>

        <div className="flex items-center gap-0.5 border-l border-[#EAEAEA] pl-1.5">
          <button
            type="button"
            onClick={onMinimizeToggle}
            aria-label="Expand AI Assistant"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#737373] transition hover:bg-[#F7F7F5] hover:text-[#171717]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Assistant"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#737373] transition hover:bg-[#F7F7F5] hover:text-[#171717]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Mobile-only dimmed backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] transition-opacity md:hidden"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Floating Panel (Desktop bottom-right) / Bottom Sheet (Mobile) */}
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-label="AI Assistant"
        className="animate-assistant-in fixed inset-x-0 bottom-0 z-50 flex h-[86dvh] max-h-[100dvh] flex-col overflow-hidden rounded-t-2xl border border-[#EAEAEA] bg-white shadow-[0_20px_50px_-12px_rgba(23,23,23,0.18)] md:inset-x-auto md:bottom-5 md:right-5 md:h-[580px] md:max-h-[calc(100vh-5.5rem)] md:w-[400px] md:rounded-2xl"
      >
        {/* Mobile drag affordance */}
        <div className="flex justify-center pt-2 md:hidden" aria-hidden="true">
          <span className="h-1 w-9 rounded-full bg-neutral-300" />
        </div>

        {/* Clean SaaS Messaging Header */}
        <header className="flex items-center justify-between border-b border-[#EAEAEA] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#171717] text-white">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-[14px] font-semibold tracking-tight text-[#171717]">
                  AI Assistant
                </h2>
                <span
                  className="inline-block h-2 w-2 rounded-full bg-emerald-500"
                  title="Online"
                  aria-label="Online"
                />
              </div>
              <p className="text-[11px] text-[#737373] tabular-nums">
                {geminiKey ? 'Gemini Live Tools' : 'Grounded Analytics'} · {asOfDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                title="New conversation"
                aria-label="Start new conversation"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#737373] transition hover:bg-[#F7F7F5] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onMinimizeToggle}
              title="Minimize"
              aria-label="Minimize AI Assistant"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#737373] transition hover:bg-[#F7F7F5] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close (Esc)"
              aria-label="Close AI Assistant"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#737373] transition hover:bg-[#F7F7F5] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Body: Welcome Screen OR Conversation Feed */}
        <div className="thin-scroll flex-1 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-between py-2">
              <div className="space-y-2 pt-2">
                <h3 className="text-[18px] font-semibold tracking-tight text-[#171717]">
                  How can I help you today?
                </h3>
                <p className="text-[13px] leading-relaxed text-[#737373]">
                  Query live deduplicated CampusFest Bengaluru metrics, inspect channel drop-offs,
                  simulate budget shifts, or create tasks directly.
                </p>
              </div>

              <div className="mt-6 space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#A3A3A3]">
                  Suggested questions
                </p>
                <div className="space-y-1.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="group flex w-full items-center justify-between rounded-xl border border-[#EAEAEA] bg-[#F7F7F5]/70 px-3.5 py-2.5 text-left text-[13px] text-[#171717] transition hover:border-[#D4D4D4] hover:bg-[#F7F7F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      <span>{q}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#A3A3A3] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#171717]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {m.role === 'user' ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#171717] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white">
                      {m.content}
                    </div>
                  ) : m.isError ? (
                    <div className="w-full rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-[13px] text-rose-800">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                        <div className="flex-1">
                          <p>{m.content}</p>
                          {m.retryPrompt && (
                            <button
                              type="button"
                              onClick={() => sendMessage(m.retryPrompt!)}
                              className="mt-2 inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                            >
                              <RotateCcw className="h-3 w-3" /> Retry
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="group relative max-w-[95%] rounded-2xl rounded-bl-md border border-[#EAEAEA] bg-[#F7F7F5] px-3.5 py-2.5">
                      <MarkdownText content={m.content} />

                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#EAEAEA]/80 pt-1.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#737373]">
                          {m.tools_used?.map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#525252] border border-[#EAEAEA]"
                            >
                              <Terminal className="h-2.5 w-2.5 text-[#2563EB]" />
                              {t}
                            </span>
                          ))}
                          {!m.tools_used?.length && m.citations?.[0] && (
                            <span>{m.citations[0]}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => copyContent(m.id, m.content)}
                          aria-label="Copy response"
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-[#737373] transition hover:bg-white hover:text-[#171717]"
                        >
                          {copiedId === m.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Confirm Action Card (Preserved backend tool flow) */}
                  {m.pending_action && !m.action_status ? (
                    <div className="mt-2 w-full rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF]/60 p-3 text-xs">
                      <p className="font-semibold text-[#171717]">Confirm action</p>
                      <p className="mt-0.5 text-[#525252]">{m.pending_action.summary}</p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => confirmAction(m.id, m.pending_action!)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#171717] px-3 py-1.5 font-medium text-white transition hover:bg-[#262626]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirm & Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissAction(m.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EAEAEA] bg-white px-3 py-1.5 font-medium text-[#525252] transition hover:bg-[#F7F7F5]"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Dismiss
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {m.action_status === 'confirmed' ? (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Applied to live store
                    </div>
                  ) : null}
                  {m.action_status === 'dismissed' ? (
                    <div className="mt-1 text-[11px] text-[#737373]">Action dismissed</div>
                  ) : null}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#EAEAEA] bg-[#F7F7F5] px-3.5 py-2.5 text-xs text-[#737373] w-fit">
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#737373]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#737373] [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#737373] [animation-delay:300ms]" />
                  </span>
                  <span>Analyzing live data...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Clean Input Bar with Mobile Safe Area */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="border-t border-[#EAEAEA] bg-white px-3 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center gap-2 rounded-xl border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-1.5 transition focus-within:border-[#171717] focus-within:bg-white">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about metrics, bottlenecks, or shifts..."
              aria-label="Message AI Assistant"
              className="flex-1 bg-transparent py-1 text-[13px] text-[#171717] placeholder:text-[#A3A3A3] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#171717] text-white transition hover:bg-[#262626] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
