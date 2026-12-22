import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-warm-900 text-white">
      <div className="mx-auto max-w-[90rem] px-5 pb-10 pt-16 sm:px-10 sm:pt-24">
        <p className="max-w-[14ch] font-display text-[clamp(2.75rem,7vw,6.5rem)] font-bold leading-[0.88] tracking-[-0.045em]">
          Bring the lecture you’re stuck on.
        </p>
        <Link href="/dashboard" className="cta cta-yellow mt-10">
          Start studying
        </Link>
        <div className="mt-20 flex flex-wrap items-center justify-between gap-4 text-[15px]">
          <p>Studium</p>
          <Link href="/login" className="text-link">
            Sign in
          </Link>
        </div>
        <p className="mt-6 max-w-[80ch] text-[13px] leading-[1.5] text-white/70">
          Credits: typefaces are Familjen Grotesk by Familjen STHLM, Atkinson Hyperlegible by the Braille Institute and
          STIX Two by the STI Pub Companies. Icons by Lucide.
        </p>
      </div>
    </footer>
  );
}
