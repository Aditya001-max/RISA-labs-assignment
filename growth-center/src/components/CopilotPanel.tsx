'use client';

import React, { useState } from 'react';
import { Bot, CheckCircle2, Send, Sparkles, Terminal, XCircle } from 'lucide-react';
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
}

interface CopilotPanelProps {
  asOfDate: string;
  geminiKey: string;
  onExecuteAction: (action: PendingAction) => Promise<void>;
}

const SAMPLE_PROMPTS = [
  'Summarize live performance & goal gap',
  'Diagnose bottlenecks and confirmed no-shows',
  'Simulate moving ₹40,000 from C02 to C04',
  'Create a task for C02 Paid Social',
  'What is our venue capacity limit?',
];

export function CopilotPanel({ asOfDate, geminiKey, onExecuteAction }: CopilotPanelProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'I am your **CampusFest 2025 Growth Analyst**. Every answer queries live deduplicated data (including any edits you make). Ask me to diagnose bottlenecks, simulate budget shifts, create confirmed tasks, or test missing-data boundaries.',
      mode: 'grounded_tool_engine',
      citations: [`Live snapshot (${asOfDate})`],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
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
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply || data.error || 'No response received.',
          mode: data.mode,
          tools_used: data.tools_used,
          citations: data.citations,
          pending_action: data.pending_action ?? null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: 'Failed to reach Copilot API. Please retry.',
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

  return (
    <aside className="bento-card flex h-[calc(100vh-6.2rem)] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#E6EDF6] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1D63FF] text-white shadow-sm">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#0F1E36]">AI Growth Copilot</h2>
            <p className="text-[11px] text-[#8395AE]">
              {geminiKey ? 'Gemini Function Calling' : 'Grounded Live-Data Engine'} · {asOfDate}
            </p>
          </div>
        </div>
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#EAF1FF] text-[#1D63FF]">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Prompt pills */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E6EDF6] bg-[#F8FAFD] px-3.5 py-2.5">
        {SAMPLE_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendMessage(p)}
            className="rounded-full border border-[#E6EDF6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#526581] transition hover:border-[#BFD4FF] hover:bg-[#EAF1FF] hover:text-[#1D63FF]"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat feed */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#1D63FF] text-white shadow-sm'
                  : 'border border-[#E6EDF6] bg-[#F8FAFD] text-[#0F1E36]'
              }`}
            >
              {m.content}
            </div>

            {m.role === 'assistant' && (m.tools_used?.length || m.citations?.length) ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1 text-[10px] text-[#8395AE]">
                {m.tools_used?.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full bg-[#EAF1FF] px-2 py-0.5 font-mono text-[#1D63FF]"
                  >
                    <Terminal className="h-2.5 w-2.5" /> {t}
                  </span>
                ))}
                {m.citations?.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            ) : null}

            {m.pending_action && !m.action_status ? (
              <div className="mt-2 w-full rounded-2xl border border-[#BFD4FF] bg-[#EAF1FF]/70 p-3.5 text-xs">
                <p className="font-semibold text-[#0F1E36]">Confirm Execution Action</p>
                <p className="mt-0.5 text-[#526581]">{m.pending_action.summary}</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => confirmAction(m.id, m.pending_action!)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#1D63FF] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1346C2]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirm & Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => dismissAction(m.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E6EDF6] bg-white px-3 py-1.5 font-medium text-[#526581] hover:bg-[#F8FAFD]"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Dismiss
                  </button>
                </div>
              </div>
            ) : null}

            {m.action_status === 'confirmed' ? (
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Applied & persisted to store
              </div>
            ) : null}
            {m.action_status === 'dismissed' ? (
              <div className="mt-1 text-[11px] text-[#8395AE]">Action dismissed.</div>
            ) : null}
          </div>
        ))}
        {loading ? (
          <div className="rounded-2xl border border-[#E6EDF6] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#8395AE]">
            Querying live funnel store...
          </div>
        ) : null}
      </div>

      {/* Input capsule */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-[#E6EDF6] bg-white p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about metrics, bottlenecks, simulations, or tasks..."
          className="flex-1 rounded-full border border-[#E6EDF6] bg-[#F8FAFD] px-4 py-2 text-xs text-[#0F1E36] placeholder:text-[#8395AE] focus:border-[#1D63FF] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1D63FF] text-white shadow-sm hover:bg-[#1346C2] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </aside>
  );
}
