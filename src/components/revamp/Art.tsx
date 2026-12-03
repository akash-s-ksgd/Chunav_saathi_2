/* ──────────────────────────────────────────────────────────────
 * Original paper-cut SVG art for the ChunavSaathi revamp.
 * Retro Indian street-poster style: flat fills, ink outlines.
 * ────────────────────────────────────────────────────────────── */

export function Starburst({
  className,
  fill = 'var(--color-saffron)',
  stroke = 'var(--color-ink)',
}: {
  className?: string;
  fill?: string;
  stroke?: string;
}) {
  // 16-point jagged seal
  const points: string[] = [];
  const cx = 50;
  const cy = 50;
  for (let i = 0; i < 32; i++) {
    const r = i % 2 === 0 ? 48 : 34;
    const angle = (i / 32) * Math.PI * 2 - Math.PI / 2;
    points.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden='true'>
      <polygon
        points={points.join(' ')}
        fill={fill}
        stroke={stroke}
        strokeWidth={2.5}
        strokeLinejoin='round'
      />
    </svg>
  );
}

/* Circular medallion portrait — woman voter, paper-cut style */
export function VoterMedallionWoman({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 120 120' className={className} aria-hidden='true'>
      <circle cx='60' cy='60' r='58' fill='var(--color-sage)' stroke='var(--color-ink)' strokeWidth='2.5' />
      {/* hair */}
      <path
        d='M30 66 C26 34 46 20 62 22 C82 24 94 40 90 66 C88 58 84 52 78 50 C80 44 76 38 70 37 C64 33 52 32 46 38 C40 42 36 52 36 60 Z'
        fill='var(--color-ink)'
      />
      {/* face */}
      <ellipse cx='62' cy='58' rx='22' ry='26' fill='#E8B98A' stroke='var(--color-ink)' strokeWidth='2' />
      {/* bindi */}
      <circle cx='62' cy='50' r='2.2' fill='var(--color-rust)' />
      {/* eyebrows */}
      <path d='M52 53 Q56 51 60 53' fill='none' stroke='var(--color-ink)' strokeWidth='2' strokeLinecap='round' />
      <path d='M64 53 Q68 51 72 53' fill='none' stroke='var(--color-ink)' strokeWidth='2' strokeLinecap='round' />
      {/* eyes */}
      <circle cx='56' cy='58' r='2.4' fill='var(--color-ink)' />
      <circle cx='68' cy='58' r='2.4' fill='var(--color-ink)' />
      {/* nose */}
      <path d='M62 60 L60 68 L64 68' fill='none' stroke='var(--color-ink)' strokeWidth='1.6' strokeLinecap='round' />
      {/* smile */}
      <path d='M55 74 Q62 80 69 74' fill='none' stroke='var(--color-ink)' strokeWidth='2' strokeLinecap='round' />
      {/* earrings */}
      <circle cx='41' cy='62' r='2.5' fill='var(--color-saffron)' stroke='var(--color-ink)' strokeWidth='1.2' />
      <circle cx='83' cy='62' r='2.5' fill='var(--color-saffron)' stroke='var(--color-ink)' strokeWidth='1.2' />
      {/* dupatta / shoulders */}
      <path
        d='M22 120 C24 94 40 84 62 84 C84 84 100 94 102 120 Z'
        fill='var(--color-chakra)'
        stroke='var(--color-ink)'
        strokeWidth='2.5'
      />
      <path d='M62 84 L62 120' stroke='var(--color-ink)' strokeWidth='1.6' />
      {/* voting ink on finger */}
      <path
        d='M84 96 L90 84 L96 88 L91 99 Z'
        fill='var(--color-ink)'
      />
    </svg>
  );
}

/* Circular medallion portrait — man voter with ballot slip */
export function VoterMedallionMan({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 120 120' className={className} aria-hidden='true'>
      <circle cx='60' cy='60' r='58' fill='var(--color-sage)' stroke='var(--color-ink)' strokeWidth='2.5' />
      {/* hair + topi */}
      <path
        d='M38 48 C38 32 50 24 62 24 C74 24 86 32 86 48 Z'
        fill='var(--color-saffron)'
        stroke='var(--color-ink)'
        strokeWidth='2'
      />
      {/* face */}
      <ellipse cx='62' cy='56' rx='21' ry='25' fill='#C68B59' stroke='var(--color-ink)' strokeWidth='2' />
      {/* eyebrows */}
      <path d='M52 50 Q56 48 60 50' fill='none' stroke='var(--color-ink)' strokeWidth='2.2' strokeLinecap='round' />
      <path d='M64 50 Q68 48 72 50' fill='none' stroke='var(--color-ink)' strokeWidth='2.2' strokeLinecap='round' />
      {/* eyes */}
      <circle cx='56' cy='55' r='2.4' fill='var(--color-ink)' />
      <circle cx='68' cy='55' r='2.4' fill='var(--color-ink)' />
      {/* moustache + smile */}
      <path d='M54 68 Q62 72 70 68' fill='none' stroke='var(--color-ink)' strokeWidth='2.4' strokeLinecap='round' />
      <path d='M58 73 Q62 76 66 73' fill='none' stroke='var(--color-ink)' strokeWidth='1.8' strokeLinecap='round' />
      {/* ears */}
      <circle cx='41' cy='57' r='3.5' fill='#C68B59' stroke='var(--color-ink)' strokeWidth='1.6' />
      <circle cx='83' cy='57' r='3.5' fill='#C68B59' stroke='var(--color-ink)' strokeWidth='1.6' />
      {/* kurta shoulders */}
      <path
        d='M22 120 C24 92 42 84 62 84 C82 84 100 92 102 120 Z'
        fill='var(--color-cream)'
        stroke='var(--color-ink)'
        strokeWidth='2.5'
      />
      {/* ballot slip in hand */}
      <g transform='rotate(12 92 92)'>
        <rect x='86' y='80' width='16' height='20' rx='1' fill='var(--color-saffron)' stroke='var(--color-ink)' strokeWidth='1.8' />
        <path d='M89 85 H99 M89 89 H99 M89 93 H95' stroke='var(--color-ink)' strokeWidth='1.2' />
      </g>
    </svg>
  );
}

/* Ballot box paper-cut */
export function BallotBoxArt({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 100 90' className={className} aria-hidden='true'>
      {/* slot lid */}
      <rect x='12' y='18' width='76' height='16' rx='3' fill='var(--color-rust)' stroke='var(--color-ink)' strokeWidth='2.5' />
      <rect x='40' y='22' width='20' height='5' rx='2' fill='var(--color-ink)' />
      {/* body */}
      <rect x='16' y='34' width='68' height='46' rx='4' fill='var(--color-saffron)' stroke='var(--color-ink)' strokeWidth='2.5' />
      {/* Ashoka-chakra inspired dial */}
      <circle cx='50' cy='57' r='12' fill='var(--color-cream)' stroke='var(--color-ink)' strokeWidth='2' />
      <circle cx='50' cy='57' r='3' fill='var(--color-ink)' />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <path
            key={i}
            d={`M50 57 L${(50 + 10 * Math.cos(a)).toFixed(1)} ${(57 + 10 * Math.sin(a)).toFixed(1)}`}
            stroke='var(--color-ink)'
            strokeWidth='1.4'
          />
        );
      })}
      {/* falling slip */}
      <g transform='rotate(-18 30 12)'>
        <rect x='24' y='2' width='14' height='10' rx='1' fill='var(--color-saffron)' stroke='var(--color-ink)' strokeWidth='1.6' />
      </g>
    </svg>
  );
}

/* Inked finger — the universal "I voted" mark */
export function InkFingerArt({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 70 100' className={className} aria-hidden='true'>
      {/* palm */}
      <path
        d='M18 96 C10 78 12 58 16 44 C18 34 22 28 26 26 L30 40 C30 30 34 22 40 22 C45 22 46 30 45 40 L48 34 C54 36 56 46 54 60 L52 78 C50 90 44 96 36 96 Z'
        fill='#C68B59'
        stroke='var(--color-ink)'
        strokeWidth='2.5'
        strokeLinejoin='round'
      />
      {/* ink mark on nail */}
      <path
        d='M40 24 C46 22 52 26 53 33 C54 40 50 46 44 45 C39 44 36 39 37 32 Z'
        fill='var(--color-ink)'
      />
      {/* wrist band */}
      <rect x='14' y='92' width='42' height='8' rx='3' fill='var(--color-chakra)' stroke='var(--color-ink)' strokeWidth='2' />
    </svg>
  );
}
