import type { Metadata } from 'next';
import { Hanken_Grotesk, IBM_Plex_Mono, Newsreader } from 'next/font/google';
import { MotionProvider } from '@/components/motion-provider';
import './globals.css';

const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-display',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-body',
  fallback: ['Georgia', 'serif'],
  adjustFontFallback: false,
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Studium - Your Study Companion',
    template: '%s | Studium',
  },
  description:
    'Upload your study materials, chat about your notes, and create flashcards. A thoughtful space for learning.',
  keywords: ['study', 'AI', 'flashcards', 'education', 'learning', 'notes', 'PDF'],
  authors: [{ name: 'Studium' }],
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    title: 'Studium - Your Study Companion',
    description: 'Upload your study materials, chat about your notes, and create flashcards.',
    url: 'https://studium.tech',
    siteName: 'Studium',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Studium - Your Study Companion',
    description: 'A thoughtful space for learning.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${hanken.variable} ${newsreader.variable} ${plexMono.variable} font-sans antialiased`}>
        <a
          href="#main-content"
          className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-lg bg-warm-900 px-4 py-3 font-semibold text-white shadow-overlay transition-transform focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          Skip to main content
        </a>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
