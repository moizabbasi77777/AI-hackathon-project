'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Send, MessageSquare, Sparkles, RotateCcw } from 'lucide-react';

const SUGGESTED_PROMPTS = [
  'What should I eat today for my goal?',
  'Review my last week of progress',
  'How should I adjust my workout plan?',
  'Tips for staying consistent',
];

export default function ChatPage() {
  const { apiFetch } = useAuth();
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [contextSummary, setContextSummary] = useState(null);
  const endRef = useRef(null);

  const fetchHistory = useCallback(async () => {
    const res = await apiFetch('/api/chat?limit=50');
    if (!res.ok) return null;
    return await res.json();
  }, [apiFetch]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await fetchHistory();
      if (cancelled) return;
      if (data) setMessages(data.messages);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchHistory]);

  const handleSend = async (text) => {
    const message = (text ?? input).trim();
    if (!message || sending) return;

    setMessages((prev) => [...prev, { role: 'user', message }]);
    setInput('');
    setSending(true);

    try {
      const res = await apiFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chat failed');

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', message: data.response, createdAt: new Date().toISOString() },
      ]);
      setContextSummary(data.contextSummary);
    } catch (err) {
      toast.error(err.message);
      setMessages((prev) => [
        ...prev,
        { role: 'error', message: err.message },
      ]);
    } finally {
      setSending(false);
    }
  };

  const clearChat = () => setMessages([]);

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] min-h-[480px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
            <MessageSquare size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold">AI Coach Chat</h1>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {contextSummary ? (
                <>
                  Context: {contextSummary.hasDietPlan ? 'diet plan' : 'no diet plan'},{' '}
                  {contextSummary.hasWorkoutPlan ? 'workout plan' : 'no workout plan'},{' '}
                  {contextSummary.progressDays} days of progress
                </>
              ) : (
                'Your coach knows your plans & progress'
              )}
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={clearChat} className="btn btn-ghost btn-sm" title="Clear conversation">
            <RotateCcw size={14} /> Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="spinner" style={{ borderTopColor: 'var(--color-accent-primary)' }} />
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[rgba(218,41,28,0.1)] mb-4">
              <Sparkles size={28} style={{ color: '#ff8a7d' }} />
            </div>
            <h3 className="font-semibold mb-2">Ask your AI Coach anything</h3>
            <p className="text-sm text-[var(--color-text-muted)] max-w-sm mx-auto mb-6">
              Get personalized advice based on your diet plan, workout routine, and recent progress.
            </p>
            <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => handleSend(prompt)}
                  className="badge badge-primary cursor-pointer px-3 py-2 text-xs hover:bg-[rgba(218,41,28,0.3)] transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => {
          if (msg.role === 'error') {
            return (
              <div key={i} className="chat-bubble chat-bubble-ai" style={{ borderColor: 'rgba(239,68,68,0.3)', color: '#fca5a5' }}>
                ⚠️ {msg.message}
              </div>
            );
          }
          return (
            <div
              key={i}
              className={`chat-bubble ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}`}
            >
              <p className="whitespace-pre-wrap">{msg.message}</p>
              {msg.createdAt && (
                <p className="text-[0.65rem] opacity-60 mt-1">
                  {new Date(msg.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </p>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="chat-bubble chat-bubble-ai">
            <div className="typing-indicator">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="input flex-1"
          placeholder="Ask about your diet, workouts, or progress..."
          disabled={sending}
        />
        <button
          onClick={() => handleSend()}
          disabled={sending || !input.trim()}
          className="btn btn-primary"
          id="chat-send"
        >
          {sending ? <div className="spinner" /> : <Send size={16} />}
        </button>
      </div>
    </div>
  );
}
