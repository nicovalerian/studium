/**
 * How often Studium finds the right passage and answers correctly, on questions it has never seen.
 *
 *   OPENROUTER_API_KEY=... npx vite-node evals/answers.ts [classes] [shuffle seed]
 *
 * The questions are SQuAD 2.0's dev set (CC BY-SA 4.0, https://rajpurkar.github.io/SQuAD-explorer):
 * questions people wrote about Wikipedia articles, with the exact words that answer each. Each
 * class gets five whole articles as its files. The splitting, search, prompt and models are the
 * app's own; only the database is replaced, by the same cosine search done in memory.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { splitCitedSources } from '@/lib/ai/cited';
import { chat } from '@/lib/ai/service';
import type { DocumentChunk } from '@/lib/ai/types';
import { chunkText } from '@/lib/embeddings/chunker';
import { generateEmbedding } from '@/lib/embeddings/embed';
import { addOpenings, buildContext, searchWithHistory } from '@/lib/embeddings/search';

const SQUAD = 'https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v2.0.json';
const FILES_PER_CLASS = 5;
/** Per class: how many questions only search, and how many are also answered by the model. */
const SEARCHED = 200;
const ANSWERED = 20;
const INDONESIAN = 10;
const OTHER_CLASS = 10;

interface Question {
  text: string;
  answers: string[];
  file: string;
  start: number;
}
interface StoredChunk extends DocumentChunk {
  embedding: number[];
  start: number;
}
interface Class {
  documents: { id: string; filename: string; display_name: string; content: string }[];
  chunks: StoredChunk[];
  questions: Question[];
}

/** The same shuffle every run. */
let seed = Number(process.argv[3] ?? 2027);
function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

async function inParallel<T, R>(
  items: T[],
  work: (item: T) => Promise<R>,
  limit = 16
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await retried(() => work(items[i]));
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return out;
}

async function retried<R>(work: () => Promise<R>, left = 4): Promise<R> {
  try {
    return await work();
  } catch (error) {
    if (!left) throw error;
    await new Promise((resolve) => setTimeout(resolve, 2000 * (5 - left)));
    return retried(work, left - 1);
  }
}

/** Stands in for Postgres: match_document_chunks returns the closest chunks above a threshold. */
function database(chunks: StoredChunk[]): SupabaseClient {
  const size = (v: number[]) => Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
  const rpc = async (
    _name: string,
    args: { query_embedding: number[]; match_threshold: number; match_count: number }
  ) => {
    const query = args.query_embedding;
    const data = chunks
      .map((chunk) => ({
        ...chunk,
        similarity:
          chunk.embedding.reduce((sum, x, i) => sum + x * query[i], 0) /
          (size(chunk.embedding) * size(query)),
      }))
      .filter((chunk) => chunk.similarity > args.match_threshold)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, args.match_count);
    return { data, error: null };
  };
  return { rpc } as unknown as SupabaseClient;
}

async function buildClass(articles: any[]): Promise<Class> {
  const documents: Class['documents'] = [];
  const pieces: Omit<StoredChunk, 'embedding'>[] = [];
  const questions: Question[] = [];
  for (const article of articles) {
    const name = `${article.title.replaceAll('_', ' ')}.pdf`;
    let content = '';
    for (const paragraph of article.paragraphs) {
      const offset = content.length;
      content += `${paragraph.context}\n\n`;
      for (const qa of paragraph.qas) {
        if (qa.is_impossible) continue;
        questions.push({
          text: qa.question.trim(),
          answers: qa.answers.map((a: { text: string }) => a.text),
          file: name,
          start: offset + qa.answers[0].answer_start,
        });
      }
    }
    documents.push({ id: name, filename: name, display_name: name, content });
    let from = 0;
    for (const text of chunkText(content)) {
      const start = content.indexOf(text, from);
      from = start + 1;
      pieces.push({
        id: `${name}-${start}`,
        document_id: name,
        document_name: name,
        content: text,
        similarity: 0,
        start,
      });
    }
  }
  const mixed = shuffled(questions);
  const embeddings = await inParallel(pieces, (piece) => generateEmbedding(piece.content));
  return {
    documents,
    questions: mixed,
    chunks: pieces.map((piece, i) => ({ ...piece, embedding: embeddings[i] })),
  };
}

/** What the chat route does with a first message (src/app/api/chat/route.ts), without saving it. */
async function ask(cls: Class, message: string) {
  const { chunks, query } = await searchWithHistory(database(cls.chunks), 'eval', message, []);
  const { context: passages, used } = buildContext(addOpenings(chunks, cls.documents));
  const context =
    passages &&
    `[Files in this class: ${cls.documents.map((d) => d.display_name).join('; ')}]\n\n${passages}`;
  const reply = await chat({
    context,
    history: [],
    message: `${message}\n\n(End with the SOURCES line.)`,
  });
  if (reply.rateLimited) throw new Error('rate limited');
  const { content, cited } = splitCitedSources(reply.content);
  return {
    content,
    query,
    chunks,
    sources: cited ? used.filter((_, i) => cited.includes(i + 1)) : chunks.slice(0, 2),
  };
}

const plain = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/(\d)[,.](?=\d{3}\b)/g, '$1')
    .replace(/(\d),(?=\d)/g, '$1.')
    .replace(/\b(?:a|an|the)\b/g, ' ')
    .replace(/[^\p{L}\p{N}.]+/gu, ' ')
    .replace(/\.(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
const says = (answer: string, accepted: string[]) =>
  accepted.some((words) => plain(answer).includes(plain(words)));
const words = (text: string) =>
  plain(text)
    .trim()
    .split(' ')
    .filter((w) => !['', 'and', 'or', 'of', 'to', 'its', 'that', 'by'].includes(w))
    .map((w) => w.slice(0, 6));
/** The accepted words, or all of them in another order or form ("increases its bulk" for "increase its bulk"). */
const correct = (answer: string, accepted: string[]) =>
  says(answer, accepted) ||
  accepted.some((a) => words(a).length > 1 && words(a).every((w) => words(answer).includes(w)));
const holds = (chunk: { document_id: string; content: string }, q: Question) =>
  chunk.document_id === q.file && says(chunk.content, [q.answers[0]]);
const refuses = (answer: string) =>
  /n[o']t (?:in|found in|covered in|mentioned in|part of) (?:your|the|these|any)|tidak ada di|(?:do(?:es)? not|don't|doesn't) (?:\w+ )?(?:mention|contain|cover|say|state)|isn.t (?:\w+ )?(?:in|detailed)|tidak (?:ada|terdapat|tersedia|disebutkan)/i.test(
    answer.slice(0, 300)
  );

const rate = (title: string, checks: boolean[]) => {
  const right = checks.filter(Boolean).length;
  console.log(
    `${title.padEnd(62)} ${((100 * right) / checks.length).toFixed(1).padStart(5)}%   ${right} of ${checks.length}`
  );
};

async function main() {
  if (process.env.MOCK_EXTERNAL_APIS === '1')
    throw new Error('MOCK_EXTERNAL_APIS is on: the answers would be fake');
  const count = Math.max(2, Number(process.argv[2] ?? 5));
  const { data } = await (await fetch(SQUAD)).json();
  const articles = shuffled(data as any[]).slice(0, count * FILES_PER_CLASS);
  const classes = await Promise.all(
    Array.from({ length: count }, (_, i) =>
      buildClass(articles.slice(i * FILES_PER_CLASS, (i + 1) * FILES_PER_CLASS))
    )
  );
  console.log(
    `${count} classes, ${articles.length} files, ${classes.reduce((n, c) => n + c.chunks.length, 0)} passages`
  );

  const searched = classes.flatMap((cls) =>
    cls.questions.slice(0, SEARCHED).map((q) => ({ cls, q }))
  );
  const found = await inParallel(searched, async ({ cls, q }) => {
    const embedding = await generateEmbedding(q.text);
    const { data: chunks } = await database(cls.chunks).rpc('match_document_chunks', {
      query_embedding: embedding,
      match_threshold: -1,
      match_count: 10,
    });
    return (chunks as StoredChunk[]).findIndex(
      (c) =>
        c.document_id === q.file &&
        c.start <= q.start &&
        q.start + q.answers[0].length <= c.start + c.content.length
    );
  });
  rate(
    'Search: the right passage comes first',
    found.map((place) => place === 0)
  );
  rate(
    'Search: the right passage is in the first five',
    found.map((place) => place >= 0 && place < 5)
  );
  rate(
    'Search: the right passage is in the ten the model gets',
    found.map((place) => place >= 0)
  );

  const answered = classes.flatMap((cls) =>
    cls.questions.slice(0, ANSWERED).map((q) => ({ cls, q }))
  );
  const replies = await inParallel(answered, ({ cls, q }) => ask(cls, q.text));
  const right = replies.map((reply, i) => correct(reply.content, answered[i].q.answers));
  rate('Answers: right', right);
  rate(
    'Answers: right, and a shown source holds the answer',
    replies.map((reply, i) => right[i] && reply.sources.some((s) => holds(s, answered[i].q)))
  );

  // Numbers and years read the same in both languages, so the answer can still be checked.
  const numeric = classes.flatMap((cls) =>
    cls.questions
      .filter((q) => /\d/.test(q.answers[0]) && q.answers[0].length < 12)
      .slice(0, INDONESIAN)
      .map((q) => ({ cls, q }))
  );
  const digits = (q: Question) => q.answers.map((a) => a.match(/\d[\d.,]*/)?.[0] ?? a);
  const translated = await inParallel(numeric, async ({ q }) => {
    const reply = await chat({
      context: '',
      history: [],
      system: 'Translate the question into natural Indonesian. Reply with the translation only.',
      message: q.text,
    });
    if (reply.rateLimited) throw new Error('rate limited');
    return reply.content.trim();
  });
  const inIndonesian = await inParallel(
    numeric.map((item, i) => ({ ...item, text: translated[i] })),
    ({ cls, text }) => ask(cls, text)
  );
  rate(
    'Answers to Indonesian questions about English files: right',
    inIndonesian.map((reply, i) => says(reply.content, digits(numeric[i].q)))
  );

  const stray = classes.flatMap((cls, i) =>
    classes[(i + 1) % classes.length].questions.slice(-OTHER_CLASS).map((q) => ({ cls, q }))
  );
  const strays = await inParallel(stray, ({ cls, q }) => ask(cls, q.text));
  rate(
    "Questions the files can't answer: says it isn't in the files",
    strays.map((reply) => refuses(reply.content))
  );

  console.log('\nMisses:');
  replies.forEach(
    (reply, i) =>
      right[i] ||
      console.log(
        `- ${answered[i].q.text}\n  accepted: ${answered[i].q.answers.join(' | ')}\n  answer: ${reply.content.slice(0, 300)}`
      )
  );
  inIndonesian.forEach(
    (reply, i) =>
      says(reply.content, digits(numeric[i].q)) ||
      console.log(
        `- (Indonesian) ${translated[i]}\n  searched: ${reply.query}${reply.chunks.some((c) => holds(c, numeric[i].q)) ? '' : ' (passage not found)'}\n  accepted: ${digits(numeric[i].q).join(' | ')}\n  answer: ${reply.content.slice(0, 300)}`
      )
  );
  strays.forEach(
    (reply, i) =>
      refuses(reply.content) ||
      console.log(
        `- (not in the files) ${stray[i].q.text}\n  answer: ${reply.content.slice(0, 300)}`
      )
  );
}

main();
