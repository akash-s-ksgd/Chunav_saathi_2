import { Github, Mail, ShieldAlert } from 'lucide-react';

const EXPLORE_LINKS = [
  { label: 'Election calendar', href: '#election-watch' },
  { label: 'Ask Saathi AI', href: '/assistant' },
  { label: 'Headlines', href: '#news' },
  { label: 'State explorer', href: '#states' },
  { label: 'Analytics', href: '#states' },
];

const OFFICIAL_LINKS = [
  { label: 'Electoral roll search', href: 'https://electoralsearch.eci.gov.in/' },
  { label: 'Form 6 — register', href: 'https://voters.eci.gov.in/form6' },
  { label: 'Candidate affidavits', href: 'https://affidavit.eci.gov.in/' },
  { label: 'Voter Helpline app', href: 'https://play.google.com/store/apps/details?id=com.eci.citizen' },
];

export function Footer() {
  return (
    <footer className='mt-auto bg-ink text-cream'>
      <div className='zigzag-band' aria-hidden='true' />
      <div className='mx-auto max-w-6xl px-4 py-12 sm:py-14'>
        <div className='grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]'>
          {/* brand */}
          <div>
            <p
              className='font-display-hi text-3xl text-saffron'
              style={{ textShadow: '3px 3px 0 var(--color-rust)' }}
            >
              चुनाव साथी
            </p>
            <p className='kicker text-cream/60 mt-1'>ChunavSaathi</p>
            <p className='font-label text-sm text-cream/75 mt-4 leading-relaxed max-w-xs'>
              An independent voter-information platform for India. Free, ad-free,
              and open-source.
            </p>
            <div className='flex gap-3 mt-5'>
              <a
                href='https://github.com/akash-s-ksgd/Chunav_saathi_2'
                target='_blank'
                rel='noreferrer'
                aria-label='GitHub repository'
                className='btn-poster bg-cream text-ink w-10 h-10 flex items-center justify-center rounded-full'
              >
                <Github size={17} strokeWidth={2.5} />
              </a>
              <a
                href='mailto:hello@chunavsaathi.example'
                aria-label='Email us'
                className='btn-poster bg-cream text-ink w-10 h-10 flex items-center justify-center rounded-full'
              >
                <Mail size={17} strokeWidth={2.5} />
              </a>
            </div>
          </div>

          {/* explore */}
          <nav aria-label='Explore'>
            <p className='kicker text-saffron mb-4'>Explore</p>
            <ul className='space-y-2.5 list-none p-0 m-0'>
              {EXPLORE_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className='font-label text-sm text-cream/80 hover:text-saffron hover:underline decoration-2 underline-offset-4 transition-colors'>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* official */}
          <nav aria-label='Official services'>
            <p className='kicker text-saffron mb-4'>Official (ECI)</p>
            <ul className='space-y-2.5 list-none p-0 m-0'>
              {OFFICIAL_LINKS.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    target='_blank'
                    rel='noreferrer'
                    className='font-label text-sm text-cream/80 hover:text-saffron hover:underline decoration-2 underline-offset-4 transition-colors'
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* disclaimer card */}
          <div className='border-2 border-cream/30 p-4 bg-cream/5'>
            <p className='kicker text-saffron flex items-center gap-2 mb-2'>
              <ShieldAlert size={14} strokeWidth={2.5} /> Fair notice
            </p>
            <p className='font-label text-xs text-cream/70 leading-relaxed'>
              ChunavSaathi is <strong className='text-cream'>not affiliated with the Election
              Commission of India</strong> or any government body. Election data is bundled
              reference material; official schedules and rolls are published only by the ECI.
              Demo election entries are clearly marked.
            </p>
          </div>
        </div>

        <div className='border-t-2 border-cream/20 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3'>
          <p className='kicker text-cream/50'>© {new Date().getFullYear()} ChunavSaathi · Voter-info platform, India</p>
          <p className='kicker text-cream/50' lang='hi'>
            जन जन का साथी
          </p>
        </div>
      </div>
    </footer>
  );
}
