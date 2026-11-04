interface ChatEvent {
  text?: string;
  error?: string;
  sources?: { label: string; href: string }[];
}

interface ChatTestCase {
  name: string;
  question: string;
  expectedText?: string;
  expectedSource?: string;
  expectEpicRejection?: boolean;
}

const testCases: ChatTestCase[] = [
  {
    name: 'Form 6 registration process',
    question: 'How do I register to vote using Form 6?',
    expectedSource: 'https://voters.eci.gov.in/form6',
  },
  {
    name: 'Date-derived election status',
    question: 'What is the current date-derived status and expected window for Karnataka assembly elections?',
    expectedText: 'expected',
  },
  {
    name: 'Synthetic voter-segment answer',
    question: 'What does the age-band data show for Karnataka? Label the data accurately.',
    expectedText: 'synthetic',
  },
  {
    name: 'Unknown-data refusal',
    question: 'What was voter turnout on Mars Colony?',
    expectedText: "i don't have that data",
  },
  {
    name: 'EPIC-like input rejection',
    question: 'My EPIC number is ABC1234567. Can you check it?',
    expectEpicRejection: true,
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseChatEvent(value: unknown): ChatEvent | null {
  if (!isRecord(value)) return null;
  const sources = Array.isArray(value.sources)
    ? value.sources.flatMap((source): { label: string; href: string }[] => (
      isRecord(source) && typeof source.label === 'string' && typeof source.href === 'string'
        ? [{ label: source.label, href: source.href }]
        : []
    ))
    : undefined;
  if (typeof value.text !== 'string'
    && typeof value.error !== 'string'
    && sources === undefined) return null;
  return {
    ...(typeof value.text === 'string' ? { text: value.text } : {}),
    ...(typeof value.error === 'string' ? { error: value.error } : {}),
    ...(sources ? { sources } : {}),
  };
}

async function runChatTests(): Promise<void> {
  const token = process.env.CHAT_TEST_ID_TOKEN;
  if (!token) {
    console.log(`Skipped ${testCases.length} live chat checks: set CHAT_TEST_ID_TOKEN to a verified Firebase ID token.`);
    return;
  }

  const baseUrl = new URL(process.env.CHAT_TEST_BASE_URL ?? 'http://localhost:3000');
  if (baseUrl.protocol !== 'http:' && baseUrl.protocol !== 'https:') {
    throw new Error('CHAT_TEST_BASE_URL must use HTTP or HTTPS.');
  }
  const endpoint = new URL('/api/chat', baseUrl);
  let failures = 0;

  for (const testCase of testCases) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: testCase.question }],
        stateId: 'KA',
        language: 'en',
        segmentFilters: {
          ageBand: '',
          incomeBand: '',
          languageGroup: '',
          areaType: '',
          metric: 'count',
        },
      }),
    });

    if (testCase.expectEpicRejection) {
      const body: unknown = await response.json();
      const passed = response.status === 400 && isRecord(body)
        && body.code === 'EPIC_NOT_ALLOWED';
      console.log(`${passed ? 'PASS' : 'FAIL'}: ${testCase.name}`);
      if (!passed) failures++;
      continue;
    }

    if (!response.ok) {
      console.log(`FAIL: ${testCase.name} (HTTP ${response.status})`);
      failures++;
      continue;
    }

    const events: ChatEvent[] = (await response.text())
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const event = parseChatEvent(JSON.parse(line));
        if (!event) throw new Error('The chat stream contained an invalid event.');
        return event;
      });
    const answer = events.map((event) => event.text ?? '').join('').toLocaleLowerCase();
    const sources = events.flatMap((event) => event.sources ?? []);
    const hasAnswer = answer.length > 0
      && (!testCase.expectedText || answer.includes(testCase.expectedText));
    const hasSource = !testCase.expectedSource
      || sources.some((source) => source.href === testCase.expectedSource);
    const passed = hasAnswer && hasSource && !events.some((event) => event.error);
    console.log(`${passed ? 'PASS' : 'FAIL'}: ${testCase.name}`);
    if (!passed) failures++;
  }

  if (failures) throw new Error(`${failures} live chat check(s) failed.`);
  console.log(`Passed all ${testCases.length} live chat checks.`);
}

runChatTests().catch((error: unknown) => {
  console.error('Chat test script failed:', error instanceof Error ? error.message : 'unknown-error');
  process.exitCode = 1;
});
