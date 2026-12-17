import Link from 'next/link';
import { Logo } from '@/components/branding/logo';

const links = [
  { href: '#how-it-works', label: 'How a file is read' },
  { href: '#simple-by-design', label: 'Review' },
  { href: '/dashboard', label: 'Start studying' },
  { href: '/login', label: 'Sign in' },
];

const linkClass =
  'text-[15px] text-warm-700 underline decoration-warm-300 underline-offset-[0.2em] transition-colors duration-150 hover:text-warm-900 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function Footer() {
  return (
    <footer className="border-t-2 border-warm-900 bg-background">
      <div className="mx-auto flex max-w-[78rem] flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <Logo size="sm" />
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="font-serif text-sm text-warm-500">&copy; {new Date().getFullYear()} Studium</p>
      </div>
    </footer>
  );
}
