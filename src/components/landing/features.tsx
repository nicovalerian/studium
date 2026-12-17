import Image from 'next/image';
import Link from 'next/link';

/** What the app does to a file, step by step. Every figure is read from the code. */
const pipeline = [
  { step: 'Upload', does: 'Reads the text out of a PDF or DOCX.', figure: 'up to 10 MB' },
  { step: 'Split', does: 'Cuts the text into overlapping passages.', figure: '2,000 chars, 200 overlap' },
  { step: 'Embed', does: 'Turns each passage into a vector with all-MiniLM-L6-v2.', figure: '384 dimensions' },
  {
    step: 'Search',
    does: 'Finds the passages closest to your question, loosening the match until one fits.',
    figure: '0.70 to 0.20',
  },
  { step: 'Answer', does: 'Writes from those passages and names each file it used.', figure: 'top 5 passages' },
] as const;

const reviewKeys = [
  { key: 'Space', does: 'turns the card' },
  { key: '1', does: 'marks it missed' },
  { key: '2', does: 'marks it got' },
] as const;

export function Features() {
  return (
    <>
      <section id="how-it-works" className="scroll-mt-8 bg-background pb-20 sm:pb-24">
        <div className="mx-auto max-w-[78rem] px-5 sm:px-8">
          <div className="border-t-2 border-warm-900 bg-sheet px-5 pb-6 pt-6 sm:px-8 sm:pb-8">
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-[-0.02em] text-warm-900 sm:text-4xl">
              How a file is read
            </h2>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[36rem] border-collapse text-left">
                <thead>
                  <tr className="border-b-2 border-warm-800">
                    <th scope="col" className="w-28 py-2 pr-4 font-serif text-sm font-medium text-warm-500">
                      Step
                    </th>
                    <th scope="col" className="py-2 pr-4 font-serif text-sm font-medium text-warm-500">
                      What Studium does
                    </th>
                    <th scope="col" className="py-2 text-right font-serif text-sm font-medium text-warm-500">
                      Figure
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pipeline.map((row) => (
                    <tr key={row.step} className="border-t border-warm-200 first:border-t-0">
                      <th scope="row" className="py-3.5 pr-4 align-baseline font-display text-base font-semibold text-warm-900">
                        {row.step}
                      </th>
                      <td className="py-3.5 pr-4 align-baseline font-serif text-[17px] leading-[1.5] text-warm-700">
                        {row.does}
                      </td>
                      <td className="whitespace-nowrap py-3.5 text-right align-baseline font-mono text-sm tabular-nums text-warm-900">
                        {row.figure}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section id="simple-by-design" className="scroll-mt-8 border-t border-warm-300 bg-warm-50 py-20 sm:py-24">
        <div className="mx-auto grid max-w-[78rem] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          <figure className="min-w-0">
            <Image
              src="/landing/review.webp"
              alt="Flashcard review: the answer side of a card about the working memory model, with Missed it and Got it buttons under it"
              width={2880}
              height={1800}
              sizes="(min-width: 1248px) 700px, (min-width: 1024px) 56vw, 100vw"
              className="h-auto w-full outline outline-1 -outline-offset-1 outline-warm-600"
            />
          </figure>

          <div className="min-w-0">
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-[-0.02em] text-warm-900 sm:text-4xl">
              Then review the same files as cards
            </h2>
            <p className="mt-4 max-w-[40ch] font-serif text-lg leading-[1.55] text-warm-700">
              Cards are written from the documents marked Ready. At the end of a round you can go
              through only the ones you missed.
            </p>
            <dl className="mt-6 border-t-2 border-warm-800">
              {reviewKeys.map((item) => (
                <div key={item.key} className="flex items-baseline gap-4 border-b border-warm-200 py-2.5">
                  <dt className="w-16 shrink-0">
                    <kbd>{item.key}</kbd>
                  </dt>
                  <dd className="font-serif text-[17px] text-warm-700">{item.does}</dd>
                </div>
              ))}
            </dl>
            <Link
              href="/dashboard"
              className="mt-8 inline-flex min-h-12 items-center rounded-md bg-primary px-6 text-base font-medium text-primary-foreground transition-colors duration-150 hover:bg-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Start with your notes
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
