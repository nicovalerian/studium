# Studium

Upload your lecture notes, ask a question, and see the passage each answer came from. It also writes flashcards from your files and brings them back when you're due to review them.

**Try it: [studium-notes.vercel.app](https://studium-notes.vercel.app)** ([open the sample class](https://studium-notes.vercel.app/dashboard), no account needed)

![A Cognitive Psychology class in Studium: three lecture files on the left, two answers in the middle, and the passage behind each answer highlighted beside it](docs/screenshot.webp)

## What it does

- **Answers from your files only.** Every answer shows its source, highlighted in that file's colour. If the files don't say, it tells you so.
- **English and Indonesian.** You can ask in Indonesian about English slides.
- **Flashcards with a schedule.** A card you know comes back after 1, 3, 7, 16, 35 and then 90 days. A card you miss starts over.
- **PDF and DOCX, up to 10 MB each.**

## How an answer is made

1. The file's text is split into passages of 1,000 characters that overlap by 200.
2. Each passage becomes a 384-number vector (`all-MiniLM-L6-v2`), stored in Postgres with pgvector.
3. A question is matched against the passages of that class, and the ten closest go to the model.
4. The model answers from those ten and names the ones it used. Only those are shown as sources.

Row level security keeps each account to its own files, cards and messages. Every call to a model is counted in the database, with a limit per account and one for the whole app.

## Accuracy

[`evals/answers.ts`](./evals/answers.ts) asks the app questions with known answers: [SQuAD 2.0](https://rajpurkar.github.io/SQuAD-explorer/) questions, written by people about Wikipedia articles. Each of five classes gets five whole articles as files. Splitting, search, prompt and models are the app's own; only the database is replaced, by the same search in memory. Results from 22 Dec 2026 with `qwen/qwen3.7-flash`, the average of two runs:

| Test                                                         | Before | Now |
| ------------------------------------------------------------ | ------ | --- |
| Answers to English questions (100)                           | 85%    | 93% |
| Answers to Indonesian questions about the English files (50) | 55%    | 88% |
| Says so when the files don't have the answer (50)            | 97%    | 97% |

In 1,000 questions, the right passage was among the ten the model gets 93.8% of the time, and among the first five, which is what it got before, 87.6%. In 92% of the 100 English questions the answer was right and a source shown under it held the answer.

"Before" sent five passages, and searched an Indonesian question in English only when the first match was weak. The changes were made on one draw of questions and measured on another, though both come from the same 35 articles. An answer counts as right when it has the accepted words, so some right answers in other words count as wrong. The files are encyclopedia text, so real lecture slides may score differently.

```bash
OPENROUTER_API_KEY=... npx vite-node evals/answers.ts 5 3001
```

## Run it yourself

You need Node 20, a [Supabase](https://supabase.com) project and an [OpenRouter](https://openrouter.ai/settings/keys) key.

```bash
git clone https://github.com/nicovalerian/studium.git
cd studium
npm install
cp .env.local.example .env.local    # fill in the Supabase and OpenRouter values
```

Then set up Supabase:

1. Run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL editor.
2. Create a private storage bucket named `documents` and run [`supabase/storage-policies.sql`](./supabase/storage-policies.sql).
3. Under Auth, set the site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/confirm` as redirect URLs.

If your database is older than the schema, run the newer files in [`supabase/migrations`](./supabase/migrations) instead of step 1.

```bash
npm run dev         # http://localhost:3000
npm run ai:check    # checks the key and models without printing the key
npm run lint
npm run test:run    # unit tests
npm run e2e         # Playwright; needs a test user in Supabase
```

Set `MOCK_EXTERNAL_APIS=1` in `.env.local` to work on the interface without calling a model. Google sign-in is optional.

## Where things are

| Folder               | What is in it                                   |
| -------------------- | ----------------------------------------------- |
| `src/app`            | Pages and API routes                            |
| `src/lib/embeddings` | Splitting files and searching them              |
| `src/lib/ai`         | Prompts, models, cited sources and usage limits |
| `src/lib/flashcards` | Writing cards and the review schedule           |
| `supabase`           | Schema, policies and migrations                 |
| `evals`              | The accuracy test above                         |

Built with Next.js, TypeScript, Tailwind CSS and Supabase. [CONTRIBUTING.md](./CONTRIBUTING.md) covers development and [DEPLOYMENT.md](./DEPLOYMENT.md) covers hosting. MIT licensed.
