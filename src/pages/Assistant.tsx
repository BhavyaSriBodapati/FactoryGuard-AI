import { useEffect, useRef, useState } from 'react';
import { Bot, Send, User, Sparkles } from 'lucide-react';
import { Card, Loading, ErrorBanner } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { api } from '@/lib/api';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  source?: string;
}

const SUGGESTIONS = [
  'Which machine has the highest disruption risk?',
  'Why is production output decreasing?',
  'Which machine needs maintenance first?',
  'Which production line is most affected?',
  'What should the maintenance team do?',
  'How can we reduce material shortages?',
];

export default function Assistant() {
  const { loading: dataLoading, error: dataError, reload } = useFactoryData();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hello! I am the FactoryGuard AI Assistant. I answer questions about your factory using its live data — machine health, production lines, risks and alerts. Ask me anything, or pick a suggested question below.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [geminiReady, setGeminiReady] = useState<boolean | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.health().then((h) => setGeminiReady(h.gemini_configured)).catch(() => setGeminiReady(null));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || sending) return;
    setSendError(null);
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setInput('');
    setSending(true);
    try {
      const res = await api.assistant(q);
      setMessages((m) => [...m, { role: 'assistant', text: res.reply, source: res.source }]);
    } catch (e) {
      setSendError(e instanceof Error ? e.message : 'The assistant could not be reached.');
    } finally {
      setSending(false);
    }
  };

  if (dataLoading) return <Loading label="Preparing assistant…" />;
  if (dataError) return <ErrorBanner message={dataError} onRetry={reload} />;

  return (
    <div className="animate-fade-up flex h-full flex-col">
      <div className="mb-4">
        <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">FactoryGuard AI Assistant</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Answers come from Gemini using your factory's actual data — it never invents readings
          {geminiReady === false && ' · Gemini is not configured, so AI answers are unavailable'}
        </p>
      </div>

      <Card className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`rounded-full p-2 shrink-0 ${m.role === 'user' ? 'bg-navy-100 text-navy-700' : 'bg-navy-800 text-sky-300'}`}>
                {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'rounded-tr-sm bg-navy-800 text-white'
                  : 'rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-700'
              }`}>
                {m.text}
                {m.source === 'fallback' && (
                  <p className="mt-2 text-[11px] font-medium text-amber-600">
                    Local fallback — Gemini unavailable
                  </p>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex gap-3">
              <div className="rounded-full bg-navy-800 p-2 text-sky-300">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-4 py-3">
                <Loading label="Thinking…" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {sendError && (
          <div className="mx-5 mb-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {sendError}
          </div>
        )}

        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                disabled={sending}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-navy-300 hover:bg-navy-50 hover:text-navy-700 disabled:opacity-50"
              >
                <Sparkles className="mr-1 inline h-3 w-3 text-navy-500" />
                {s}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              className="input-field flex-1"
              placeholder="Ask about machines, production, risks or actions…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
            />
            <button type="submit" disabled={sending || !input.trim()} className="btn-primary px-4">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </Card>
    </div>
  );
}
