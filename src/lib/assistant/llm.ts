/* ──────────────────────────────────────────────────────────────
 * LLM client for the Saathi AI assistant.
 *
 * ══════════════════════════════════════════════════════════════
 *  TO ACTIVATE THE ASSISTANT — just add your API key:
 *
 *  1. Open `.env` and set:
 *       ASSISTANT_API_KEY=your-key-here
 *       # optional overrides (defaults shown):
 *       ASSISTANT_BASE_URL=https://api.openai.com/v1
 *       ASSISTANT_MODEL=gpt-4o-mini
 *
 *     Any OpenAI-compatible provider works. Examples:
 *       OpenAI:      BASE_URL=https://api.openai.com/v1        MODEL=gpt-4o-mini
 *       Z.ai (GLM):  BASE_URL=https://api.z.ai/api/paas/v4     MODEL=glm-4-flash
 *       Groq:        BASE_URL=https://api.groq.com/openai/v1   MODEL=llama-3.3-70b-versatile
 *       Together:    BASE_URL=https://api.together.xyz/v1      MODEL=meta-llama/Llama-3-70b
 *
 *  2. Restart the dev server. No other code changes needed —
 *     context, memory and grounding are all wired up already.
 * ══════════════════════════════════════════════════════════════
 */

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export const ASSISTANT_API_KEY =
  process.env.ASSISTANT_API_KEY ?? process.env.OPENAI_API_KEY ?? '';
export const ASSISTANT_BASE_URL =
  process.env.ASSISTANT_BASE_URL ?? 'https://api.openai.com/v1';
export const ASSISTANT_MODEL = process.env.ASSISTANT_MODEL ?? 'gpt-4o-mini';

export function isConfigured(): boolean {
  return ASSISTANT_API_KEY.length > 0;
}

/** Call an OpenAI-compatible chat-completions endpoint. */
export async function chatCompletion(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number } = {}
): Promise<string> {
  const res = await fetch(`${ASSISTANT_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ASSISTANT_API_KEY}`,
    },
    body: JSON.stringify({
      model: ASSISTANT_MODEL,
      messages,
      temperature: opts.temperature ?? 0.4,
      max_tokens: opts.maxTokens ?? 700,
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`LLM request failed (${res.status}): ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('LLM returned an empty response');
  return content;
}
