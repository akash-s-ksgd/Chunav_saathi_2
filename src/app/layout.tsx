import type { Metadata, Viewport } from "next";
import { Shrikhand, Poppins, Rozha_One, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { IntroSplash } from "@/components/revamp/IntroSplash";

const shrikhand = Shrikhand({
  variable: "--font-shrikhand",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const rozhaOne = Rozha_One({
  variable: "--font-rozha",
  weight: "400",
  subsets: ["devanagari", "latin"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  weight: ["400", "500", "600", "700"],
  subsets: ["devanagari"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "ChunavSaathi — चुनाव साथी | Your Election Companion",
  description:
    "An independent voter-information platform for India. States, election calendar, headlines, and voter services — all in one place. Not affiliated with the Election Commission of India.",
  keywords: [
    "ChunavSaathi",
    "India elections",
    "voter information",
    "election calendar",
    "electoral roll",
    "voter guide",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${shrikhand.variable} ${rozhaOne.variable} ${poppins.variable} ${notoDevanagari.variable}`}
    >
      <body className='antialiased bg-cream text-ink font-label'>
        <IntroSplash />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
