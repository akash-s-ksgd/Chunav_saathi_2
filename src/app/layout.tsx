import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Kannada, Tiro_Devanagari_Hindi } from 'next/font/google';
import './globals.css';
import { themeScript } from '@/lib/theme-script';
import { AuthProvider } from '@/lib/auth-context';
import { ToastProvider } from '@/components/ui/ToastContext';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const tiroDevanagari = Tiro_Devanagari_Hindi({
  subsets: ['devanagari'],
  weight: ['400'],
  display: 'swap',
  variable: '--font-display',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-devanagari',
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ['kannada'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-kannada',
});

export const metadata: Metadata = {
  title: 'ChunavSaathi — Independent Student Voter Information Platform',
  description:
    'An independent student voter-information web app for India. Not affiliated with the Election Commission of India.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  interactiveWidget: 'resizes-content', // Q3: Prevents keyboard covering inputs
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${tiroDevanagari.variable} ${notoDevanagari.variable} ${notoKannada.variable}`}
    >
      <head>
        {/* Q12: Apply theme before hydration to eliminate flash */}
        <script
          dangerouslySetInnerHTML={{ __html: themeScript }}
          id="cs-theme-init"
        />
      </head>
      <body>
        <ToastProvider>
          <AuthProvider>
            <Suspense fallback={null}>{children}</Suspense>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
