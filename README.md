<div align="center">

# 📚 Studium

**AI-Powered Study Workspace**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Platform-green?style=flat&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

Transform your study materials into an interactive AI-powered workspace. Upload documents, chat with your content using retrieval-augmented generation, and generate flashcards automatically.

[Features](#-features) • [Quick Start](#-quick-start) • [Stack](#-stack) • [Documentation](#-documentation)

</div>

---

## ✨ Features

### 🎯 Core Capabilities

- **📄 Document Upload** - Support for PDF and DOCX files (up to 10 MB)
- **🤖 AI-Powered Chat** - Context-aware conversations using RAG (Retrieval-Augmented Generation)
- **🎴 Flashcard Generation** - Automatically create study flashcards from your documents
- **👁️ Guest Preview** - Explore the dashboard before signing in

### 🔐 Authentication & Security

- **Multiple Auth Methods** - Email/password or Google OAuth
- **Email Verification** - Required before accessing protected features
- **Secure Storage** - Private document storage with Row Level Security

### 🚀 Document Processing Pipeline

1. **Parse** - Extract text from PDF/DOCX files
2. **Chunk** - Split content into 1,000-character passages with a 200-character overlap
3. **Embed** - Generate 384-dimensional vectors with all-MiniLM-L6-v2
4. **Index** - Store in Supabase pgvector for fast similarity search
5. **Retrieve** - Power chat with context-aware responses

## 🛠️ Stack

| Category         | Technologies                                                |
| ---------------- | ----------------------------------------------------------- |
| **Frontend**     | Next.js 14 (App Router), React 18, TypeScript (strict mode) |
| **Styling**      | Tailwind CSS, Radix UI (shadcn/ui components)               |
| **Backend**      | Supabase (Auth, Postgres, Storage, SSR)                     |
| **AI/ML**        | OpenRouter (chat and embeddings)                            |
| **Database**     | PostgreSQL with pgvector extension                          |
| **Testing**      | Vitest (unit), Playwright (E2E), Lighthouse CI              |
| **Code Quality** | ESLint, Prettier                                            |

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ with npm
- **Supabase** project ([create one free](https://supabase.com))
- **OpenRouter** API key ([get started](https://openrouter.ai/settings/keys))

> **Note:** Google OAuth is optional. The app fully supports email/password authentication with email confirmation.

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/nicovalerian/studium.git
cd studium
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure environment variables**

```bash
cp .env.local.example .env.local
```

Fill in the values in `.env.local`:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

OPENROUTER_API_KEY=your-openrouter-api-key
OPENROUTER_CHAT_MODEL=qwen/qwen3.7-flash

```

Optional for local UI and test work:

```env
MOCK_EXTERNAL_APIS=1
```

> **💡 Tip:** Set `MOCK_EXTERNAL_APIS=1` to bypass external AI calls during local UI development.

To verify the configured provider keys, model availability, and embedding dimensions without
printing secrets, run:

```bash
npm run ai:check
```

**4. Set up Supabase**

1. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL editor.
2. Create a private storage bucket named `documents`.
3. Run [`supabase/storage-policies.sql`](./supabase/storage-policies.sql).
4. In Supabase Auth, set the site URL to your app origin.
5. Add these redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/auth/confirm`

**Optional:** Configure Google OAuth provider in Supabase and use the email template at [`supabase/templates/confirmation.html`](./supabase/templates/confirmation.html).

**5. Start the development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🎯 Accuracy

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

## 📖 Documentation

- **[CONTRIBUTING.md](./CONTRIBUTING.md)** - Development guidelines and testing practices
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Production deployment guide
- **[Supabase Schema](./supabase/schema.sql)** - Complete database schema

## 📜 Available Scripts

| Command                 | Description                     |
| ----------------------- | ------------------------------- |
| `npm run dev`           | Start the Next.js dev server    |
| `npm run build`         | Build the production app        |
| `npm run start`         | Start the production server     |
| `npm run lint`          | Run Next.js linting             |
| `npm run format`        | Format the repo with Prettier   |
| `npm run format:check`  | Check Prettier formatting       |
| `npm run test`          | Run Vitest in watch mode        |
| `npm run test:run`      | Run Vitest once                 |
| `npm run test:coverage` | Run Vitest with coverage        |
| `npm run ai:check`      | Check live AI provider health   |
| `npm run e2e`           | Run Playwright end-to-end tests |
| `npm run e2e:ui`        | Open Playwright UI mode         |
| `npm run lighthouse`    | Run Lighthouse CI               |

## 📁 Project Structure

```text
studium/
├── src/
│   ├── app/
│   │   ├── api/              # API routes (upload, chat, flashcards, documents)
│   │   ├── auth/             # OAuth and email confirmation handlers
│   │   ├── class/            # Main study workspace
│   │   ├── dashboard/        # Guest preview and class bootstrap
│   │   └── login/            # Sign-in and sign-up flow
│   ├── components/
│   │   ├── auth/             # Authentication components
│   │   ├── chat/             # Chat interface
│   │   ├── documents/        # Document management
│   │   ├── flashcards/       # Flashcard UI
│   │   ├── landing/          # Landing page
│   │   └── ui/               # Radix UI components (shadcn/ui)
│   ├── hooks/                # Custom React hooks
│   ├── lib/
│   │   ├── ai/               # AI provider abstraction
│   │   ├── auth/             # Auth helpers and access control
│   │   ├── embeddings/       # Text chunking and embedding generation
│   │   ├── file-processing/  # PDF/DOCX parsers
│   │   ├── flashcards/       # Flashcard generation logic
│   │   └── supabase/         # Supabase client utilities
│   ├── test/                 # Test utilities and setup
│   └── types/                # TypeScript type definitions
├── supabase/
│   ├── schema.sql            # Database schema
│   ├── storage-policies.sql  # Storage RLS policies
│   └── templates/            # Email templates
├── e2e/                      # Playwright end-to-end tests
└── scripts/                  # Build and utility scripts
```

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) for development guidelines, testing practices, and code conventions.

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests and linting (`npm run lint && npm run test:run`)
5. Commit your changes (`git commit -m 'feat: add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/) and [Supabase](https://supabase.com/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- AI powered by [OpenRouter](https://openrouter.ai/)

---

<div align="center">

**[⬆ back to top](#-studium)**

Made with ❤️ for students everywhere

</div>
