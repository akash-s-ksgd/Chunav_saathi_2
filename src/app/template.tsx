import type { ReactNode } from 'react';
import { SiteChrome } from '@/components/layout/SiteChrome';

export default function AppTemplate({ children }: { children: ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}
