import type { Metadata } from 'next';
import { connection } from 'next/server';
import { ElectionList, type ElectionFilters } from '@/components/elections/ElectionList';
import { elections, getElectionsWithStatus, states } from '@/lib/data';
const styles: Record<string, string> = {};

export const metadata: Metadata = {
  title: 'Election calendar | ChunavSaathi',
  description: 'Filter expected Indian election windows by status, year, and state. Verify official schedules with ECI.',
};

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ElectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; year?: string | string[]; state?: string | string[]; q?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const rawStatus = first(params.status) ?? '';
  const rawYear = first(params.year) ?? '';
  const rawState = first(params.state) ?? '';
  const initialFilters: ElectionFilters = {
    status: ['upcoming', 'ongoing', 'completed'].includes(rawStatus) ? rawStatus : '',
    year: /^\d{4}$/.test(rawYear) && elections.some((election) => String(election.year) === rawYear) ? rawYear : '',
    state: states.some((state) => state.id === rawState) ? rawState : '',
    query: (first(params.q) ?? '').slice(0, 80),
  };
  const now = new Date();

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Reference calendar</p>
        <h1>Election calendar</h1>
        <p>Statuses are computed from the listed date windows. Unless marked otherwise, these are expected windows and have not been announced by ECI.</p>
      </header>
      <ElectionList
        elections={getElectionsWithStatus(now)}
        states={states}
        now={now}
        initialFilters={initialFilters}
      />
    </main>
  );
}
