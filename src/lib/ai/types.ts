export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatRequest {
  context: string;
  history: ChatMessage[];
  message: string;
  /** Replaces the study-assistant prompt, for jobs that aren't a chat about the files. */
  system?: string;
}

export interface ChatSuccess {
  content: string;
  rateLimited: false;
}

export interface ChatRateLimited {
  rateLimited: true;
  retryAfter: number;
  provider: 'openrouter';
}

export type ChatResponse = ChatSuccess | ChatRateLimited;

export interface DocumentChunk {
  id: string;
  document_id: string;
  document_name: string;
  content: string;
  similarity: number;
}
