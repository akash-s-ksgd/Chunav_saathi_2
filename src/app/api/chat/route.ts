import { NextResponse } from 'next/server';
import { buildSystemPrompt, retrieveContext } from '@/lib/assistant/rag';
import { chatCompletion, isConfigured, ASSISTANT_MODEL, type ChatMessage } from '@/lib/assistant/llm';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface Body {
  messages?: { role: 'user' | 'assistant'; content: string }[];
}

const MAX_HISTORY = 20; // memory window sent back with each turn

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const history = (body.messages ?? [])
    .filter(
      (m): m is { role: 'user' | 'assistant'; content: string } =>
        (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim().length > 0
    )
    .slice(-MAX_HISTORY);

  if (history.length === 0) {
    return NextResponse.json({ error: 'No message provided' }, { status: 400 });
  }

  const lastUser = [...history].reverse().find((m) => m.role === 'user');

  /* Not configured yet — answer offline from the bundled reference
   * data instead of just apologising. */
  if (!isConfigured()) {
    const ctx = retrieveContext(lastUser?.content ?? '', 4);
    const header =
      'Offline mode (no API key yet) — answering from the site\u2019s bundled reference data.\n' +
      'Add ASSISTANT_API_KEY to .env for full conversational answers.\n\n';
    const reply = ctx.text
      ? header + ctx.text
      : header +
        'I could not find that in the offline data. Try asking about a state (e.g. "Karnataka"), ' +
        'election dates, elector counts, or a voter name from the Bangalore roll.';
    return NextResponse.json({ reply, configured: false });
  }

  try {
    const system: ChatMessage = { role: 'system', content: buildSystemPrompt(lastUser?.content ?? '') };
    const reply = await chatCompletion([system, ...history]);
    return NextResponse.json({ reply, configured: true, model: ASSISTANT_MODEL });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { error: `The assistant could not be reached. ${message.slice(0, 200)}` },
      { status: 502 }
    );
  }
}
