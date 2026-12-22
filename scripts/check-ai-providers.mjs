import { config } from 'dotenv';

config({ path: '.env.local', quiet: true });

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_CHAT_MODEL = 'qwen/qwen3.7-flash';
const DEFAULT_EMBEDDING_MODEL = 'sentence-transformers/all-minilm-l6-v2';

function summarizeError(payload, fallback) {
  const candidate = payload?.error?.message ?? payload?.message ?? payload?.error ?? fallback;
  return String(candidate).replace(/\s+/g, ' ').slice(0, 240);
}

async function readPayload(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function printResult(provider, result) {
  console.log(`${result.ok ? 'PASS' : 'FAIL'} ${provider}: ${result.summary}`);
}

async function checkOpenRouter() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_CHAT_MODEL || DEFAULT_CHAT_MODEL;

  if (!apiKey) return { ok: false, summary: 'OPENROUTER_API_KEY is missing.' };

  const headers = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
  const modelsResponse = await fetch(`${OPENROUTER_BASE_URL}/models`, { headers });
  const modelsPayload = await readPayload(modelsResponse);

  if (!modelsResponse.ok) {
    return {
      ok: false,
      summary: `model catalog returned HTTP ${modelsResponse.status}: ${summarizeError(modelsPayload, modelsResponse.statusText)}`,
    };
  }

  const modelIds = Array.isArray(modelsPayload?.data)
    ? modelsPayload.data.map((entry) => entry?.id).filter(Boolean)
    : [];

  if (!modelIds.includes(model)) {
    return {
      ok: false,
      summary: `key authenticated, but configured model ${model} is not in the ${modelIds.length}-model catalog.`,
    };
  }

  const chatResponse = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: 'Reply with only: OK' }],
      // Reasoning models spend tokens before the visible answer, so leave room.
      max_tokens: 200,
      temperature: 0,
    }),
  });
  const chatPayload = await readPayload(chatResponse);

  if (!chatResponse.ok) {
    return {
      ok: false,
      summary: `key and model are valid, but inference returned HTTP ${chatResponse.status}: ${summarizeError(chatPayload, chatResponse.statusText)}`,
    };
  }

  const content = chatPayload?.choices?.[0]?.message?.content;
  return {
    ok: typeof content === 'string' && content.length > 0,
    summary: `${model} authenticated, listed, and completed a minimal inference request.`,
  };
}

async function checkEmbeddings() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;

  if (!apiKey) return { ok: false, summary: 'OPENROUTER_API_KEY is missing.' };

  const response = await fetch(`${OPENROUTER_BASE_URL}/embeddings`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, input: 'Studium provider health check.' }),
  });
  const payload = await readPayload(response);

  if (!response.ok) {
    return {
      ok: false,
      summary: `${model} returned HTTP ${response.status}: ${summarizeError(payload, response.statusText)}`,
    };
  }

  const dimensions = payload?.data?.[0]?.embedding?.length ?? 0;
  return {
    ok: dimensions === 384,
    summary: `${model} returned ${dimensions} dimensions (the schema expects 384).`,
  };
}

async function run() {
  console.log('Studium AI provider check (secret values are never printed)');

  const checks = await Promise.allSettled([checkOpenRouter(), checkEmbeddings()]);
  const providers = ['OpenRouter', 'Embeddings'];
  let failed = false;

  checks.forEach((check, index) => {
    const result =
      check.status === 'fulfilled'
        ? check.value
        : {
            ok: false,
            summary: check.reason instanceof Error ? check.reason.message : String(check.reason),
          };
    printResult(providers[index], result);
    failed ||= !result.ok;
  });

  process.exitCode = failed ? 1 : 0;
}

await run();
