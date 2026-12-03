'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Landmark,
  Users,
  CalendarClock,
  ExternalLink,
  MapPin,
  ChevronLeft,
  Navigation,
  Store,
  MousePointerClick,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { states, electors, getParty, getState } from '@/lib/revamp/data';
import {
  loadSummary,
  loadIndiaStates,
  loadDistricts,
  loadRolls,
  buildStateNameMap,
  geometryToPath,
  featuresBbox,
  type GeoFeature,
  type DistrictSummary,
} from '@/lib/revamp/geo';
import { getDemoBooths, getRollBooths, openDirections, type Booth } from '@/lib/revamp/booths';

function formatCrore(n: number) {
  return (n / 1e7).toFixed(2) + ' Cr';
}

type View = 'india' | 'state' | 'district';

/* ── zoom math: fit a map-space bbox into the viewBox ─────────── */
function fitTransform(
  vb: [number, number, number, number],
  box: [number, number, number, number]
): { transform: string } {
  const [vx, vy, vw, vh] = vb;
  const [bx0, by0, bx1, by1] = box;
  const bw = Math.max(bx1 - bx0, 0.01);
  const bh = Math.max(by1 - by0, 0.01);
  const k = Math.min(vw / bw, vh / bh);
  const tx = vx + (vw - k * bw) / 2 - k * bx0;
  const ty = vy + (vh - k * bh) / 2 - k * by0;
  return { transform: `translate(${tx}px, ${ty}px) scale(${k})` };
}

/* summary bbox [minLng, minLat, maxLng, maxLat] → map space (y flipped) */
function toMapBox(b: [number, number, number, number]): [number, number, number, number] {
  return [b[0], -b[3], b[2], -b[1]];
}

function normStateName(name: string) {
  return name.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ').trim();
}

export function StateExplorer() {
  const [stateId, setStateId] = useState('KA');
  const [district, setDistrict] = useState<string | null>(null);
  const [view, setView] = useState<View>('india');
  const [indiaFeatures, setIndiaFeatures] = useState<GeoFeature[] | null>(null);
  const [nameMap, setNameMap] = useState<Map<string, string> | null>(null);
  const [loadingBase, setLoadingBase] = useState(true);
  const [districtList, setDistrictList] = useState<DistrictSummary[]>([]);
  const [districtFeatures, setDistrictFeatures] = useState<GeoFeature[]>([]);
  const [rolls, setRolls] = useState<Awaited<ReturnType<typeof loadRolls>>>([]);

  const state = getState(stateId);
  const electorData = electors[stateId];
  const party = state?.rulingParty ? getParty(state.rulingParty) : undefined;

  const grouped = useMemo(() => {
    const s = states.filter((x) => x.type === 'state');
    const ut = states.filter((x) => x.type !== 'state');
    return { s, ut };
  }, []);

  /* base layers */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [features, summary, rollData] = await Promise.all([
          loadIndiaStates(),
          loadSummary(),
          loadRolls().catch(() => [] as Awaited<ReturnType<typeof loadRolls>>),
        ]);
        if (!alive) return;
        setIndiaFeatures(features);
        setNameMap(buildStateNameMap(summary));
        setRolls(rollData);
      } catch {
        /* map stays blank; rest of the section still works */
      } finally {
        if (alive) setLoadingBase(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* district summaries + shapes for current state */
  useEffect(() => {
    let alive = true;
    setDistrictFeatures([]);
    (async () => {
      try {
        const summary = await loadSummary();
        const entry = summary.states[stateId];
        const list = summary.districts[stateId] ?? [];
        if (!alive) return;
        setDistrictList(list);
        if (!entry) return;
        const feats = await loadDistricts(entry.file);
        if (!alive) return;
        const stNm = list[0]?.st_nm ?? '';
        setDistrictFeatures(
          stNm ? feats.filter((f) => normStateName(f.properties.st_nm ?? '') === normStateName(stNm)) : feats
        );
      } catch {
        if (alive) setDistrictFeatures([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [stateId]);

  /* ── map geometry ── */
  const vb = useMemo(() => {
    if (!indiaFeatures) return null;
    const b = featuresBbox(indiaFeatures);
    if (!b) return null;
    const [minX, minY, maxX, maxY] = b;
    const box: [number, number, number, number] = [minX - 1, -maxY - 1, maxX + 1, -minY + 1];
    return { box, str: `${box[0]} ${box[1]} ${box[2] - box[0]} ${box[3] - box[1]}` };
  }, [indiaFeatures]);

  const stateBox = useMemo(() => {
    if (!districtList.length) return null;
    const bxs = districtList.map((d) => d.bbox);
    return toMapBox([
      Math.min(...bxs.map((b) => b[0])),
      Math.min(...bxs.map((b) => b[1])),
      Math.max(...bxs.map((b) => b[2])),
      Math.max(...bxs.map((b) => b[3])),
    ]);
  }, [districtList]);

  const activeDistrict = useMemo(
    () => districtList.find((d) => d.district.toLowerCase() === (district ?? '').toLowerCase()),
    [districtList, district]
  );

  const zoom = useMemo(() => {
    if (!vb) return { transform: 'translate(0px, 0px) scale(1)' };
    if (view === 'state' && stateBox) return fitTransform(vb.box, stateBox);
    if (view === 'district' && activeDistrict) return fitTransform(vb.box, toMapBox(activeDistrict.bbox));
    return { transform: 'translate(0px, 0px) scale(1)' };
  }, [vb, view, stateBox, activeDistrict]);

  /* ── booths ── */
  const stateBooths = useMemo<Booth[]>(() => {
    if (view === 'india' || !districtList.length) return [];
    return districtList.flatMap((d) => getDemoBooths(d.stateId, d.district, d.centroid, d.bbox)).slice(0, 90);
  }, [view, districtList]);

  const districtBooths = useMemo<Booth[]>(() => {
    if (view !== 'district' || !activeDistrict) return [];
    const rollBooths = getRollBooths(rolls, activeDistrict.district, activeDistrict.bbox);
    return rollBooths.length ? rollBooths : getDemoBooths(activeDistrict.stateId, activeDistrict.district, activeDistrict.centroid, activeDistrict.bbox);
  }, [view, activeDistrict, rolls]);

  /* ── handlers ── */
  const selectState = useCallback((sid: string) => {
    setStateId(sid);
    setDistrict(null);
    setView('state');
  }, []);

  const onStatePathClick = useCallback(
    (f: GeoFeature) => {
      if (!nameMap) return;
      const sid = nameMap.get(normStateName(f.properties.st_nm ?? ''));
      if (sid) selectState(sid);
    },
    [nameMap, selectState]
  );

  const national = useMemo(() => {
    const totals = Object.values(electors).reduce(
      (acc, e) => ({
        electors: acc.electors + (e?.totalElectors ?? 0),
        stations: acc.stations + (e?.pollingStations ?? 0),
      }),
      { electors: 0, stations: 0 }
    );
    return {
      ...totals,
      states: grouped.s.length,
      uts: grouped.ut.length,
    };
  }, [grouped]);

  if (!state) return null;

  const details = [
    { icon: Landmark, label: 'Capital', value: state.capital },
    {
      icon: Building2,
      label: 'Ruling party',
      value: `${party?.abbreviation ?? state.rulingParty} · ${state.alliance}`,
    },
    { icon: Users, label: 'Assembly seats', value: String(state.assemblySeats) },
    { icon: CalendarClock, label: 'Next election due', value: String(state.nextDueYear) },
  ];

  return (
    <section id='states' className='bg-paper border-y-2 border-ink py-14 sm:py-20' aria-labelledby='states-heading'>
      <div className='mx-auto max-w-6xl px-4'>
        <div className='flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10'>
          <div>
            <p className='kicker text-rust mb-2'>
              State &amp; booth explorer · <span lang='hi'>राज्य जानकारी</span>
            </p>
            <h2
              id='states-heading'
              className='font-display text-4xl sm:text-5xl md:text-6xl text-ink'
              style={{ textShadow: '3px 3px 0 var(--color-saffron)' }}
            >
              KNOW YOUR STATE
            </h2>
          </div>
          <div className='w-full md:w-72'>
            <label htmlFor='state-select' className='kicker text-ink/70 block mb-2'>
              Pick a state or UT
            </label>
            <Select value={view === 'india' ? undefined : stateId} onValueChange={selectState}>
              <SelectTrigger
                id='state-select'
                className='btn-poster bg-cream rounded-none h-12 font-label font-bold uppercase tracking-wider text-sm w-full'
              >
                <SelectValue placeholder='Choose state' />
              </SelectTrigger>
              <SelectContent className='bg-cream border-2 border-ink rounded-none font-label max-h-72'>
                <SelectGroup>
                  <SelectLabel className='kicker text-rust'>States</SelectLabel>
                  {grouped.s.map((s) => (
                    <SelectItem key={s.id} value={s.id} className='font-medium uppercase text-sm tracking-wide'>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className='kicker text-rust'>Union Territories</SelectLabel>
                  {grouped.ut.map((s) => (
                    <SelectItem key={s.id} value={s.id} className='font-medium uppercase text-sm tracking-wide'>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* breadcrumb */}
        <div className='flex flex-wrap items-center gap-2 mb-4 font-label'>
          <button
            type='button'
            onClick={() => {
              setView('india');
              setDistrict(null);
            }}
            className={`kicker px-2 py-1 border-2 transition-colors ${
              view === 'india' ? 'bg-ink text-cream border-ink' : 'bg-cream text-ink border-ink hover:bg-saffron'
            }`}
          >
            India
          </button>
          {view !== 'india' && (
            <>
              <ChevronLeft size={14} className='rotate-180 text-ink/40' aria-hidden='true' />
              <button
                type='button'
                onClick={() => {
                  setView('state');
                  setDistrict(null);
                }}
                className={`kicker px-2 py-1 border-2 transition-colors ${
                  view === 'state' ? 'bg-ink text-cream border-ink' : 'bg-cream text-ink border-ink hover:bg-saffron'
                }`}
              >
                {state.name}
              </button>
            </>
          )}
          {view === 'district' && activeDistrict && (
            <>
              <ChevronLeft size={14} className='rotate-180 text-ink/40' aria-hidden='true' />
              <span className='kicker px-2 py-1 bg-saffron text-ink border-2 border-ink'>
                {activeDistrict.district}
              </span>
            </>
          )}
        </div>

        <div className='grid lg:grid-cols-[1.15fr_1fr] gap-6'>
          {/* ── map card ── */}
          <div className='relative border-2 border-ink bg-cream shadow-[6px_6px_0_var(--color-ink)] overflow-hidden min-h-[380px] sm:min-h-[460px]'>
            {loadingBase && (
              <div className='absolute inset-0 flex flex-col items-center justify-center gap-3 z-10 bg-cream/80'>
                <svg viewBox='0 0 100 100' className='w-12 h-12 chakra-spin' aria-hidden='true'>
                  <circle cx='50' cy='50' r='40' fill='none' stroke='var(--color-chakra)' strokeWidth='6' strokeDasharray='8 6' />
                  <circle cx='50' cy='50' r='4' fill='var(--color-rust)' />
                </svg>
                <p className='kicker text-ink/60'>Unrolling the map…</p>
              </div>
            )}
            {indiaFeatures && vb && (
              <svg
                viewBox={vb.str}
                className='w-full h-full absolute inset-0'
                role='img'
                aria-label={`Interactive map of India — currently showing ${
                  view === 'district' ? `${district} district` : view === 'state' ? state.name : 'all states'
                }`}
              >
                <g className='map-zoom' style={zoom as React.CSSProperties}>
                  {/* india base layer */}
                  {indiaFeatures.map((f, i) => {
                    const sid = nameMap?.get(normStateName(f.properties.st_nm ?? ''));
                    const isSel = view !== 'india' && sid === stateId;
                    return (
                      <path
                        key={`s-${i}`}
                        d={geometryToPath(f.geometry)}
                        className='geo-shape'
                        fill={isSel ? 'var(--color-mist)' : i % 2 === 0 ? 'var(--color-paper)' : '#efe9db'}
                        stroke={isSel ? 'var(--color-rust)' : 'var(--color-ink)'}
                        strokeWidth={isSel ? 0.12 : 0.05}
                        onClick={() => view === 'india' && onStatePathClick(f)}
                        style={{ cursor: view === 'india' ? 'pointer' : 'default' }}
                      >
                        <title>{f.properties.st_nm}</title>
                      </path>
                    );
                  })}

                  {/* districts of the selected state */}
                  {view !== 'india' &&
                    districtFeatures.map((f, i) => (
                      <path
                        key={`d-${i}`}
                        d={geometryToPath(f.geometry)}
                        className='geo-shape'
                        fill='var(--color-paper)'
                        stroke='var(--color-ink)'
                        strokeWidth={0.045}
                        onClick={() => {
                          const name = f.properties.district;
                          if (name) {
                            setDistrict(name);
                            setView('district');
                          }
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <title>{f.properties.district}</title>
                      </path>
                    ))}

                  {/* highlighted district */}
                  {view === 'district' && activeDistrict && (
                    <path
                      d={
                        geometryToPath(
                          districtFeatures.find(
                            (f) => (f.properties.district ?? '').toLowerCase() === district!.toLowerCase()
                          )?.geometry as GeoFeature['geometry']
                        ) ?? ''
                      }
                      fill='var(--color-saffron-soft)'
                      stroke='var(--color-ink)'
                      strokeWidth={0.08}
                      pointerEvents='none'
                    />
                  )}

                  {/* booth dots — state view */}
                  {view === 'state' &&
                    stateBooths.map((b) => (
                      <circle
                        key={`sb-${b.id}`}
                        cx={b.lng}
                        cy={-b.lat}
                        r={0.055}
                        fill='var(--color-rust)'
                        stroke='var(--color-ink)'
                        strokeWidth={0.018}
                        className='booth-dot'
                        style={{ cursor: 'pointer' }}
                        onClick={() => openDirections(b)}
                      >
                        <title>{`${b.name} — tap for directions`}</title>
                      </circle>
                    ))}

                  {/* booth dots — district view */}
                  {view === 'district' &&
                    districtBooths.map((b) => (
                      <g key={`db-${b.id}`} style={{ cursor: 'pointer' }} onClick={() => openDirections(b)}>
                        <circle cx={b.lng} cy={-b.lat} r={0.08} fill='var(--color-rust)' stroke='var(--color-ink)' strokeWidth={0.025} className='booth-dot' />
                        <circle cx={b.lng} cy={-b.lat} r={0.2} fill='none' stroke='var(--color-rust)' strokeWidth={0.02} opacity={0.5} />
                        <title>{`${b.name} — tap for directions`}</title>
                      </g>
                    ))}
                </g>
              </svg>
            )}

            {/* legend */}
            <div className='absolute bottom-2 right-2 bg-paper border-2 border-ink px-3 py-1.5 flex items-center gap-3 z-10'>
              <span className='flex items-center gap-1 kicker text-[0.6rem] text-ink/70'>
                <span className='w-2 h-2 rounded-full bg-rust border border-ink inline-block' aria-hidden='true' /> Booth
              </span>
              <span className='kicker text-[0.6rem] text-ink/50'>demo positions</span>
            </div>
          </div>

          {/* ── info panel ── */}
          <AnimatePresence mode='wait'>
            <motion.div
              key={`${view}-${stateId}-${district ?? ''}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className='flex flex-col gap-4'
            >
              {view === 'india' ? (
                <article className='border-2 border-ink bg-cream shadow-[6px_6px_0_var(--color-ink)] overflow-hidden'>
                  <div className='p-6 bg-rust text-cream relative'>
                    <p className='kicker text-cream/80'>Republic of India · <span lang='hi'>भारत गणराज्य</span></p>
                    <h3 className='font-display text-4xl mt-2' style={{ textShadow: '3px 3px 0 var(--color-ink)' }}>
                      BHARAT
                    </h3>
                    <p lang='hi' className='font-display-hi text-2xl text-yellow mt-1' style={{ textShadow: '2px 2px 0 var(--color-ink)' }}>
                      भारत
                    </p>
                    <p className='font-label text-sm text-cream/90 mt-4 max-w-sm leading-relaxed'>
                      The world&apos;s largest democracy. Start here — then zoom into any state to see
                      its government, districts and polling booths.
                    </p>
                  </div>
                  <div className='p-6'>
                    <dl className='grid grid-cols-2 gap-4'>
                      <div className='ticket-edge bg-paper p-3'>
                        <dt className='kicker text-ink/60 flex items-center gap-1.5'>
                          <Landmark size={13} strokeWidth={2.5} /> States + UTs
                        </dt>
                        <dd className='font-label font-bold text-ink mt-1.5 text-sm sm:text-base'>
                          {national.states} states · {national.uts} UTs
                        </dd>
                      </div>
                      <div className='ticket-edge bg-paper p-3'>
                        <dt className='kicker text-ink/60 flex items-center gap-1.5'>
                          <Users size={13} strokeWidth={2.5} /> Electors
                        </dt>
                        <dd className='font-label font-bold text-ink mt-1.5 text-sm sm:text-base'>
                          {formatCrore(national.electors)} (2024 rolls)
                        </dd>
                      </div>
                      <div className='ticket-edge bg-paper p-3'>
                        <dt className='kicker text-ink/60 flex items-center gap-1.5'>
                          <Store size={13} strokeWidth={2.5} /> Polling stations
                        </dt>
                        <dd className='font-label font-bold text-ink mt-1.5 text-sm sm:text-base'>
                          {national.stations.toLocaleString('en-IN')}
                        </dd>
                      </div>
                      <div className='ticket-edge bg-paper p-3'>
                        <dt className='kicker text-ink/60 flex items-center gap-1.5'>
                          <Building2 size={13} strokeWidth={2.5} /> Lok Sabha seats
                        </dt>
                        <dd className='font-label font-bold text-ink mt-1.5 text-sm sm:text-base'>543</dd>
                      </div>
                    </dl>
                    <div className='mt-4 bg-ink text-cream p-4 border-2 border-ink flex items-start gap-3'>
                      <MousePointerClick size={18} strokeWidth={2.5} className='text-saffron shrink-0 mt-0.5' />
                      <p className='font-label text-sm leading-relaxed'>
                        <strong className='font-display'>Tap any state on the map</strong> — or pick one
                        from the dropdown above — to zoom in and explore its districts and booths.
                      </p>
                    </div>
                    <div className='mt-4'>
                      <p className='kicker text-ink/60 mb-2'>Popular picks</p>
                      <div className='flex flex-wrap gap-2'>
                        {['KA', 'MH', 'UP', 'KL', 'BR', 'DL'].map((sid) => {
                          const s = getState(sid);
                          if (!s) return null;
                          return (
                            <button
                              key={sid}
                              type='button'
                              onClick={() => selectState(sid)}
                              className='kicker bg-paper text-ink border-2 border-ink px-3 py-1.5 text-[0.62rem] hover:bg-saffron transition-colors'
                            >
                              {s.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <p className='text-[0.7rem] font-label text-ink/60 mt-4 leading-relaxed'>
                      Elector and polling-station figures: ECI final electoral rolls w.r.t. 01.01.2024,
                      summed across all states and UTs bundled with this site.
                    </p>
                  </div>
                </article>
              ) : view === 'district' && activeDistrict ? (
                <article className='border-2 border-ink bg-cream shadow-[6px_6px_0_var(--color-ink)] p-5 sm:p-6'>
                  <p className='kicker text-rust flex items-center gap-1.5'>
                    <MapPin size={13} strokeWidth={2.5} /> District · <span lang='hi'>ज़िला</span>
                  </p>
                  <h3 className='font-display text-3xl text-ink mt-1' style={{ textShadow: '2px 2px 0 var(--color-saffron)' }}>
                    {activeDistrict.district.toUpperCase()}
                  </h3>
                  <p className='text-sm font-label text-ink/70 mt-1'>
                    {state.name} · {districtList.length} districts in state
                  </p>

                  <div className='mt-4 border-t-2 border-dashed border-ink/30 pt-4'>
                    <p className='kicker text-ink/70 mb-3 flex items-center gap-1.5'>
                      <Store size={13} strokeWidth={2.5} /> Polling booths in this district
                    </p>
                    <ul className='space-y-2 max-h-72 overflow-y-auto scrollbox pr-1'>
                      {districtBooths.map((b) => (
                        <li
                          key={b.id}
                          className='border-2 border-ink bg-paper p-3 flex items-start justify-between gap-3 hover:bg-saffron/30 transition-colors'
                        >
                          <div className='min-w-0'>
                            <p className='font-label font-bold text-sm text-ink leading-snug'>{b.name}</p>
                            <p className='text-[0.7rem] font-label text-ink/60 mt-0.5'>
                              {b.source === 'roll' ? (
                                <>
                                  From ECI roll{b.totalVoters ? ` · ${b.totalVoters} electors sampled` : ''} · {b.boothId}
                                </>
                              ) : (
                                <>Demo booth · approximate position</>
                              )}
                            </p>
                          </div>
                          <button
                            type='button'
                            onClick={() => openDirections(b)}
                            className='btn-poster bg-rust text-cream text-[0.62rem] px-2.5 py-2 shrink-0 inline-flex items-center gap-1'
                            aria-label={`Get directions to ${b.name}`}
                          >
                            <Navigation size={12} strokeWidth={2.5} /> Route
                          </button>
                        </li>
                      ))}
                      {districtBooths.length === 0 && (
                        <li className='text-sm font-label text-ink/60 p-3'>No booth data for this district yet.</li>
                      )}
                    </ul>
                    <p className='text-[0.65rem] font-label text-ink/55 mt-3 leading-relaxed'>
                      Route opens Google Maps from your current location. Demo booths use approximate
                      positions; Bangalore Urban booths come from OCR&apos;d ECI final rolls.
                    </p>
                  </div>
                </article>
              ) : (
                <article className='border-2 border-ink bg-cream shadow-[6px_6px_0_var(--color-ink)] overflow-hidden'>
                  <div className='p-6 bg-rust text-cream relative'>
                    <p className='kicker text-cream/80'>
                      {state.type === 'state' ? 'State' : 'Union Territory'} · ID {state.id}
                    </p>
                    <h3 className='font-display text-3xl mt-2' style={{ textShadow: '3px 3px 0 var(--color-ink)' }}>
                      {state.name.toUpperCase()}
                    </h3>
                    <p lang='hi' className='font-display-hi text-xl text-yellow mt-1' style={{ textShadow: '2px 2px 0 var(--color-ink)' }}>
                      {state.nameHi}
                    </p>
                    <p className='font-label text-sm text-cream/90 mt-4'>
                      Chief Minister: <strong>{state.chiefMinister}</strong>
                    </p>
                    {party && (
                      <span className='kicker inline-flex items-center gap-2 mt-4 px-3 py-1.5 border-2 border-ink bg-cream text-ink'>
                        <span
                          aria-hidden='true'
                          className='w-3 h-3 rounded-full border border-ink inline-block'
                          style={{ background: party.color }}
                        />
                        {party.name} ({party.abbreviation})
                      </span>
                    )}
                    <a
                      href={state.eciUrl}
                      target='_blank'
                      rel='noreferrer'
                      className='btn-poster bg-saffron text-ink px-4 py-2.5 text-xs inline-flex items-center gap-2 mt-5'
                    >
                      ECI page <ExternalLink size={13} strokeWidth={3} />
                    </a>
                  </div>
                  <div className='p-6'>
                    <dl className='grid grid-cols-2 gap-4'>
                      {details.map(({ icon: Icon, label, value }) => (
                        <div key={label} className={`ticket-edge bg-paper p-3 ${value.length > 12 ? 'col-span-2' : ''}`}>
                          <dt className='kicker text-ink/60 flex items-center gap-1.5'>
                            <Icon size={13} strokeWidth={2.5} /> {label}
                          </dt>
                          <dd className='font-label font-bold text-ink mt-1.5 text-sm sm:text-base break-words'>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    {electorData && (
                      <div className='mt-4 bg-ink text-cream p-4 border-2 border-ink'>
                        <p className='kicker text-saffron'>Electoral roll · {electorData.dataYear}</p>
                        <div className='flex flex-wrap gap-x-6 gap-y-1 mt-2 font-label'>
                          <p className='text-sm'>
                            <strong className='font-display text-lg'>{formatCrore(electorData.totalElectors)}</strong> electors
                          </p>
                          <p className='text-sm'>
                            <strong className='font-display text-lg'>
                              {electorData.pollingStations.toLocaleString('en-IN')}
                            </strong>{' '}
                            polling stations
                          </p>
                        </div>
                      </div>
                    )}
                    <p className='text-[0.7rem] font-label text-ink/60 mt-4 leading-relaxed'>
                      Tap the map or pick a district to zoom in and see polling booths. Demo booth
                      positions are approximate.
                    </p>
                  </div>
                </article>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
