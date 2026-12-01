'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Eraser, Send, ShieldAlert } from 'lucide-react';
import { Nav } from '@/components/revamp/Nav';
import { Footer } from '@/components/revamp/Footer';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
}

const STORAGE_KEY = 'chunavsaathi-assistant-memory-v1';

const SUGGESTIONS = [
  'When is the next assembly election in Kerala?',
  'How do I register as a new voter?',
  'Who is the CM of Bihar and how many seats does it have?',
  'Find voter Kusuma in the Bangalore roll',
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  /* memory: restore conversation from previous session */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Msg[];
        if (Array.isArray(parsed) && parsed.length) setMessages(parsed);
      }
    } catch {
      /* ignore corrupted memory */
    }
    setRestored(true);
  }, []);

  /* memory: persist on every change */
  useEffect(() => {
    if (!restored) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* storage full — fine */
    }
  }, [messages, restored]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  const send = useCallback(
    async (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || busy) return;
      setInput('');
      setError(null);
      const next: Msg[] = [...messages, { role: 'user', content: text }];
      setMessages(next);
      setBusy(true);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: next }),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error ?? `Request failed (${res.status})`);
        }
        setMessages([...next, { role: 'assistant', content: data.reply }]);
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Something went wrong.';
        setError(msg);
        setMessages([...next, { role: 'assistant', content: `Sorry — ${msg} Please try again.` }]);
      } finally {
        setBusy(false);
        inputRef.current?.focus();
      }
    },
    [input, busy, messages]
  );

  return (
    <div className='min-h-screen flex flex-col bg-cream'>
      <Nav />
      <main className='flex-1 w-full max-w-3xl mx-auto px-4 py-8 sm:py-10 flex flex-col'>
        {/* header */}
        <div className='flex items-start justify-between gap-4 mb-6'>
          <div>
            <Link
              href='/'
              className='kicker text-rust inline-flex items-center gap-1 hover:underline decoration-2 underline-offset-4'
            >
              <ArrowLeft size={14} strokeWidth={2.5} /> Back to home
            </Link>
            <h1
              className='font-display text-4xl sm:text-5xl text-ink mt-2'
              style={{ textShadow: '3px 3px 0 var(--color-saffron)' }}
            >
              PUCHHO KUCHH BHI
            </h1>
            <p lang='hi' className='font-display-hi text-xl text-rust mt-1'>
              पूछो कुछ भी — your election companion
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type='button'
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              className='btn-poster bg-paper text-ink text-[0.65rem] px-3 py-2 inline-flex items-center gap-1.5 shrink-0'
              aria-label='Clear conversation memory'
            >
              <Eraser size={12} strokeWidth={2.5} /> New chat
            </button>
          )}
        </div>

        {/* conversation */}
        <div className='flex-1 border-2 border-ink bg-paper shadow-[6px_6px_0_var(--color-ink)] flex flex-col min-h-[420px]'>
          <div className='bg-rust text-cream px-4 py-2.5 flex items-center justify-between border-b-2 border-ink'>
            <p className='kicker'>Saathi AI · grounded in this site&apos;s data</p>
            <p className='kicker text-cream/60 hidden sm:block'>memory: on</p>
          </div>

          <div className='flex-1 overflow-y-auto scrollbox p-4 sm:p-5 space-y-3 font-label text-sm'>
            {messages.length === 0 && (
              <div className='py-8 flex flex-col items-center text-center gap-4'>
                <svg viewBox='0 0 100 100' className='w-16 h-16' aria-hidden='true'>
                  <circle cx='50' cy='50' r='46' fill='var(--color-mist)' stroke='var(--color-ink)' strokeWidth='2.5' />
                  <circle cx='50' cy='50' r='18' fill='none' stroke='var(--color-rust)' strokeWidth='3' strokeDasharray='4 4' className='chakra-spin' />
                  <circle cx='50' cy='50' r='5' fill='var(--color-chakra)' />
                </svg>
                <p className='font-display text-2xl text-ink'>Namaste! I&apos;m Saathi.</p>
                <p className='text-ink/70 max-w-md leading-relaxed'>
                  Ask me about election dates, states, parties, voter registration, or constituents in
                  the bundled electoral rolls. I remember this conversation on your device.
                </p>
                <div className='flex flex-wrap justify-center gap-2 mt-1'>
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type='button'
                      onClick={() => send(s)}
                      className='kicker bg-cream text-ink border-2 border-ink px-3 py-2 text-[0.62rem] hover:bg-saffron transition-colors'
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) =>
              m.role === 'user' ? (
                <div key={i} className='flex justify-end'>
                  <p className='bg-chakra text-cream border-2 border-ink px-3.5 py-2.5 rounded-none rounded-tl-lg max-w-[85%] leading-relaxed whitespace-pre-wrap'>
                    {m.content}
                  </p>
                </div>
              ) : (
                <div key={i} className='flex justify-start'>
                  <p className='bg-cream text-ink border-2 border-ink px-3.5 py-2.5 rounded-none rounded-tr-lg max-w-[85%] leading-relaxed whitespace-pre-wrap'>
                    {m.content}
                  </p>
                </div>
              )
            )}

            {busy && (
              <div className='flex justify-start' aria-label='Assistant is thinking'>
                <p className='bg-cream border-2 border-ink rounded-none rounded-tr-lg px-4 py-3 flex items-center gap-1.5'>
                  <span className='w-2 h-2 rounded-full bg-rust dot-bounce' />
                  <span className='w-2 h-2 rounded-full bg-saffron dot-bounce' />
                  <span className='w-2 h-2 rounded-full bg-chakra dot-bounce' />
                </p>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* composer */}
          <form
            className='border-t-2 border-ink p-3 sm:p-4 bg-cream flex items-end gap-2'
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder='Ask about elections, states, voters…'
              aria-label='Type your question'
              className='flex-1 resize-none border-2 border-ink bg-paper px-3 py-2.5 font-label text-sm placeholder:text-ink/40 focus:outline-none min-h-[44px] max-h-32'
            />
            <button
              type='submit'
              disabled={busy || !input.trim()}
              className='btn-poster bg-rust text-cream px-4 py-2.5 inline-flex items-center gap-1.5 text-xs disabled:opacity-40 disabled:cursor-not-allowed'
            >
              <Send size={14} strokeWidth={2.5} /> Send
            </button>
          </form>
        </div>

        {error && (
          <p className='mt-3 text-xs font-label text-rust flex items-center gap-1.5'>
            <ShieldAlert size={13} strokeWidth={2.5} /> {error}
          </p>
        )}

        <p className='mt-4 text-[0.68rem] font-label text-ink/55 leading-relaxed'>
          Saathi AI answers from the reference data bundled with this site (states, election windows,
          electors and a sample of electoral rolls). It is not an official ECI service — always verify
          dates and registration status on voters.eci.gov.in. Conversation memory is stored only in
          your browser.
        </p>
      </main>
      <Footer />
    </div>
  );
}
