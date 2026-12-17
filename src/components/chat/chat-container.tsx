'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { TypingLoader } from '@/components/ui/typing-loader';
import { easeOut } from '@/lib/motion';
import { AssistantAvatar, Message, MessageProps } from './message';

export type NotesState = 'none' | 'processing' | 'ready';

interface ChatContainerProps {
  messages: MessageProps[];
  isLoading: boolean;
  notesState?: NotesState;
  onSuggest?: (prompt: string) => void;
  onRetry?: (index: number) => void;
  onShowDocument?: (documentId: string) => void;
}

const SUGGESTIONS = [
  'Summarise the main ideas in my notes',
  'Explain the hardest concept with an example',
  'Quiz me with three short questions',
  'What do my notes say I should remember for the exam?',
];

const EMPTY_COPY: Record<NotesState, { title: string; body: string }> = {
  none: {
    title: 'Start with a document',
    body: 'Upload a PDF or DOCX from your course. Answers come from what you upload, with the source named under each one.',
  },
  processing: {
    title: 'Reading your notes',
    body: 'Your documents are being split and indexed. You can ask as soon as one shows Ready.',
  },
  ready: {
    title: 'Ask your notes',
    body: 'Every answer is drawn from your documents, and the passages it used open from the chips under it.',
  },
};

export function ChatContainer({
  messages,
  isLoading,
  notesState = 'none',
  onSuggest,
  onRetry,
  onShowDocument,
}: ChatContainerProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [messages, isLoading, reduceMotion]);

  if (messages.length === 0 && !isLoading) {
    const copy = EMPTY_COPY[notesState];
    return (
      <div className="flex flex-1 overflow-y-auto">
        <div className="m-auto flex w-full max-w-xl flex-col items-center p-6 text-center sm:p-8">
          <MessageCircle className="mb-4 h-8 w-8 text-primary" strokeWidth={1.75} aria-hidden="true" />
          <h2 className="mb-2 font-display text-xl font-semibold text-warm-800">{copy.title}</h2>
          <p className="max-w-md text-pretty leading-relaxed text-warm-500">{copy.body}</p>
          {notesState === 'ready' && onSuggest ? (
            <ul className="mt-6 flex flex-wrap justify-center gap-2" aria-label="Suggested questions">
              {SUGGESTIONS.map((prompt) => (
                <li key={prompt}>
                  <button
                    type="button"
                    onClick={() => onSuggest(prompt)}
                    className="min-h-10 cursor-pointer rounded-full border border-warm-200 bg-white px-4 py-2 text-left text-sm text-warm-700 shadow-raised transition-colors hover:border-primary/50 hover:text-warm-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {prompt}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 overflow-y-auto px-4 py-6 sm:px-6">
      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation with the study assistant"
        className="mx-auto flex w-full max-w-3xl flex-col gap-2"
      >
        {messages.map((msg, index) => (
          <Message
            key={index}
            {...msg}
            onRetry={msg.status === 'failed' && onRetry ? () => onRetry(index) : undefined}
            onShowDocument={onShowDocument}
          />
        ))}

        <AnimatePresence>
          {isLoading && (
            <motion.div
              key="thinking"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={easeOut}
              className="flex w-full gap-3 py-3"
            >
              <AssistantAvatar />
              <div className="flex items-center gap-3 rounded-2xl rounded-bl-md border border-warm-200 bg-white px-4 py-3 shadow-raised">
                <TypingLoader label="The study assistant is writing a reply" />
                <span className="text-sm text-warm-500">Searching your notes</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
