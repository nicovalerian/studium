import type { Metadata } from 'next';
import { Atkinson_Hyperlegible, Familjen_Grotesk, STIX_Two_Text } from 'next/font/google';
import { MotionProvider } from '@/components/motion-provider';
import './globals.css';

const familjen = Familjen_Grotesk({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-display',
  display: 'swap',
});

const atkinson = Atkinson_Hyperlegible({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-sans',
  display: 'swap',
});

const stix = STIX_Two_Text({
  subsets: ['latin'],
  variable: '--font-source',
  fallback: ['Georgia', 'serif'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Studium: answers from your own notes',
    template: '%s | Studium',
  },
  description:
    'Ask about your course files and see the lines each answer came from. Then review the same files as flashcards.',
  keywords: ['study', 'AI', 'flashcards', 'education', 'learning', 'notes', 'PDF'],
  authors: [{ name: 'Studium' }],
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    title: 'Studium: answers from your own notes',
    description: 'Ask about your course files and see the lines each answer came from.',
    url: 'https://studium.tech',
    siteName: 'Studium',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Studium: answers from your own notes',
    description: 'Ask about your course files and see the lines each answer came from.',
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
      <body className={`${familjen.variable} ${atkinson.variable} ${stix.variable} font-sans antialiased`}>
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
