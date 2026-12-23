import { TryCards } from '@/components/landing/try-cards';

/** How the text is cut. Drawn to scale: 1,000 characters a passage, 200 shared with the next. */
const PASSAGES = [0, 800, 1600, 2400];
const TOTAL = 3400;

const facts = [
  {
    title: 'What it can read',
    body: 'PDF and DOCX, up to 10 MB each. A scan is a picture with no text in it, so Studium turns it down and says why. Past about 22,500 words it reads the start and tells you it stopped.',
  },
  {
    title: 'How it finds the line',
    body: 'Your question is compared with every passage in the class. The closest ten go to the assistant. Beside the answer you see the best match from each file.',
  },
  {
    title: 'When you delete a file',
    body: 'Its passages go with it. Later answers can’t use them.',
  },
];

export function Features() {
  return (
    <>
      <section id="cards" className="scroll-mt-4 bg-marker-pink text-warm-900">
        <div className="mx-auto grid max-w-[90rem] items-center gap-10 px-5 py-16 sm:px-10 sm:py-24 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
          <TryCards />
          <div className="min-w-0 max-lg:order-first">
            <h2 className="font-display text-[clamp(2.75rem,5.4vw,5rem)] font-bold leading-[0.9] tracking-[-0.04em]">
              Now close the page.
            </h2>
            <p className="mt-6 max-w-[34ch] text-lg leading-[1.5] sm:text-xl">
              Studium writes flashcards from the same files. Say it out loud, turn the card, and be
              honest about whether you had it. The ones you miss stay in the pile. The rest come
              back after a day, then three, then a week.
            </p>
          </div>
        </div>
      </section>

      <section id="your-files" className="scroll-mt-4 bg-white text-warm-900">
        <div className="mx-auto max-w-[90rem] px-5 py-16 sm:px-10 sm:py-24">
          <h2 className="max-w-[16ch] font-display text-[clamp(2.75rem,5.4vw,5rem)] font-bold leading-[0.9] tracking-[-0.04em]">
            What happens to your file
          </h2>
          <p className="mt-6 max-w-[52ch] text-lg leading-[1.5]">
            It gets cut into passages of 1,000 characters. Each one repeats the last 200 of the one
            before, so a sentence on the cut still shows up whole.
          </p>

          <div className="mt-12" aria-hidden="true">
            {PASSAGES.map((start, index) => (
              <div
                key={start}
                className="relative flex h-11 items-center bg-marker-blue sm:h-14"
                style={{
                  marginLeft: `${(start / TOTAL) * 100}%`,
                  width: `${(1000 / TOTAL) * 100}%`,
                }}
              >
                {index > 0 ? (
                  <span
                    className="absolute inset-y-0 left-0 bg-marker-yellow"
                    style={{ width: '20%' }}
                  />
                ) : null}
                <span className="pl-[24%] text-sm font-bold sm:text-base">{index + 1}</span>
              </div>
            ))}
            <p className="mt-4 text-[15px] text-warm-600">
              <span
                className="mark-static"
                style={{ ['--marker' as string]: 'hsl(var(--marker-yellow))' }}
              >
                Yellow
              </span>{' '}
              is the part two passages share. Drawn to scale.
            </p>
          </div>

          <dl className="mt-16 max-w-[64rem] border-t-2 border-warm-900">
            {facts.map((fact) => (
              <div
                key={fact.title}
                className="grid gap-x-10 gap-y-2 border-b-2 border-warm-900 py-6 md:grid-cols-[18rem_1fr]"
              >
                <dt className="font-display text-2xl font-bold leading-tight tracking-[-0.02em]">
                  {fact.title}
                </dt>
                <dd className="max-w-[56ch] text-[17px] leading-[1.55] text-warm-700">
                  {fact.body}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
