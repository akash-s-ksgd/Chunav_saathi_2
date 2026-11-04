'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Bot, Check, Copy, Plus, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import type { ChatSource } from '@/lib/chat-knowledge';
import { containsEpicLikeNumber } from '@/lib/epic-validation';
import type { VoterSegmentFilters } from '@/lib/voter-segments';
import type { State } from '@/types';
import styles from './ChatExperience.module.css';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
  feedback?: 'up' | 'down';
}

type StreamEvent = {
  text?: string;
  error?: string;
  sources?: ChatSource[];
  done?: boolean;
};

interface ChatExperienceProps {
  states: State[];
  initialStateId: string;
  segmentFilters?: VoterSegmentFilters;
  compact?: boolean;
}

const CHAT_STORAGE_VERSION = 'chunavsaathi.chat.v1';

function isSafeSourceHref(href: string): boolean {
  if (href.startsWith('/') && !href.startsWith('//')) return true;
  try {
    const url = new URL(href);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function parseStoredMessages(value: string): Message[] {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((entry): Message[] => {
    if (!entry || typeof entry !== 'object') return [];
    const message = entry as Record<string, unknown>;
    if ((message.role !== 'user' && message.role !== 'assistant')
      || typeof message.id !== 'string'
      || typeof message.content !== 'string'
      || !message.content
      || containsEpicLikeNumber(message.content)) return [];
    const sources = Array.isArray(message.sources)
      ? message.sources.flatMap((source): ChatSource[] => {
        if (!source || typeof source !== 'object') return [];
        const item = source as Record<string, unknown>;
        return typeof item.label === 'string'
          && typeof item.href === 'string'
          && isSafeSourceHref(item.href)
          ? [{ label: item.label.slice(0, 100), href: item.href }]
          : [];
      })
      : [];
    return [{
      id: message.id,
      role: message.role,
      content: message.content.slice(0, 10_000),
      sources,
      ...(message.feedback === 'up' || message.feedback === 'down' ? { feedback: message.feedback } : {}),
    }];
  }).slice(-20);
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
  const [storageNotice, setStorageNotice] = useState('');
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const storageKey = user ? `${CHAT_STORAGE_VERSION}:${user.uid}` : null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      if (!user?.uid || !storageKey) {
        setMessages([]);
        setLoadedUserId(null);
        return;
      }

      try {
        const saved = window.localStorage.getItem(storageKey);
        setMessages(saved ? parseStoredMessages(saved) : []);
        setStorageNotice('');
      } catch (cause) {
        setMessages([]);
        setStorageNotice('This device could not load its saved conversation.');
        console.error('Could not load local chat history:', cause instanceof Error ? cause.name : 'unknown-error');
      }
      setLoadedUserId(user.uid);
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [storageKey, user?.uid]);

  useEffect(() => {
    if (!user?.uid || loadedUserId !== user.uid || !storageKey) return;
    const timer = window.setTimeout(() => {
      const safeMessages = messages
        .filter((message) => !containsEpicLikeNumber(message.content))
        .slice(-20);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(safeMessages));
        setStorageNotice('');
      } catch (cause) {
        setStorageNotice('This device could not save the conversation. You can still clear it here.');
        console.error('Could not save local chat history:', cause instanceof Error ? cause.name : 'unknown-error');
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [loadedUserId, messages, storageKey, user?.uid]);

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
          language: profile?.language ?? 'en',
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

      function handleEvent(item: StreamEvent) {
        if (item.error) throw new Error(item.error);
        if (Array.isArray(item.sources)) {
          const safeSources = item.sources.filter((source) => (
            source && typeof source.label === 'string'
            && typeof source.href === 'string'
            && isSafeSourceHref(source.href)
          ));
          setMessages((current) => current.map((message) => (
            message.id === assistantMessage.id ? { ...message, sources: safeSources } : message
          )));
        }
        if (item.text) {
          responseText += item.text;
          setMessages((current) => current.map((message) => (
            message.id === assistantMessage.id ? { ...message, content: responseText } : message
          )));
        }
      }

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        pending += decoder.decode(value, { stream: true });
        const lines = pending.split('\n');
        pending = lines.pop() ?? '';

        for (const line of lines) {
          if (!line) continue;
          handleEvent(JSON.parse(line) as StreamEvent);
        }
      }
      pending += decoder.decode();
      if (pending.trim()) {
        handleEvent(JSON.parse(pending) as StreamEvent);
      }
      if (!responseText) throw new Error('The assistant returned an empty answer. Please try again.');
      if (!profile?.onboardingChecklist.assistantUsed) {
        updateProfile({ assistantUsed: true }, crypto.randomUUID()).catch((error: unknown) => {
          console.error(
            'Could not update assistant onboarding progress:',
            error instanceof Error ? error.name : 'unknown-error'
          );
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
    setCopiedMessageId(null);
  }

  async function copyAnswer(message: Message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
      window.setTimeout(() => setCopiedMessageId(null), 1800);
    } catch {
      setError('Could not copy this answer. You can select and copy its text instead.');
    }
  }

  function setFeedback(messageId: string, feedback: 'up' | 'down') {
    setMessages((current) => current.map((message) => (
      message.id === messageId ? { ...message, feedback } : message
    )));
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
        <button type="button" onClick={clearConversation} disabled={!messages.length && !error} aria-label="Clear chat and start a new chat">
          <Plus size={16} /> New chat
        </button>
      </div>
      <div className={styles.messages} ref={scrollRef} aria-live="polite">
        {!messages.length && <div className={styles.welcome}>
          <Bot size={28} aria-hidden="true" />
          <h2>What would you like to know?</h2>
          <p>Ask about election reference data or voter services. Check official ECI sources for current announcements.</p>
          <div className={styles.prompts}>
            {['How do I register with Form 6?', 'What is the next election window for my state?', 'What does the synthetic age-segment data show?'].map((prompt) => (
              <button type="button" key={prompt} onClick={() => setInput(prompt)}>{prompt}</button>
            ))}
          </div>
        </div>}
        {messages.map((message) => (
          <article className={message.role === 'user' ? styles.userMessage : styles.assistantMessage} key={message.id}>
            <span>{message.role === 'user' ? 'You' : 'ChunavSaathi assistant'}</span>
            <p>{message.content || (sending && message.role === 'assistant' ? 'Thinking…' : '')}</p>
            {message.role === 'assistant' && message.content && (
              <>
                {message.sources && message.sources.length > 0 && (
                  <div className={styles.sources}>
                    <strong>Sources</strong>
                    {message.sources.map((source) => (
                      isSafeSourceHref(source.href) && source.href.startsWith('/')
                        ? <Link href={source.href} key={source.href}>{source.label}</Link>
                        : isSafeSourceHref(source.href)
                          ? <a href={source.href} target="_blank" rel="noopener noreferrer" key={source.href}>{source.label}</a>
                          : null
                    ))}
                  </div>
                )}
                <div className={styles.messageActions} role="group" aria-label="Answer actions">
                  <button type="button" onClick={() => void copyAnswer(message)} aria-label="Copy answer">
                    {copiedMessageId === message.id ? <Check size={16} /> : <Copy size={16} />}
                    <span>{copiedMessageId === message.id ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedback(message.id, 'up')}
                    aria-label="Helpful answer"
                    aria-pressed={message.feedback === 'up'}
                  ><ThumbsUp size={16} /></button>
                  <button
                    type="button"
                    onClick={() => setFeedback(message.id, 'down')}
                    aria-label="Not helpful answer"
                    aria-pressed={message.feedback === 'down'}
                  ><ThumbsDown size={16} /></button>
                </div>
              </>
            )}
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
      {storageNotice && <p className={styles.storageNotice} role="status">{storageNotice}</p>}
      {user && <p className={styles.storageNote}>This conversation is saved on this device only. Use New chat to clear it.</p>}
      <p className={styles.disclaimer}>AI-generated information can be incomplete. This independent service is not affiliated with ECI; verify important information with official sources.</p>
    </section>
  );
}
