import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { requireUser } from '@/lib/auth-server';
import { containsEpicLikeNumber } from '@/lib/epic-validation';
import { chatRateLimiter } from '@/lib/rate-limiter';
import { elections, getParty, getState, states } from '@/lib/data';

type ChatMessage = { role: 'user' | 'assistant'; content: string };

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const message = value as Record<string, unknown>;
  return (message.role === 'user' || message.role === 'assistant')
    && typeof message.content === 'string'
    && message.content.trim().length > 0
    && message.content.length <= 2000;
}

function getReferenceContext(stateId: string | null): string {
  const stateContext = stateId
    ? (() => {
      const state = getState(stateId);
      const party = state?.rulingParty ? getParty(state.rulingParty) : undefined;
      const records = elections.filter((election) => election.stateId === stateId);
      return state
        ? `Selected state: ${state.name} (${state.id}); ruling party: ${party?.name ?? 'not listed'}; alliance: ${state.alliance ?? 'not listed'}; capital: ${state.capital}; election records: ${JSON.stringify(records)}.`
        : '';
    })()
    : '';

  const stateList = states.map((state) => ({
    id: state.id,
    name: state.name,
    rulingParty: state.rulingParty,
    alliance: state.alliance,
    nextDueYear: state.nextDueYear,
  }));
  return `${stateContext}\nReference states: ${JSON.stringify(stateList)}\nElection records: ${JSON.stringify(elections)}`;
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.errorResponse) return auth.errorResponse;

  const limit = chatRateLimiter.check(`user:${auth.user.uid}`);
  if (!limit.isAllowed) {
    return NextResponse.json(
      { error: 'You have sent several messages recently. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))) } }
    );
  }

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 32_000) {
    return NextResponse.json({ error: 'The chat request is too large.' }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'The chat request must contain valid JSON.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'A chat message is required.' }, { status: 400 });
  }
  const requestBody = body as Record<string, unknown>;
  const messages = requestBody.messages;
  const stateId = requestBody.stateId;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 12
    || !messages.every(isChatMessage)
    || (stateId !== null && stateId !== undefined
      && (typeof stateId !== 'string' || !states.some((state) => state.id === stateId)))) {
    return NextResponse.json({ error: 'The chat messages or selected state are invalid.' }, { status: 400 });
  }

  const totalCharacters = messages.reduce((total, message) => total + message.content.length, 0);
  if (totalCharacters > 8000 || messages[messages.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'Please shorten the conversation and send a new question.' }, { status: 400 });
  }
  if (messages.some((message) => containsEpicLikeNumber(message.content))) {
    return NextResponse.json({
      error: 'Please do not share EPIC numbers in chat. This message was not processed or saved.',
      code: 'EPIC_NOT_ALLOWED',
    }, { status: 400 });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'The assistant is not configured yet. Please use the official voter resources in the meantime.' },
      { status: 503 }
    );
  }

  try {
    const groq = new Groq({ apiKey });
    const stream = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      temperature: 0.2,
      max_tokens: 700,
      stream: true,
      messages: [
        {
          role: 'system',
          content: `You are ChunavSaathi's politically neutral voter-information assistant. Use only the reference data below for claims about state parties, alliances, and election schedules. Election entries may be demo or unverified; clearly say so and never present expected windows as official ECI announcements. Do not persuade users to support any party or candidate. If the provided data does not answer a question, say what is missing and direct the user to the relevant official Election Commission of India portal. Official links: ECI Voters' Service Portal https://voters.eci.gov.in/; electoral roll search https://electoralsearch.eci.gov.in/; Election Commission of India https://www.eci.gov.in/; voter helpline 1950. Do not claim to file complaints, access electoral rolls, or verify an individual's voter registration. Keep answers concise, accessible, and independent of ECI. Reference data: ${getReferenceContext(typeof stateId === 'string' ? stateId : null)}`,
        },
        ...messages,
      ],
    });

    const encoder = new TextEncoder();
    const responseStream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta.content;
            if (typeof text === 'string' && text) {
              controller.enqueue(encoder.encode(`${JSON.stringify({ text })}\n`));
            }
          }
          controller.enqueue(encoder.encode(`${JSON.stringify({ done: true })}\n`));
          controller.close();
        } catch (error) {
          console.error('Groq chat stream failed:', error);
          try {
            controller.enqueue(encoder.encode(`${JSON.stringify({ error: 'The assistant connection was interrupted. Please try again.' })}\n`));
            controller.close();
          } catch (streamError) {
            console.error('Could not send the chat stream error response:', streamError);
          }
        }
      },
    });

    return new Response(responseStream, {
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Failed to start Groq chat:', error);
    return NextResponse.json(
      { error: 'The assistant is temporarily unavailable. Please try again.' },
      { status: 502 }
    );
  }
}
