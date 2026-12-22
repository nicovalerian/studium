# Studium deployment guide

This guide covers the current production shape of Studium: Next.js on Vercel, Supabase for auth/database/storage, and OpenRouter for chat and embeddings.

## Pre-deploy checklist

Before wiring up infrastructure, make sure all of these are true locally:

- `npm run build` succeeds.
- Your Supabase schema and storage policies are up to date.
- You know the final public app URL you want to use for `NEXT_PUBLIC_SITE_URL`.
- You have OpenRouter credentials ready.

## 1. Supabase

### Database and storage

1. Run [`supabase/schema.sql`](./supabase/schema.sql).
2. Run [`supabase/storage-policies.sql`](./supabase/storage-policies.sql). It also creates the private `documents` bucket.

On a database that already exists, run the files in [`supabase/migrations`](./supabase/migrations) instead.

The schema creates:

- one class per user
- uploaded documents and document chunks
- chat messages
- flashcards
- the pgvector similarity search function used by chat

### Auth configuration

Set the following in Supabase Auth:

- Site URL: your public app origin, for example `https://studium.example.com`
- Redirect URL: `https://your-domain/auth/callback`
- Redirect URL: `https://your-domain/auth/confirm`

If you keep Google OAuth enabled in the UI, also configure the Google provider in Supabase. The provider redirect URI is the Supabase callback URL shown in the Supabase dashboard. The app itself then returns users through `/auth/callback`.

If you want a custom confirmation email, start from [`supabase/templates/confirmation.html`](./supabase/templates/confirmation.html).

## 2. AI providers

### OpenRouter

Create an API key with a spending limit and set:

- `OPENROUTER_API_KEY`
- `OPENROUTER_CHAT_MODEL`

The default chat model in the codebase is `qwen/qwen3.7-flash`, with
`tencent/hy4-flash` as the fallback.

Every call to a model is limited in the database, by `take_ai_quota()`:

| What | Per account | Per account, per day | Whole app, per day |
| --- | --- | --- | --- |
| Questions | 20 in 10 minutes | 100 | 1,000 |
| Flashcard sets | 5 in an hour | 15 | 150 |
| Uploads and retries | 15 in an hour | 40 | 400 |

> **Billing:** OpenRouter is prepaid. Chat and flashcards stop when the credit runs out.

Embeddings use the same key, with `sentence-transformers/all-minilm-l6-v2` by default. The
schema expects 384 dimensions, so a different `OPENROUTER_EMBEDDING_MODEL` needs a schema change.

Run `npm run ai:check` before deploying to verify the key, the configured OpenRouter
model, a minimal inference request, and the embedding dimensions. The check never
prints credential values or embedding vectors.

## 3. Vercel

Import the repository as a Next.js project. `vercel.json` puts the functions in Singapore; pick the
region closest to your Supabase project.

Set these environment variables in the app:

| Variable                        | Required | Notes                                                |
| ------------------------------- | -------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`          | Yes      | Public origin for auth redirects                     |
| `NEXT_PUBLIC_SUPABASE_URL`      | Yes      | Supabase project URL                                 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes      | Browser auth key                                     |
| `OPENROUTER_API_KEY`           | Yes      | Chat and flashcard generation                        |
| `OPENROUTER_CHAT_MODEL`        | No       | Defaults to `qwen/qwen3.7-flash`                       |

Mark the OpenRouter key as sensitive.

## 4. Post-deploy auth pass

After the first successful deployment:

1. Update Supabase Auth site and redirect URLs to the deployed domain if you initially used localhost values.
2. If Google OAuth is enabled, make sure the Google Cloud OAuth client allows the Supabase callback URL for the same Supabase project.
3. Open the deployed app and verify both `/auth/callback` and `/auth/confirm` flows land users back in the workspace.

## 5. Production smoke test

Run through this quick checklist:

- Landing page renders
- Guest dashboard preview loads
- Email sign-up sends a confirmation link
- Confirmed users can upload a PDF or DOCX
- Uploaded documents reach `completed` embedding status
- Chat returns an answer with document context
- Flashcard generation succeeds
- Sign-out and sign-in restore the session correctly

## Troubleshooting

### Upload succeeds but processing fails

- Check the app logs for embedding or insert failures.

### Chat or flashcards return "AI service unavailable"

- Confirm `OPENROUTER_API_KEY` is set and valid.
- Check whether the configured model is available to that account.

### Users cannot unlock protected actions after sign-up

- Confirm the redirect URLs include both `/auth/callback` and `/auth/confirm`.
- Confirm the user has a verified email in Supabase Auth.

### Google sign-in fails after deployment

- Confirm the Google provider is enabled in Supabase.
- Confirm the OAuth client in Google Cloud allows the Supabase callback URI for your project.
