import Link from 'next/link';
import { Logo } from '@/components/branding/logo';

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-[90rem] items-center justify-between gap-6 px-5 py-4 sm:px-10">
      <Link href="/" aria-label="Studium home">
        <Logo size="sm" />
      </Link>
      <nav aria-label="Primary navigation" className="flex items-center gap-6">
        <Link href="#cards" className="text-link hidden sm:inline-flex">
          Flashcards
        </Link>
        <Link href="#your-files" className="text-link hidden sm:inline-flex">
          Your files
        </Link>
        <Link href="/login" className="text-link">
          Sign in
        </Link>
      </nav>
    </header>
  );
}
