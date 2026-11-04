'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Bot, RotateCcw } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { containsEpicLikeNumber } from '@/lib/epic-validation';
import type { VoterSegmentFilters } from '@/lib/voter-segments';
import type { State } from '@/types';
import styles from './ChatExperience.module.css';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface ChatExperienceProps {
  states: State[];
  initialStateId: string;
  segmentFilters?: VoterSegmentFilters;
  compact?: boolean;
}

export function ChatExperience({
  states,
  initialStateId,
  segmentFilters,
  compact = false,
}: ChatExperienceProps) {
  const { user, profile, updateProfile, loading: authLoading } = useAuth();
  const [selectedState, setSelectedState] = useState(initialStateId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question || sending) return;
    if (question.length > 1000) {
      setError('Please keep your question under 1,000 characters.');
      return;
    }
    if (containsEpicLikeNumber(question)) {
      setInput('');
      setError('Please do not share EPIC numbers in chat. This message was not sent or saved.');
      return;
    }

    const userMessage: Message = { id: crypto.randomUUID(), role: 'user', content: question };
    const assistantMessage: Message = { id: crypto.randomUUID(), role: 'assistant', content: '' };
    const conversation = [...messages, userMessage];
    setMessages([...conversation, assistantMessage]);
    setInput('');
    setSending(true);
    setError('');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversation.slice(-20).map(({ role, content }) => ({ role, content })),
          stateId: selectedState || null,
          segmentFilters,
        }),
      });

      if (!response.ok) {
        const body = await response.json() as { error?: string; code?: string };
        if (body.code === 'EPIC_NOT_ALLOWED') {
          setMessages((current) => current.filter((entry) => (
            entry.id !== assistantMessage.id && !containsEpicLikeNumber(entry.content)
          )));
          setInput('');
          setError(body.error ?? 'Please do not share EPIC numbers in chat. This message was not processed or saved.');
          return;
        }
        throw new Error(body.error || 'The assistant could not answer right now.');
      }
      if (!response.body) throw new Error('The assistant response stream is unavailable.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let pending = '';
      let responseText = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        pending += decoder.decode(value, { stream: true });
        const lines = pending.split('\n');
        pending = lines.pop() ?? '';

        for (const line of lines) {
          if (!line) continue;
          const item = JSON.parse(line) as { text?: string; error?: string };
          if (item.error) throw new Error(item.error);
          if (item.text) {
            responseText += item.text;
            setMessages((current) => current.map((message) => (
              message.id === assistantMessage.id ? { ...message, content: responseText } : message
            )));
          }
        }
      }
      pending += decoder.decode();
      if (pending.trim()) {
        const finalItem = JSON.parse(pending) as { text?: string; error?: string };
        if (finalItem.error) throw new Error(finalItem.error);
        if (finalItem.text) {
          responseText += finalItem.text;
          setMessages((current) => current.map((message) => (
            message.id === assistantMessage.id ? { ...message, content: responseText } : message
          )));
        }
      }
      if (!responseText) throw new Error('The assistant returned an empty answer. Please try again.');
      if (!profile?.onboardingChecklist.assistantUsed) {
        updateProfile({ assistantUsed: true }, crypto.randomUUID()).catch((error: unknown) => {
          console.error('Could not update assistant onboarding progress:', error);
        });
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'The assistant could not answer right now.';
      setMessages((current) => current.filter((entry) => entry.id !== assistantMessage.id));
      setError(message);
    } finally {
      setSending(false);
    }
  }

  function clearConversation() {
    setMessages([]);
    setError('');
  }

  if (authLoading) return <div className={styles.signInCard} role="status">Checking your sign-in…</div>;
  if (!user) {
    return (
      <section className={styles.signInCard}>
        <Bot size={28} aria-hidden="true" />
        <h2>Sign in to ask the assistant</h2>
        <p>Use a verified account to access the voter-information assistant.</p>
        <Link href="/login?returnTo=%2Fchat">Sign in</Link>
      </section>
    );
  }

  return (
    <section className={`${styles.chat} ${compact ? styles.compact : ''}`} aria-label="ChunavSaathi AI assistant">
      <div className={styles.toolbar}>
        <label>
          State context
          <select value={selectedState} onChange={(event) => setSelectedState(event.target.value)}>
            <option value="">All India</option>
            {selectedState && !states.some((state) => state.id === selectedState)
              && <option value={selectedState}>{selectedState}</option>}
            {states.map((state) => <option value={state.id} key={state.id}>{state.name}</option>)}
          </select>
        </label>
        <button type="button" onClick={clearConversation} disabled={!messages.length && !error} aria-label="Clear conversation">
          <RotateCcw size={16} /> Clear
        </button>
      </div>
      <div className={styles.messages} ref={scrollRef} aria-live="polite">
        {!messages.length && <div className={styles.welcome}>
          <Bot size={28} aria-hidden="true" />
          <h2>What would you like to know?</h2>
          <p>Ask about election reference data or voter services. Check official ECI sources for current announcements.</p>
          <div className={styles.prompts}>
            {['What voter services can I use?', 'How are election windows labelled?', 'What information is available for my state?'].map((prompt) => (
              <button type="button" key={prompt} onClick={() => setInput(prompt)}>{prompt}</button>
            ))}
          </div>
        </div>}
        {messages.map((message) => (
          <article className={message.role === 'user' ? styles.userMessage : styles.assistantMessage} key={message.id}>
            <span>{message.role === 'user' ? 'You' : 'ChunavSaathi assistant'}</span>
            <p>{message.content || (sending && message.role === 'assistant' ? 'Thinking…' : '')}</p>
          </article>
        ))}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      <form className={styles.composer} onSubmit={sendMessage}>
        <label className={styles.srOnly} htmlFor={compact ? 'widget-chat-input' : 'chat-input'}>Your question</label>
        <textarea
          id={compact ? 'widget-chat-input' : 'chat-input'}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Ask a voter-information question…"
          rows={compact ? 2 : 3}
          maxLength={1000}
          disabled={sending}
        />
        <div className={styles.composerFooter}>
          <span>{input.length}/1000 · Shift+Enter for a new line</span>
          <button type="submit" disabled={!input.trim() || sending} aria-label="Send message">
            <ArrowUp size={18} /> {sending ? 'Sending' : 'Send'}
          </button>
        </div>
      </form>
      <p className={styles.disclaimer}>AI-generated information can be incomplete. This independent service is not affiliated with ECI; verify important information with official sources.</p>
    </section>
  );
}
