import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { requireUser } from '@/lib/auth-server';
import { getAdminFirestore, isAdminFirebaseConfigured } from '@/lib/firebase-admin';
import { containsEpicLikeNumber } from '@/lib/epic-validation';
import { chatRateLimiter } from '@/lib/rate-limiter';
import { getElectionsWithStatus, getParty, getState, states } from '@/lib/data';
import { getChatSources, getCuratedKnowledge } from '@/lib/chat-knowledge';
import {
  DEFAULT_SEGMENT_FILTERS,
  getSegmentBreakdown,
  getStateSegmentMetrics,
  SYNTHETIC_DATA_NOTICE,
  voterSegmentFilterReducer,
  type SegmentDimension,
  type VoterSegmentFilters,
} from '@/lib/voter-segments';
import type { ComplaintCategory, ComplaintStatus } from '@/types';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
type ComplaintAggregateStatus = ComplaintStatus;
type ComplaintAggregateCategory = ComplaintCategory;

const AGGREGATE_CACHE_MS = 5 * 60 * 1000;
const languageNames = { en: 'English', hi: 'Hindi', kn: 'Kannada' } as const;
const complaintStatuses: ComplaintAggregateStatus[] = ['pending', 'in-review', 'resolved', 'rejected'];
const complaintCategories: ComplaintAggregateCategory[] = [
  'booth-issue',
  'voter-id',
  'intimidation',
  'misinformation',
  'accessibility',
  'other',
];

interface PublicAggregateContext {
  stale: boolean;
  booths: {
    available: boolean;
    observedRecords?: number;
    sampleRecords?: number;
    limited?: boolean;
  };
  complaints: {
    available: boolean;
    observedRecords?: number;
    sampleRecords?: number;
    submittedRecords?: number;
    byStatus?: Record<ComplaintStatus, number>;
    byCategory?: Record<ComplaintCategory, number>;
    limited?: boolean;
  };
}

interface PublicAggregateCacheEntry {
  fetchedAt: number;
  value: PublicAggregateContext;
}

const publicAggregateCache = new Map<string, PublicAggregateCacheEntry>();

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const message = value as Record<string, unknown>;
  return (message.role === 'user' || message.role === 'assistant')
    && typeof message.content === 'string'
    && message.content.trim().length > 0
    && message.content.length <= 1000;
}

function parseChatSegmentFilters(value: unknown): VoterSegmentFilters | null {
  if (value === undefined) return DEFAULT_SEGMENT_FILTERS;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const rawFilters = value as Record<string, unknown>;
  const allowedKeys = ['ageBand', 'incomeBand', 'languageGroup', 'areaType', 'metric'];
  if (Object.keys(rawFilters).some((key) => !allowedKeys.includes(key))) return null;

  let filters = DEFAULT_SEGMENT_FILTERS;
  for (const key of allowedKeys as Array<keyof VoterSegmentFilters>) {
    const rawValue = rawFilters[key];
    if (rawValue === undefined) continue;
    if (typeof rawValue !== 'string') return null;
    const next = voterSegmentFilterReducer(filters, { type: 'set', key, value: rawValue });
    if (next[key] !== rawValue) return null;
    filters = next;
  }
  return filters;
}

async function getPublicAggregateContext(stateId: string | null): Promise<PublicAggregateContext> {
  const cacheKey = stateId ?? 'IN';
  const cached = publicAggregateCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < AGGREGATE_CACHE_MS) {
    return { ...cached.value, stale: false };
  }
  if (!isAdminFirebaseConfigured()) {
    return { stale: false, booths: { available: false }, complaints: { available: false } };
  }

  try {
    const firestore = getAdminFirestore();
    const boothCollection = firestore.collection('booths');
    const complaintCollection = firestore.collection('complaints');
    const boothQuery = stateId ? boothCollection.where('stateId', '==', stateId) : boothCollection;
    const complaintQuery = stateId ? complaintCollection.where('stateId', '==', stateId) : complaintCollection;
    const [boothSnapshot, complaintSnapshot] = await Promise.all([
      boothQuery.select('isSample').limit(500).get(),
      complaintQuery.select('status', 'category', 'isSample').limit(500).get(),
    ]);
    const submittedComplaintDocs = complaintSnapshot.docs.filter(
      (document) => document.get('isSample') !== true
    );

    const byStatus = Object.fromEntries(complaintStatuses.map((status) => [
      status,
      submittedComplaintDocs.filter((document) => document.get('status') === status).length,
    ])) as Record<ComplaintStatus, number>;
    const byCategory = Object.fromEntries(complaintCategories.map((category) => [
      category,
      submittedComplaintDocs.filter((document) => document.get('category') === category).length,
    ])) as Record<ComplaintCategory, number>;

    const value: PublicAggregateContext = {
      stale: false,
      booths: {
        available: boothSnapshot.size > 0,
        ...(boothSnapshot.size > 0 && {
          observedRecords: boothSnapshot.size,
          sampleRecords: boothSnapshot.docs.filter((document) => document.get('isSample') === true).length,
          limited: boothSnapshot.size === 500,
        }),
      },
      complaints: {
        available: complaintSnapshot.size > 0,
        ...(complaintSnapshot.size > 0 && {
          observedRecords: complaintSnapshot.size,
          sampleRecords: complaintSnapshot.docs.filter((document) => document.get('isSample') === true).length,
          submittedRecords: submittedComplaintDocs.length,
          byStatus,
          byCategory,
          limited: complaintSnapshot.size === 500,
        }),
      },
    };
    publicAggregateCache.set(cacheKey, { fetchedAt: Date.now(), value });
    return value;
  } catch (error) {
    console.error(
      'Could not load anonymized chatbot aggregates:',
      error instanceof Error ? error.name : 'unknown-error'
    );
    if (cached) return { ...cached.value, stale: true };
    return { stale: false, booths: { available: false }, complaints: { available: false } };
  }
}

function getReferenceContext(
  stateId: string | null,
  filters: VoterSegmentFilters,
  aggregates: PublicAggregateContext
): string {
  const elections = getElectionsWithStatus().map((election) => ({
    ...election,
    displayStatus: election.isDemo ? 'Demo' : election.status,
  }));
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
  const segmentStateMetrics = getStateSegmentMetrics(filters);
  const segmentState = stateId
    ? segmentStateMetrics.filter((metric) => metric.stateId === stateId)
    : segmentStateMetrics;
  const dimensions: SegmentDimension[] = ['ageBand', 'incomeBand', 'languageGroup', 'areaType'];
  const segmentBreakdowns = Object.fromEntries(dimensions.map((dimension) => [
    dimension,
    getSegmentBreakdown(dimension, filters, stateId ?? undefined),
  ]));
  const segmentContext = {
    notice: SYNTHETIC_DATA_NOTICE,
    selectedFilters: filters,
    stateMetrics: segmentState,
    breakdowns: segmentBreakdowns,
  };
  return `${stateContext}\nReference states: ${JSON.stringify(stateList)}\nElection records with date-derived status: ${JSON.stringify(elections)}\nSynthetic voter segment context: ${JSON.stringify(segmentContext)}\nBounded aggregate records (only aggregate fields; no personal data): ${JSON.stringify(aggregates)}`;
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
  const language = requestBody.language ?? 'en';
  const segmentFilters = parseChatSegmentFilters(requestBody.segmentFilters);
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 20
    || !messages.every(isChatMessage)
    || !segmentFilters
    || typeof language !== 'string'
    || !Object.hasOwn(languageNames, language)
    || (stateId !== null && stateId !== undefined
      && (typeof stateId !== 'string' || !states.some((state) => state.id === stateId)))) {
    return NextResponse.json({ error: 'The chat messages or selected state are invalid.' }, { status: 400 });
  }

  const totalCharacters = messages.reduce((total, message) => total + message.content.length, 0);
  if (totalCharacters > 20_000 || messages[messages.length - 1].role !== 'user') {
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

  const question = messages[messages.length - 1].content;
  const normalizedStateId = typeof stateId === 'string' ? stateId : null;
  const selectedState = normalizedStateId ? getState(normalizedStateId) : undefined;
  const aggregates = await getPublicAggregateContext(normalizedStateId);
  const referenceContext = getReferenceContext(normalizedStateId, segmentFilters, aggregates);
  const knowledge = getCuratedKnowledge(question);
  const sourceList = getChatSources(
    question,
    selectedState?.eciUrl ? { label: `${selectedState.name} Chief Electoral Officer`, href: selectedState.eciUrl } : undefined
  );
  if (/\b(age|income|language|urban|rural|synthetic|voter segment)\b/i.test(question)) {
    sourceList.unshift({ label: 'Illustrative synthetic voter segments', href: '/analytics' });
  }
  const sources = [...new Map(sourceList.map((source) => [source.href, source])).values()].slice(0, 4);

  try {
    const groq = new Groq({ apiKey, logLevel: 'off' });
    const stream = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      temperature: 0.2,
      max_tokens: 700,
      stream: true,
      messages: [
        {
          role: 'system',
          content: `You are ChunavSaathi's politically neutral voter-information assistant. Reply in ${languageNames[language as keyof typeof languageNames]}. Use only the supplied reference data for claims about states, ruling parties, alliances, election schedules, and voter segments. Election statuses are derived from the supplied dates; label DEMO records as Demo and never present expected windows as official ECI announcements. Any voter-segment numbers are illustrative synthetic data, not real voter statistics; say this clearly and never claim they describe actual electors. Use the supplied selected filters and matching aggregates for segment answers. Booth and complaint records may be unavailable, stale, or bounded to at most 500 records; do not infer totals beyond what is available, and identify partial or stale counts as such. Clearly identify sample booth and complaint records as synthetic and separate from user-submitted complaint aggregates. No booth addresses, complaint descriptions, personal identifiers, or individual complaint details are provided; never claim access to individual electoral-roll records. Use the curated process guidance and its linked official ECI sources. If the provided data does not answer a question, say exactly "I don't have that data" and direct the user to the relevant official ECI or state CEO source. Do not persuade users to support any party or candidate, and do not discuss candidates beyond the supplied reference data. Do not claim to file complaints or verify an individual's voter registration. Keep answers concise, accessible, and independent of ECI. Curated voter-service guidance: ${knowledge}\nReference context: ${referenceContext}`,
        },
        ...messages,
      ],
    });

    const encoder = new TextEncoder();
    const responseStream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify({ sources })}\n`));
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta.content;
            if (typeof text === 'string' && text) {
              controller.enqueue(encoder.encode(`${JSON.stringify({ text })}\n`));
            }
          }
          controller.enqueue(encoder.encode(`${JSON.stringify({ done: true })}\n`));
          controller.close();
        } catch (error) {
          console.error('Groq chat stream failed:', error instanceof Error ? error.name : 'unknown-error');
          try {
            controller.enqueue(encoder.encode(`${JSON.stringify({ error: 'The assistant connection was interrupted. Please try again.' })}\n`));
            controller.close();
          } catch (streamError) {
            console.error(
              'Could not send the chat stream error response:',
              streamError instanceof Error ? streamError.name : 'unknown-error'
            );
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
    console.error('Failed to start Groq chat:', error instanceof Error ? error.name : 'unknown-error');
    return NextResponse.json(
      { error: 'The assistant is temporarily unavailable. Please try again.' },
      { status: 502 }
    );
  }
}
