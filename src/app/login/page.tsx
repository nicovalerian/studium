import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AuthPanel } from '@/components/auth/auth-panel';
import { Logo } from '@/components/branding/logo';
import { getSafeNextPath } from '@/lib/auth/access';

interface LoginPageProps {
  searchParams?: {
    next?: string;
    mode?: string;
    error?: string;
  };
}

const benefits = [
  'Your classes and their files',
  'Every conversation, with the files each answer used',
  'Your flashcards and what you missed last round',
];

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const nextPath = getSafeNextPath(searchParams?.next);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect(nextPath);

  const initialMode = searchParams?.mode === 'signup' ? 'signup' : 'signin';
  const initialError =
    searchParams?.error === 'auth_failed'
      ? 'That sign-in or verification link expired. Try again from the auth screen.'
      : null;

  return (
    <main
      id="main-content"
      className="grid min-h-svh bg-warm-50 lg:grid-cols-[0.9fr_1.1fr]"
      tabIndex={-1}
    >
      <section className="hidden border-r-2 border-warm-900 bg-background px-10 py-9 lg:flex lg:flex-col">
        <Link
          href="/"
          className="w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo size="md" showTagline tagline="Study from source" />
        </Link>

        <div className="my-auto max-w-lg py-16">
          <h1 className="font-display text-5xl font-semibold leading-[1.04] text-warm-900 xl:text-6xl">
            Pick up where your notes left off.
          </h1>
          <p className="mt-6 font-serif text-xl leading-8 text-warm-700">
            Signing in brings back:
          </p>
          <ul className="mt-4 border-t-2 border-warm-900">
            {benefits.map((text) => (
              <li key={text} className="border-b border-warm-300 py-3 font-serif text-lg text-warm-800">
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative flex items-center justify-center px-5 py-20 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="absolute left-5 top-5 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-warm-600 transition-colors hover:bg-warm-100 hover:text-warm-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:left-8 sm:top-8"
        >
          <ArrowLeft className="h-4 w-4" /> Home
        </Link>

        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo size="md" showTagline tagline="Study from source" />
          </div>
          <h2 className="font-display text-4xl font-semibold tracking-[-0.035em] text-warm-900">
            {initialMode === 'signup' ? 'Create your workspace' : 'Continue studying'}
          </h2>
          <p className="mt-3 text-base leading-7 text-warm-500">
            Use Google for the quickest route, or continue with your email.
          </p>
          <div className="mt-8 rounded-2xl border border-warm-200 bg-white p-5 shadow-panel sm:p-7">
            <AuthPanel nextPath={nextPath} initialMode={initialMode} initialError={initialError} />
          </div>
        </div>
      </section>
    </main>
  );
}
