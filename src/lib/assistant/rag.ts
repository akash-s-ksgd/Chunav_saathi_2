/* ──────────────────────────────────────────────────────────────
 * Grounding for the Saathi AI assistant: builds a system prompt
 * and retrieves relevant snippets from the bundled reference data
 * (states, elections, parties, electors, electoral rolls, voter
 * services) so answers stay factual. Lightweight keyword RAG —
 * no vector store needed for datasets this size.
 * ────────────────────────────────────────────────────────────── */

import fs from 'fs';
import path from 'path';
import { states, parties, elections, electors, getState } from '@/lib/revamp/data';

interface RollVoter {
  serial: number;
  name: string;
  relativeName: string;
  relation: string;
  houseNumber: string;
  age: number;
  gender: string;
}

interface RollBooth {
  boothId: string;
  assemblyConstituency: string;
  acName: string;
  stateId: string;
  district: string;
  tehsil?: string;
  village?: string;
  pollingStation: string;
  totalVoters: number;
  year?: number;
  voters?: RollVoter[];
}

let rollsCache: RollBooth[] | null = null;

function loadRollsServer(): RollBooth[] {
  if (rollsCache) return rollsCache;
  try {
    const p = path.join(process.cwd(), 'public', 'data', 'rolls.json');
    if (fs.existsSync(p)) {
      rollsCache = JSON.parse(fs.readFileSync(p, 'utf-8')).booths ?? [];
    } else {
      rollsCache = [];
    }
  } catch {
    rollsCache = [];
  }
  return rollsCache!;
}

const STOP = new Set([
  'the', 'a', 'an', 'of', 'in', 'on', 'is', 'are', 'who', 'what', 'when', 'where',
  'how', 'and', 'to', 'for', 'me', 'my', 'i', 'do', 'does', 'was', 'were', 'be',
  'tell', 'show', 'give', 'please', 'about', 'from', 'at', 'it', 'this', 'that',
  'election', 'elections', 'voter', 'voters', 'vote', 'india', 'state', 'booth',
]);

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097F\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

export interface RetrievedContext {
  text: string;
  sources: string[];
}

/** Keyword search over all bundled datasets. Returns a compact context block. */
export function retrieveContext(query: string, limit = 6): RetrievedContext {
  const tokens = tokenize(query);
  if (tokens.length === 0) return { text: '', sources: [] };

  const chunks: { text: string; source: string; score: number }[] = [];

  const score = (text: string) => {
    const lower = text.toLowerCase();
    let s = 0;
    for (const t of tokens) if (lower.includes(t)) s += 1;
    return s;
  };

  // states
  for (const st of states) {
    const text = `State: ${st.name} (${st.nameHi}), ${st.type === 'state' ? 'State' : 'UT'}. Capital: ${st.capital}. CM: ${st.chiefMinister}. Ruling: ${st.rulingParty} (${st.alliance}). Assembly seats: ${st.assemblySeats}. Last election: ${st.lastElectionYear}. Next due: ${st.nextDueYear}.`;
    const s = score(text);
    if (s > 0) chunks.push({ text, source: 'states.json', score: s });
  }

  // electors
  for (const e of Object.values(electors)) {
    const text = `Electors ${e.stateName} (${e.dataYear}): ${e.totalElectors.toLocaleString('en-IN')} total electors, ${e.pollingStations.toLocaleString('en-IN')} polling stations.`;
    const s = score(text);
    if (s > 0) chunks.push({ text, source: 'electors.json', score: s + 0.5 });
  }

  // elections
  for (const e of elections) {
    const st = getState(e.stateId);
    const text = `Election: ${st?.name ?? e.stateId} ${e.type} ${e.year}, expected window ${e.windowStart} to ${e.windowEnd}.${e.officialScheduleAnnounced ? ' Schedule announced.' : ' Schedule not yet announced.'}`;
    const s = score(text);
    if (s > 0) chunks.push({ text, source: 'elections.json', score: s });
  }

  // parties
  for (const p of parties) {
    const text = `Party: ${p.name} (${p.abbreviation}), alliance ${p.alliance}.`;
    const s = score(text);
    if (s > 0) chunks.push({ text, source: 'parties.json', score: s });
  }

  // rolls (booths + voters) — the constituent data
  for (const b of loadRollsServer()) {
    const bText = `Booth ${b.boothId} (${b.pollingStation}), ${b.village ? b.village + ', ' : ''}${b.district}, AC ${b.assemblyConstituency} ${b.acName}, ${b.totalVoters} electors on roll (${b.stateId}, year ${b.year ?? ''}).`;
    const bs = score(bText);
    if (bs > 0) chunks.push({ text: bText, source: 'rolls.json', score: bs + 0.3 });
    // search voters only if query looks specific (has a capitalized word or digits);
    // require reasonably long, word-start matches so short tokens like "cm"
    // don't substring-match random names ("paCMamma").
    const nameTokens = tokens.filter((t) => t.length >= 4);
    if (nameTokens.length && (/\d/.test(query) || /[A-Z]/.test(query.slice(1)))) {
      const matches = (b.voters ?? [])
        .filter((v) =>
          nameTokens.some(
            (t) =>
              new RegExp(`\\b${t}`, 'i').test(v.name) || new RegExp(`\\b${t}`, 'i').test(v.relativeName)
          )
        )
        .slice(0, 5);
      for (const v of matches) {
        chunks.push({
          text: `Roll record (${b.boothId} ${b.pollingStation}): #${v.serial} ${v.name}, ${v.relation} ${v.relativeName}, house ${v.houseNumber}, age ${v.age}, ${v.gender}.`,
          source: 'rolls.json',
          score: 3,
        });
      }
    }
  }

  chunks.sort((a, b) => b.score - a.score);
  const top = chunks.slice(0, limit);
  if (top.length === 0) return { text: '', sources: [] };
  return {
    text: top.map((c) => `- ${c.text}`).join('\n'),
    sources: [...new Set(top.map((c) => c.source))],
  };
}

export function buildSystemPrompt(query: string): string {
  const ctx = retrieveContext(query);
  const rollBooths = loadRollsServer();
  const rollSummary = rollBooths.length
    ? `\nElectoral-roll sample data: ${rollBooths.length} booths from Karnataka ACs ${[...new Set(rollBooths.map((b) => b.assemblyConstituency))].join(', ')} (${[...new Set(rollBooths.map((b) => b.acName))].join(', ')}), ${rollBooths.reduce((s, b) => s + b.totalVoters, 0).toLocaleString('en-IN')} sampled electors.`
    : '';

  return `You are Saathi AI, the assistant of ChunavSaathi — an independent Indian voter-information platform. You are friendly, concise and factual. You may reply in English, Hindi or Hinglish depending on the user's language.

RULES:
- Ground every factual claim in the reference context below when it is relevant. If the context does not cover the question, say so plainly and, when useful, point the user to official ECI services (voter portal: voters.eci.gov.in, roll search: electoralsearch.eci.gov.in, affidavits: affidavit.eci.gov.in).
- Never invent election dates, results, seat counts or voter statistics. Expected poll windows are estimates from bundled reference data; say "expected" and "awaiting ECI schedule" where applicable.
- You are NOT affiliated with the Election Commission of India; make that clear if asked about official status.
- For "how do I register / correct my details" questions, mention Form 6 (new registration), Form 8 (corrections/transfers) and the Voter Helpline app.
- Keep answers short (under ~150 words) unless the user asks for detail. Use simple lists when helpful.
- Electoral-roll records are OCR-extracted demo data; mention possible OCR errors when quoting them.

REFERENCE DATA${rollSummary}
${ctx.text ? `\nRELEVANT CONTEXT for this question:\n${ctx.text}` : '\n(No directly matching reference data for this question.)'}`;
}
