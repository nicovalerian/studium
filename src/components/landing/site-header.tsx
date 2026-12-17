import Link from 'next/link';
import { Logo } from '@/components/branding/logo';

const navLinks = [
  { href: '#how-it-works', label: 'How a file is read' },
  { href: '#simple-by-design', label: 'Review' },
];

export function SiteHeader() {
  return (
    <header className="border-b-2 border-warm-900">
      <div className="mx-auto flex max-w-[78rem] items-center justify-between gap-6 px-5 py-4 sm:px-8">
        <Link
          href="/"
          aria-label="Studium home"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        >
          <Logo size="sm" />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[15px] font-medium text-warm-700 underline decoration-transparent underline-offset-[0.2em] transition-colors duration-150 hover:text-warm-900 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-warm-800 underline decoration-transparent underline-offset-[0.2em] transition-colors duration-150 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center rounded-md border border-warm-900 px-4 text-[15px] font-medium text-warm-900 transition-colors duration-150 hover:bg-warm-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Open Studium
          </Link>
        </div>
      </div>
    </header>
  );
}
