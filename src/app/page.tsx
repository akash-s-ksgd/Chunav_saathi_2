import { Nav } from '@/components/revamp/Nav';
import { Hero } from '@/components/revamp/Hero';
import { Ticker } from '@/components/revamp/Ticker';
import { StatsBand } from '@/components/revamp/StatsBand';
import { ElectionWatch } from '@/components/revamp/ElectionWatch';
import { BentoExplore } from '@/components/revamp/BentoExplore';
import { StateExplorer } from '@/components/revamp/StateExplorer';
import { RollLookup } from '@/components/revamp/RollLookup';
import { NewsSection } from '@/components/revamp/NewsSection';
import { ActionHub } from '@/components/revamp/ActionHub';
import { Footer } from '@/components/revamp/Footer';
import { HashScroll } from '@/components/revamp/HashScroll';

export default function Home() {
  return (
    <div className='min-h-screen flex flex-col bg-cream'>
      <HashScroll />
      <Nav />
      <main className='flex-1'>
        <Hero />
        <Ticker />
        <StatsBand />
        <ElectionWatch />
        <BentoExplore />
        <StateExplorer />
        <RollLookup />
        <NewsSection />
        <ActionHub />
      </main>
      <Footer />
    </div>
  );
}
