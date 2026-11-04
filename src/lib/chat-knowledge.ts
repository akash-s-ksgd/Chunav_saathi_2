import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ChatSource {
  label: string;
  href: string;
}

interface KnowledgeArticle {
  title: string;
  keywords: string[];
  guidance: string;
  source: ChatSource;
}

const knowledgeMarkdown = readFileSync(
  join(process.cwd(), 'knowledge', 'voter-services.md'),
  'utf8'
);

function parseKnowledgeArticles(markdown: string): KnowledgeArticle[] {
  return markdown.split(/^## /m).slice(1).flatMap((section) => {
    const [titleLine, ...lines] = section.split(/\r?\n/);
    const title = titleLine?.trim();
    const keywordLine = lines.find((line) => line.startsWith('Keywords:'));
    const sourceLine = lines.find((line) => line.startsWith('Source:'));
    const sourceMatch = sourceLine?.match(/Source:\s*\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/);
    if (!title || !keywordLine || !sourceMatch) return [];

    return [{
      title,
      keywords: keywordLine.slice('Keywords:'.length).split(',').map((keyword) => keyword.trim().toLocaleLowerCase()),
      guidance: lines
        .filter((line) => line.trim() && !line.startsWith('Keywords:') && !line.startsWith('Source:'))
        .join(' ')
        .trim(),
      source: { label: sourceMatch[1], href: sourceMatch[2] },
    }];
  });
}

const knowledgeArticles = parseKnowledgeArticles(knowledgeMarkdown);

function matchingArticles(question: string): KnowledgeArticle[] {
  const normalized = question.toLocaleLowerCase();
  return knowledgeArticles.filter((article) => article.keywords.some((keyword) => (
    keyword.length > 0 && normalized.includes(keyword)
  )));
}

export function getCuratedKnowledge(question: string): string {
  const matches = matchingArticles(question);
  if (!matches.length) return 'No curated voter-service process entry matched this question. Do not infer process instructions.';
  return matches.map((article) => (
    `${article.title}: ${article.guidance} Official source: ${article.source.href}`
  )).join('\n');
}

export function getChatSources(question: string, stateSource?: ChatSource): ChatSource[] {
  const sources: ChatSource[] = [
    ...matchingArticles(question).map((article) => article.source),
    { label: 'ChunavSaathi reference data and limitations', href: '/about' },
    { label: 'Election Commission of India', href: 'https://www.eci.gov.in/' },
  ];
  if (stateSource) sources.unshift(stateSource);
  const unique = new Map<string, ChatSource>();
  for (const source of sources) {
    if (!unique.has(source.href)) unique.set(source.href, source);
  }
  return [...unique.values()].slice(0, 4);
}
