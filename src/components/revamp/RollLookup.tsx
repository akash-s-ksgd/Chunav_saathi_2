'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileSearch, Users } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { loadRolls } from '@/lib/revamp/geo';
import type { RollBooth, RollVoter } from '@/lib/revamp/booths';

export function RollLookup() {
  const [rolls, setRolls] = useState<RollBooth[] | null>(null);
  const [ac, setAc] = useState<string>('');
  const [boothId, setBoothId] = useState<string>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    loadRolls().then((r) => {
      if (!alive) return;
      setRolls(r);
      if (r.length) setAc(r[0].assemblyConstituency);
    });
    return () => {
      alive = false;
    };
  }, []);

  const acs = useMemo(() => {
    const map = new Map<string, { id: string; label: string }>();
    for (const b of rolls ?? []) {
      map.set(b.assemblyConstituency, {
        id: b.assemblyConstituency,
        label: `${b.assemblyConstituency} · ${b.acName || 'Assembly constituency'}`,
      });
    }
    return [...map.values()];
  }, [rolls]);

  const boothsForAc = useMemo(() => (rolls ?? []).filter((b) => b.assemblyConstituency === ac), [rolls, ac]);

  const voters = useMemo<RollVoter[]>(() => {
    const list = boothsForAc.filter((b) => boothId === 'all' || b.boothId === boothId);
    return list.flatMap((b) => b.voters ?? []);
  }, [boothsForAc, boothId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? voters.filter(
          (v) =>
            v.name.toLowerCase().includes(q) ||
            v.relativeName.toLowerCase().includes(q) ||
            v.houseNumber.toLowerCase().includes(q) ||
            String(v.serial) === q
        )
      : voters;
    return base.slice(0, 120);
  }, [voters, query]);

  return (
    <section id='roll' className='bg-cream py-14 sm:py-20' aria-labelledby='roll-heading'>
      <div className='mx-auto max-w-6xl px-4'>
        <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10'>
          <div>
            <p className='kicker text-rust mb-2'>
              Constituent lookup · <span lang='hi'>मतदाता खोज</span>
            </p>
            <h2
              id='roll-heading'
              className='font-display text-4xl sm:text-5xl md:text-6xl text-ink'
              style={{ textShadow: '3px 3px 0 var(--color-pink)' }}
            >
              THE ROLL, SEARCHABLE
            </h2>
            <p className='mt-3 font-label text-sm text-ink/70 max-w-lg leading-relaxed'>
              Sample electoral-roll records extracted from the bundled ECI final-roll PDFs
              (demo-data). Search by name, relative, house number or serial.
            </p>
          </div>
          <div className='flex items-center gap-2 shrink-0'>
            <span className='kicker bg-paper border-2 border-ink px-3 py-1.5 flex items-center gap-1.5 -rotate-1'>
              <FileSearch size={13} strokeWidth={2.5} /> OCR sample data
            </span>
          </div>
        </div>

        {rolls === null ? (
          <div className='border-2 border-ink bg-paper shadow-[6px_6px_0_var(--color-ink)] p-10 flex flex-col items-center gap-3'>
            <svg viewBox='0 0 100 100' className='w-10 h-10 chakra-spin' aria-hidden='true'>
              <circle cx='50' cy='50' r='40' fill='none' stroke='var(--color-chakra)' strokeWidth='6' strokeDasharray='8 6' />
            </svg>
            <p className='kicker text-ink/60'>Loading roll data…</p>
          </div>
        ) : rolls.length === 0 ? (
          <div className='border-2 border-dashed border-ink/40 bg-paper p-10 text-center'>
            <p className='font-display text-2xl text-ink'>Roll extraction in progress</p>
            <p className='font-label text-sm text-ink/70 mt-2 max-w-md mx-auto'>
              The bundled ECI roll PDFs are still being OCR-extracted in the background. Refresh in a
              little while — extracted constituents appear here automatically.
            </p>
          </div>
        ) : (
          <>
            <div className='grid sm:grid-cols-[1.1fr_1fr_1.2fr] gap-4 mb-6'>
              <div>
                <label htmlFor='ac-select' className='kicker text-ink/70 block mb-2'>
                  Assembly constituency
                </label>
                <Select value={ac} onValueChange={(v) => { setAc(v); setBoothId('all'); }}>
                  <SelectTrigger id='ac-select' className='btn-poster bg-paper rounded-none h-12 font-label font-bold uppercase tracking-wider text-xs w-full'>
                    <SelectValue placeholder='Choose AC' />
                  </SelectTrigger>
                  <SelectContent className='bg-cream border-2 border-ink rounded-none font-label max-h-72'>
                    {acs.map((a) => (
                      <SelectItem key={a.id} value={a.id} className='font-medium text-xs tracking-wide'>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label htmlFor='booth-select' className='kicker text-ink/70 block mb-2'>
                  Booth / part
                </label>
                <Select value={boothId} onValueChange={setBoothId}>
                  <SelectTrigger id='booth-select' className='btn-poster bg-paper rounded-none h-12 font-label font-bold uppercase tracking-wider text-xs w-full'>
                    <SelectValue placeholder='All booths' />
                  </SelectTrigger>
                  <SelectContent className='bg-cream border-2 border-ink rounded-none font-label max-h-72'>
                    <SelectItem value='all' className='font-medium text-xs tracking-wide'>
                      All booths
                    </SelectItem>
                    {boothsForAc.map((b) => (
                      <SelectItem key={b.boothId} value={b.boothId} className='font-medium text-xs tracking-wide'>
                        {b.boothId} · {b.pollingStation || `Part ${b.boothId.split('-').pop()}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label htmlFor='voter-search' className='kicker text-ink/70 block mb-2'>
                  Search constituents
                </label>
                <input
                  id='voter-search'
                  type='search'
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder='Name, relative, house no…'
                  className='btn-poster bg-paper rounded-none h-12 w-full px-4 font-label font-semibold text-sm placeholder:text-ink/40 focus:outline-none'
                />
              </div>
            </div>

            <div className='border-2 border-ink bg-paper shadow-[6px_6px_0_var(--color-ink)] overflow-hidden'>
              <div className='flex flex-wrap items-center justify-between gap-2 bg-ink text-cream px-4 py-2.5'>
                <p className='kicker flex items-center gap-2'>
                  <Users size={13} strokeWidth={2.5} />
                  {filtered.length === voters.length
                    ? `${voters.length} records${boothId === 'all' ? '' : ' · one booth'}`
                    : `${filtered.length} of ${voters.length} records`}
                </p>
                <p className='kicker text-cream/60'>
                  {boothsForAc.reduce((s, b) => s + (b.totalVoters ?? 0), 0).toLocaleString('en-IN')} electors sampled · {boothsForAc.length} booths
                </p>
              </div>
              <div className='max-h-96 overflow-y-auto scrollbox'>
                <table className='w-full text-left font-label text-sm'>
                  <thead className='sticky top-0 bg-cream border-b-2 border-ink z-10'>
                    <tr className='kicker text-ink/60'>
                      <th className='px-3 py-2'>#</th>
                      <th className='px-3 py-2'>Name</th>
                      <th className='px-3 py-2 hidden sm:table-cell'>Relative</th>
                      <th className='px-3 py-2'>House</th>
                      <th className='px-3 py-2'>Age</th>
                      <th className="px-3 py-2">Gender</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((v, i) => (
                      <tr key={`${v.serial}-${i}`} className='border-b border-ink/10 hover:bg-saffron/30 transition-colors'>
                        <td className='px-3 py-2 text-ink/50 text-xs'>{v.serial}</td>
                        <td className='px-3 py-2 font-semibold text-ink'>{v.name}</td>
                        <td className='px-3 py-2 text-ink/70 hidden sm:table-cell text-xs'>
                          {v.relativeName}
                          {v.relation && <span className='text-ink/40'> ({v.relation.toLowerCase()})</span>}
                        </td>
                        <td className='px-3 py-2 text-ink/70'>{v.houseNumber}</td>
                        <td className='px-3 py-2 text-ink/70'>{v.age}</td>
                        <td className="px-3 py-2 text-ink/70 text-xs">{v.gender}</td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={6} className='px-4 py-8 text-center text-ink/60'>
                          No constituents match “{query}”.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className='px-4 py-2.5 text-[0.65rem] font-label text-ink/55 bg-cream border-t-2 border-ink/10'>
                Demo data: OCR-extracted from scanned ECI final rolls (2025/2026, Karnataka AC 150 &amp;
                152). Names may contain OCR artefacts — verify with official ECI sources.
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
