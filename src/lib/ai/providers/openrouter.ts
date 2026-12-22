import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import type { ChatMessage } from '../types';

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_MODEL = 'qwen/qwen3.7-flash';
/** OpenRouter answers with this one when the main model is down or rate limited. */
const FALLBACK_MODEL = 'tencent/hy4-flash';

/**
 * OpenRouter's own request fields, which the OpenAI types don't know. Thinking counts against
 * max_tokens and can use all of it, leaving the answer empty, so it is off for the default model
 * (which also takes about 13 s with it on, 2 s without). A model set by hand gets no setting,
 * since some reject it.
 */
function openRouterOptions(model: string): object {
  if (model !== DEFAULT_MODEL) return { models: [model, FALLBACK_MODEL] };
  return { models: [model, FALLBACK_MODEL], reasoning: { effort: 'none' } };
}

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    if (!process.env.OPENROUTER_API_KEY) {
      throw new Error('Missing OPENROUTER_API_KEY');
    }

    client = new OpenAI({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseURL: OPENROUTER_BASE_URL,
    });
  }
  return client;
}

function getModel(): string {
  return process.env.OPENROUTER_CHAT_MODEL || DEFAULT_MODEL;
}

interface OpenRouterResult {
  content: string;
  rateLimited: false;
}

interface OpenRouterRateLimited {
  rateLimited: true;
  retryAfter: number;
}

type OpenRouterResponse = OpenRouterResult | OpenRouterRateLimited;

export async function chatWithOpenRouter(
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string
): Promise<OpenRouterResponse> {
  const openai = getClient();

  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user', content: userMessage },
  ];

  try {
    const model = getModel();
    const completion = await openai.chat.completions.create({
      ...openRouterOptions(model),
      model,
      messages,
      max_tokens: 2048,
      temperature: 0.3,
    });

    return {
      content: completion.choices[0]?.message?.content || '',
      rateLimited: false,
    };
  } catch (error) {
    if (isRateLimitError(error)) {
      return {
        rateLimited: true,
        retryAfter: extractRetryAfter(error),
      };
    }
    throw error;
  }
}

function isRateLimitError(error: unknown): boolean {
  if (error && typeof error === 'object') {
    const e = error as { status?: number; code?: string; message?: string };
    if (e.status === 429) return true;
    if (e.code === 'RateLimitError') return true;
    if (typeof e.message === 'string' && e.message.toLowerCase().includes('rate limit'))
      return true;
  }
  return false;
}

const DEFAULT_RETRY_SECONDS = 60;

function extractRetryAfter(error: unknown): number {
  if (error && typeof error === 'object') {
    const e = error as { headers?: Record<string, string> };
    const retryAfterHeader = e.headers?.['retry-after'];
    if (retryAfterHeader) {
      const seconds = parseInt(retryAfterHeader, 10);
      if (!isNaN(seconds)) return seconds;
    }
  }
  return DEFAULT_RETRY_SECONDS;
}
