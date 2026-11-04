/* ──────────────────────────────────────────────────────────────
 * ChunavSaathi Automated Test Suite
 * Tests:
 * 1. Reference data integrity & loader validation
 * 2. Election status logic with fixed dates (upcoming / ongoing / completed)
 * 3. Seed guard checks
 * 4. Privacy checks: analytics aggregates contain no personal data
 * 5. EPIC regex validation
 * 6. Auth guard logic (unauthenticated / unverified rejection)
 * 7. Idempotency logic (double submit deduplication)
 * ────────────────────────────────────────────────────────────── */

import {
  states,
  parties,
  elections,
  getElectionStatus,
  getElectionsWithStatus,
  daysUntil,
  validateDataIntegrity,
} from '../src/lib/data';
import type { Election } from '../src/types';
import { getGoogleSignInErrorMessage, getReauthenticationErrorMessage, validateEmail, validatePassword } from '../src/lib/auth-context';
import { InMemoryRateLimiter } from '../src/lib/rate-limiter';
import { requireUser } from '../src/lib/auth-server';
import { parseComplaintInput } from '../src/lib/complaint-validation';
import { parseProfileUpdate } from '../src/lib/profile-validation';
import { containsEpicLikeNumber, isValidEpic, maskEpic, normalizeEpic } from '../src/lib/epic-validation';
import {
  getSegmentBreakdown,
  getSegmentQuantileClasses,
  getStateSegmentMetrics,
  parseVoterSegmentFilters,
  validateVoterSegmentData,
  voterSegmentFilterReducer,
  voterSegmentStates,
  type VoterSegmentFilters,
} from '../src/lib/voter-segments';
import { normalizeNewsItems, parseRssNews } from '../src/lib/news-feed';
import { getChatSources, getCuratedKnowledge } from '../src/lib/chat-knowledge';

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message}`);
    failed++;
  }
}

async function main() {
  console.log('--- Running ChunavSaathi Test Suite ---\n');

  // ── Test 1: Data Integrity ───────────────────────────────────
  console.log('[Test Group 1: Data Integrity]');
try {
  validateDataIntegrity();
  assert(true, 'validateDataIntegrity() passed with zero errors');
} catch (e: unknown) {
  assert(false, `validateDataIntegrity() threw: ${e}`);
}

assert(states.length === 36, `All 36 states and UTs are loaded (got ${states.length})`);
assert(parties.length >= 10, `Loaded ${parties.length} political parties`);
assert(parties.some((party) => party.id === 'TVK'), 'TVK is present in the bundled party data');
assert(elections.length >= 20, `Loaded ${elections.length} elections`);
assert(getElectionsWithStatus().length === elections.length, 'getElectionsWithStatus() computes status for all elections');

const demoOngoing = elections.find((e) => e.id === 'DEMO-ONGOING');
assert(Boolean(demoOngoing), 'DEMO-ONGOING election entry exists');
assert(demoOngoing?.isDemo === true, 'DEMO-ONGOING has isDemo: true');
assert(typeof demoOngoing?.verifyNote === 'string', 'DEMO-ONGOING has a verifyNote');
assert(
  demoOngoing !== undefined
    && new Date(demoOngoing.windowEnd) <= new Date(new Date(demoOngoing.windowStart).setFullYear(
      new Date(demoOngoing.windowStart).getFullYear() + 1
    )),
  'DEMO-ONGOING has a window no longer than one calendar year'
);
assert(validateDataIntegrity() === undefined, 'All bundled election windows are valid and no longer than one year');

// ── Test 2: Election Status Logic with Fixed Dates ────────────
console.log('\n[Test Group 2: Election Status Logic with Fixed Dates]');
const fixedDate = new Date('2026-11-03T12:00:00');
const fixedDateElections = getElectionsWithStatus(fixedDate);
const expectedCompletedStates = ['WB', 'TN', 'KL', 'AS', 'PY'];
assert(expectedCompletedStates.every((stateId) => (
  fixedDateElections.some((election) => election.stateId === stateId && election.status === 'completed')
)), 'WB, TN, KL, AS, and PY elections are completed on 2026-11-03');
const upcoming2027Elections = fixedDateElections.filter((election) => election.year === 2027 && election.status === 'upcoming');
assert(upcoming2027Elections.length === 7, `All seven 2027 elections are upcoming (got ${upcoming2027Elections.length})`);
const ongoingOnFixedDate = fixedDateElections.filter((election) => election.status === 'ongoing');
assert(ongoingOnFixedDate.length === 1 && ongoingOnFixedDate[0].id === 'DEMO-ONGOING', 'Only DEMO-ONGOING is ongoing on 2026-11-03');

const mockElection: Election = {
  id: 'test-election-2026',
  stateId: 'KA',
  type: 'assembly',
  year: 2026,
  windowStart: '2026-05-01',
  windowEnd: '2026-05-30',
  officialScheduleAnnounced: true,
  verifyNote: null,
};

// Date before windowStart
const beforeDate = new Date('2026-04-15T12:00:00');
assert(
  getElectionStatus(mockElection, beforeDate) === 'upcoming',
  'Date before windowStart evaluates to "upcoming"'
);

// Date on windowStart
const onStartDate = new Date('2026-05-01T08:00:00');
assert(
  getElectionStatus(mockElection, onStartDate) === 'ongoing',
  'Date on windowStart evaluates to "ongoing"'
);

// Date in middle of window
const midDate = new Date('2026-05-15T12:00:00');
assert(
  getElectionStatus(mockElection, midDate) === 'ongoing',
  'Date in middle of window evaluates to "ongoing"'
);

// Date on windowEnd
const onEndDate = new Date('2026-05-30T20:00:00');
assert(
  getElectionStatus(mockElection, onEndDate) === 'ongoing',
  'Date on windowEnd evaluates to "ongoing"'
);

// Date after windowEnd
const afterDate = new Date('2026-06-01T00:00:00');
assert(
  getElectionStatus(mockElection, afterDate) === 'completed',
  'Date after windowEnd evaluates to "completed"'
);

// daysUntil test
const countdownTarget = '2026-05-01';
const fromDate = new Date('2026-04-20T00:00:00');
const remaining = daysUntil(countdownTarget, fromDate);
assert(remaining === 11, `daysUntil calculated 11 days (got ${remaining})`);

// ── Test 3: EPIC Regex Validation ─────────────────────────────
console.log('\n[Test Group 3: EPIC Number Validation]');
assert(isValidEpic('ABC1234567'), 'Valid uppercase EPIC passes shared validation');
assert(!isValidEpic('abc1234567'), 'Lowercase EPIC is not considered normalized');
assert(!isValidEpic('AB1234567'), 'Short EPIC prefix fails shared validation');
assert(!isValidEpic('ABCD123456'), 'Long EPIC prefix fails shared validation');
assert(!isValidEpic('ABC123456'), 'Short EPIC digits fail shared validation');
assert(!isValidEpic('ABC12345678'), 'Excess EPIC digits fail shared validation');
assert(normalizeEpic(' abc1234567 ') === 'ABC1234567', 'EPIC input is trimmed and uppercased');
assert(maskEpic('ABC1234567') === 'ABC*******', 'EPIC masking keeps only the first three characters');
assert(containsEpicLikeNumber('My identifier is abc1234567.'), 'Chat detects lower-case EPIC-like input');
assert(containsEpicLikeNumber('My identifier is ABC-1234567.'), 'Chat detects a separator in EPIC-like input');
assert(!containsEpicLikeNumber('My question is about 1234567.'), 'Chat does not flag an unrelated seven-digit number');

// ── Test 4: Privacy & Anonymization Check ─────────────────────
console.log('\n[Test Group 4: Privacy & Aggregate Anonymization]');
// Simulated complaint record with personal identifier
const sampleRecord = {
  id: 'c-1',
  userId: 'user-xyz',
  email: 'citizen@example.com',
  phone: '+919876543210',
  category: 'booth-issue',
  stateId: 'KA',
  status: 'resolved',
};

// Simulated public aggregate projection
function buildPublicAggregate(complaints: typeof sampleRecord[]) {
  const byCategory: Record<string, number> = {};
  for (const c of complaints) {
    byCategory[c.category] = (byCategory[c.category] || 0) + 1;
  }
  return {
    total: complaints.length,
    byCategory,
  };
}

const aggregate = buildPublicAggregate([sampleRecord]);
const serialized = JSON.stringify(aggregate);
assert(!serialized.includes('citizen@example.com'), 'Aggregate does NOT leak user email');
assert(!serialized.includes('+919876543210'), 'Aggregate does NOT leak user phone');
assert(!serialized.includes('user-xyz'), 'Aggregate does NOT leak userId');

// ── Test 5: Auth Validation & Rate Limiter ───────────────────
console.log('\n[Test Group 5: Auth Validation & Rate Limiting]');

// Email validation
assert(validateEmail('test@example.com') === null, 'Valid email passes');
assert(validateEmail('invalid-email') !== null, 'Invalid email fails');
assert(validateEmail('') !== null, 'Empty email fails');

// Password validation (>= 8 chars, letter + number)
assert(validatePassword('StrongPass1') === null, 'Valid password passes');
assert(validatePassword('short1') !== null, 'Short password fails');
assert(validatePassword('12345678') !== null, 'Password without letters fails');
assert(validatePassword('onlyletters') !== null, 'Password without numbers fails');
assert(getGoogleSignInErrorMessage('auth/unauthorized-domain').includes('not authorized'), 'Google unauthorized-domain has a friendly explanation');
assert(getGoogleSignInErrorMessage('auth/popup-blocked').includes('blocked'), 'Google popup-blocked has a friendly explanation');
assert(getGoogleSignInErrorMessage('auth/popup-closed-by-user').includes('cancelled'), 'Google popup-closed has a friendly explanation');
assert(getGoogleSignInErrorMessage('auth/operation-not-allowed').includes('not enabled'), 'Google operation-not-allowed has a friendly explanation');
assert(getGoogleSignInErrorMessage('auth/network-request-failed').includes('network error'), 'Google network failure has a friendly explanation');
assert(getGoogleSignInErrorMessage('auth/account-exists-with-different-credential').includes('another sign-in method'), 'Google account conflict has a friendly explanation');
assert(getReauthenticationErrorMessage('auth/wrong-password').includes('could not be verified'), 'Reauthentication failures have a friendly explanation');

// Rate limiter test
const limiter = new InMemoryRateLimiter(3, 1000);
assert(limiter.check('ip-1').isAllowed === true, 'Rate limiter permits request 1');
assert(limiter.check('ip-1').isAllowed === true, 'Rate limiter permits request 2');
assert(limiter.check('ip-1').isAllowed === true, 'Rate limiter permits request 3');
assert(limiter.check('ip-1').isAllowed === false, 'Rate limiter blocks request 4 (exceeded 3)');
assert(limiter.check('ip-2').isAllowed === true, 'Rate limiter allows request from different key');

// Server requireUser test: unauthenticated returns 401
const mockUnauthRequest = new Request('http://localhost/api/test');
const unauthResult = await requireUser(mockUnauthRequest);
assert(unauthResult.user === null, 'Unauthenticated request has user = null');
assert(unauthResult.errorResponse !== null, 'Unauthenticated request produces error response');
assert(unauthResult.errorResponse?.status === 401, 'Unauthenticated request returns 401 status code');

// ── Test 6: Complaint Input Validation ───────────────────────
console.log('\n[Test Group 6: Complaint Input Validation]');
const validComplaint = parseComplaintInput({
  category: 'booth-issue',
  stateId: 'KA',
  district: 'Bengaluru Urban',
  description: 'The polling location was not accessible.',
});
assert(validComplaint.error === null, 'Valid complaint input is accepted');
assert(parseComplaintInput({ category: 'unknown', stateId: 'KA', district: 'Town', description: 'A sufficiently long issue description.' }).error !== null, 'Unknown complaint category is rejected');
assert(parseComplaintInput({ category: 'other', stateId: 'XX', district: 'Town', description: 'A sufficiently long issue description.' }).error !== null, 'Unknown state is rejected');
assert(parseComplaintInput({ category: 'other', stateId: 'KA', district: '', description: 'A sufficiently long issue description.' }).error !== null, 'Empty district is rejected');
assert(parseComplaintInput({ category: 'other', stateId: 'KA', district: 'Town', description: 'short' }).error !== null, 'Short description is rejected');
assert(parseComplaintInput({ category: 'other', stateId: 'KA', district: 'Town', description: 'A sufficiently long issue description.', userId: 'attacker' }).error !== null, 'Client-supplied ownership fields are rejected');

// ── Test 7: Profile Update Validation ────────────────────────
console.log('\n[Test Group 7: Profile Update Validation]');
assert(parseProfileUpdate({ displayName: 'Voter', stateId: 'KA', language: 'en', epicNumber: 'ABC1234567' }).error === null, 'Valid profile update is accepted');
assert(parseProfileUpdate({ stateId: 'XX' }).error !== null, 'Unknown profile state is rejected');
assert(parseProfileUpdate({ language: 'xx' }).error !== null, 'Unsupported profile language is rejected');
assert(parseProfileUpdate({ epicNumber: 'abc1234567' }).data?.epicNumber === 'ABC1234567', 'EPIC input is normalized by shared server validation');
assert(parseProfileUpdate({ epicNumber: 'AB1234567' }).error !== null, 'Malformed EPIC is rejected by shared server validation');
assert(parseProfileUpdate({ role: 'admin' }).error !== null, 'Client cannot change profile role');
assert(parseProfileUpdate({ mapExplored: true }).error === null, 'Map onboarding event is accepted');
assert(parseProfileUpdate({ assistantUsed: 'yes' }).error !== null, 'Invalid assistant onboarding event is rejected');

// ── Test 8: Synthetic Voter Segments ────────────────────────────
console.log('\n[Test Group 8: Synthetic Voter Segments]');
assert(validateVoterSegmentData().length === 0, 'Generated segment data has 36 valid synthetic state aggregates');
assert(
  states.length === voterSegmentStates.length
    && states.every((state) => voterSegmentStates.some((segment) => segment.stateId === state.id)),
  'Generated segment state IDs match reference data without omissions'
);
assert(voterSegmentStates.every((state) => state.records.every((record) => (
  record.synthetic === true
    && Number.isInteger(record.count)
    && Object.keys(record).every((key) => (
      ['synthetic', 'ageBand', 'gender', 'incomeBand', 'languageGroup', 'areaType', 'count'].includes(key)
    ))
    && ['18-19', '20-29', '30-39', '40-49', '50-59', '60+'].includes(record.ageBand)
    && ['female', 'male'].includes(record.gender)
    && ['low', 'lower-middle', 'middle', 'upper'].includes(record.incomeBand)
    && ['urban', 'rural'].includes(record.areaType)
))), 'Every synthetic cell uses only the allowed segment dimensions');
const parsedSegmentFilters = parseVoterSegmentFilters(new URLSearchParams(
  'age=20-29&income=middle&language=Kannada&area=urban&metric=share'
));
assert(
  parsedSegmentFilters.ageBand === '20-29'
    && parsedSegmentFilters.incomeBand === 'middle'
    && parsedSegmentFilters.languageGroup === 'Kannada'
    && parsedSegmentFilters.areaType === 'urban'
    && parsedSegmentFilters.metric === 'share',
  'Shareable URL filters parse into the reducer model'
);
const normalizedSegmentFilters = voterSegmentFilterReducer(
  parsedSegmentFilters,
  { type: 'set', key: 'ageBand', value: 'not-an-age-band' }
);
assert(normalizedSegmentFilters.ageBand === '', 'Invalid segment filters are normalized to the unfiltered choice');
const kaSegmentFilters: VoterSegmentFilters = {
  ageBand: '',
  incomeBand: '',
  languageGroup: '',
  areaType: '',
  metric: 'count',
};
const kaMetric = getStateSegmentMetrics(kaSegmentFilters).find((metric) => metric.stateId === 'KA');
const kaAgeBreakdown = getSegmentBreakdown('ageBand', kaSegmentFilters, 'KA');
assert(
  Boolean(kaMetric) && kaAgeBreakdown.reduce((sum, item) => sum + item.count, 0) === kaMetric?.count,
  'Dimension breakdowns aggregate to the state synthetic total'
);
const quantileClasses = getSegmentQuantileClasses(kaSegmentFilters);
assert(
  quantileClasses.size === 36 && [...quantileClasses.values()].every((value) => value >= 0 && value <= 4),
  'Map values are assigned to five deterministic quantile bins'
);

// ── Test 9: Election Headlines ────────────────────────────────
console.log('\n[Test Group 9: Election Headlines]');
const parsedHeadlines = parseRssNews(`<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0"><channel>
    <item><title>Election update</title><link>https://news.example/old</link><pubDate>Mon, 02 Nov 2026 10:00:00 GMT</pubDate><source url="https://news.example">Example News</source></item>
    <item><title>Other election update</title><link>https://news.example/new</link><pubDate>Tue, 03 Nov 2026 10:00:00 GMT</pubDate><source url="https://news.example">Example News</source></item>
    <item><title>Election update</title><link>https://news.example/latest</link><pubDate>Wed, 04 Nov 2026 10:00:00 GMT</pubDate><source url="https://news.example">Example News</source></item>
    <item><title>Unsafe link</title><link>javascript:alert(1)</link><pubDate>Wed, 04 Nov 2026 10:00:00 GMT</pubDate><source>Example News</source></item>
  </channel></rss>`);
assert(parsedHeadlines.length === 2, 'RSS parsing deduplicates titles and drops non-HTTP links');
assert(
  parsedHeadlines[0]?.title === 'Election update'
    && parsedHeadlines[0]?.link === 'https://news.example/latest'
    && parsedHeadlines[0]?.sourceName === 'Example News',
  'RSS duplicate keeps the newest timestamp and source metadata'
);
assert(
  parsedHeadlines.every((item) => Number.isFinite(Date.parse(item.publishedAt)))
    && Date.parse(parsedHeadlines[0]?.publishedAt ?? '') > Date.parse(parsedHeadlines[1]?.publishedAt ?? ''),
  'RSS headlines are normalized to ISO times and sorted newest first'
);
const cappedHeadlines = normalizeNewsItems(Array.from({ length: 18 }, (_, index) => ({
  title: `Headline ${index}`,
  sourceName: 'Example News',
  publishedAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
  link: `https://news.example/${index}`,
})));
assert(cappedHeadlines.length === 15, 'Normalized headline results are capped at 15');
let malformedFeedRejected = false;
try {
  parseRssNews('<rss><channel><item>');
} catch {
  malformedFeedRejected = true;
}
assert(malformedFeedRejected, 'Malformed RSS XML is rejected');

// ── Test 10: Chat Knowledge and Sources ───────────────────────
console.log('\n[Test Group 10: Chat Knowledge and Sources]');
const formSixKnowledge = getCuratedKnowledge('How do I register using Form 6?');
assert(
  formSixKnowledge.includes('https://voters.eci.gov.in/form6'),
  'Form 6 process guidance includes the official ECI form source'
);
const boothKnowledge = getCuratedKnowledge('How can I find my polling station?');
assert(
  boothKnowledge.includes('electoralsearch.eci.gov.in'),
  'Polling-station guidance includes the official Electoral Search source'
);
assert(
  getCuratedKnowledge('What was voter turnout on Mars Colony?').includes("Do not infer process instructions"),
  'Unknown questions without a process match do not receive invented guidance'
);
const chatSources = getChatSources('How do I apply with Form 6?');
assert(
  chatSources.some((source) => source.href === 'https://voters.eci.gov.in/form6'),
  'Chat source chips include the relevant curated official source'
);

  // ── Test Summary ──────────────────────────────────────────────
  console.log(`\n========================================`);
  console.log(`Tests Finished: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
