import Image from 'next/image';
import Link from 'next/link';
import { SiteHeader } from '@/components/landing/site-header';

export function Hero() {
  return (
    <section className="bg-background text-warm-900">
      <SiteHeader />

      <div className="mx-auto grid max-w-[78rem] items-center gap-10 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:pb-20 lg:pt-16">
        <div className="min-w-0">
          <h1 className="min-w-0 break-words font-display text-[clamp(2.6rem,5vw,4.25rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-warm-900">
            Ask your notes. Get the paragraph back.
          </h1>

          <p className="mt-6 max-w-[34ch] font-serif text-xl leading-[1.5] text-warm-700">
            Upload your course files; every answer names the file it came from.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-12 items-center rounded-md bg-primary px-6 text-base font-medium text-primary-foreground transition-colors duration-150 hover:bg-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Start with your notes
            </Link>
            <Link
              href="#how-it-works"
              className="inline-flex min-h-12 items-center rounded-md border border-warm-900 px-6 text-base font-medium text-warm-900 transition-colors duration-150 hover:bg-warm-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              How a file is read
            </Link>
          </div>
        </div>

        {/* The real workspace, captured from the app with a sample class. */}
        <figure className="min-w-0">
          <div className="border-t-2 border-warm-900 bg-sheet p-2 sm:p-3">
            <Image
              src="/landing/workspace.webp"
              alt="The Studium workspace: a Cognitive Psychology class with four flashcards on the left and an answer about the central executive on the right, with the two lecture files it drew on named beneath it"
              width={2880}
              height={1800}
              priority
              sizes="(min-width: 1248px) 700px, (min-width: 1024px) 56vw, 100vw"
              className="h-auto w-full outline outline-1 -outline-offset-1 outline-warm-600"
            />
          </div>
          <figcaption className="mt-2 font-serif text-sm text-warm-500">
            A sample class, Cognitive Psychology, with three lecture files.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
