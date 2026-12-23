'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { TypingLoader } from '@/components/ui/typing-loader';
import { easeOut } from '@/lib/motion';
import type { MarkerMap } from '@/lib/markers';
import { Message, MessageProps } from './message';

export type NotesState = 'none' | 'processing' | 'ready';

interface ChatContainerProps {
  messages: MessageProps[];
  isLoading: boolean;
  notesState?: NotesState;
  /** Sample questions still to ask. They answer at once and stay on offer under the conversation. */
  questions?: string[];
  onSuggest?: (prompt: string) => void;
  onRetry?: (index: number) => void;
  onShowDocument?: (documentId: string) => void;
  markers?: MarkerMap;
}

const SUGGESTIONS = [
  'Summarise the main ideas in my notes',
  'Explain the hardest concept with an example',
  'Quiz me with three short questions',
  'What do my notes say I should remember for the exam?',
];

function QuestionList({
  prompts,
  label,
  onPick,
}: {
  prompts: string[];
  label: string;
  onPick: (prompt: string) => void;
}) {
  return (
    <ul className="mt-8 border-t-2 border-warm-900" aria-label={label}>
      {prompts.map((prompt) => (
        <li key={prompt} className="border-b-2 border-warm-900">
          <button
            type="button"
            onClick={() => onPick(prompt)}
            className="min-h-12 w-full cursor-pointer px-2 py-2.5 text-left text-[17px] font-bold text-warm-900 transition-colors hover:bg-marker-yellow focus-visible:outline-offset-[-4px]"
          >
            {prompt}
          </button>
        </li>
      ))}
    </ul>
  );
}

const EMPTY_COPY: Record<NotesState, { title: string; body: string }> = {
  none: {
    title: 'Start with a document',
    body: 'Upload a PDF or DOCX from your course. Answers come from what you upload, with the lines they used marked beside them.',
  },
  processing: {
    title: 'Reading your notes',
    body: 'Your documents are being split and indexed. You can ask as soon as one shows Ready.',
  },
  ready: {
    title: 'What are you stuck on?',
    body: 'Answers are drawn from your files, with the lines they came from marked beside them.',
  },
};

const SAMPLE_COPY = {
  title: 'Ask the sample notes',
  body: 'Two short lectures are loaded. Pick a question and see which lines the answer came from.',
};

export function ChatContainer({
  messages,
  isLoading,
  notesState = 'none',
  questions,
  onSuggest,
  onRetry,
  onShowDocument,
  markers,
}: ChatContainerProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    // Scrolls the conversation only; scrollIntoView would move the whole page too.
    const scroller = scrollerRef.current;
    scroller?.scrollTo({ top: scroller.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [messages, isLoading, reduceMotion]);

  if (messages.length === 0 && !isLoading) {
    const copy = questions ? SAMPLE_COPY : EMPTY_COPY[notesState];
    return (
      <div className="flex flex-1 overflow-y-auto">
        <div className="mt-auto w-full max-w-3xl p-6 sm:p-10">
          <h2 className="max-w-[14ch] font-display text-[clamp(2.5rem,5vw,4.25rem)] font-bold leading-[0.92] tracking-[-0.04em]">
            {copy.title}
          </h2>
          <p className="mt-4 max-w-[46ch] text-pretty text-[17px] leading-[1.5] text-warm-700">
            {copy.body}
          </p>
          {notesState === 'ready' && onSuggest ? (
            <QuestionList
              prompts={questions ?? SUGGESTIONS}
              label="Suggested questions"
              onPick={onSuggest}
            />
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div ref={scrollerRef} className="relative flex flex-1 overflow-y-auto px-5 py-7 sm:px-10">
      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation with the study assistant"
        className="flex h-fit w-full max-w-[66rem] flex-col"
      >
        {messages.map((msg, index) => (
          <Message
            key={index}
            {...msg}
            onRetry={msg.status === 'failed' && onRetry ? () => onRetry(index) : undefined}
            onShowDocument={onShowDocument}
            markers={markers}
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
              className="mt-4"
            >
              <div className="flex items-center gap-3">
                <TypingLoader label="The study assistant is writing a reply" />
                <span className="text-[17px] text-warm-600">Looking through your files</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {questions && questions.length > 0 && onSuggest ? (
          <div className="max-w-[40rem]">
            <QuestionList prompts={questions} label="More sample questions" onPick={onSuggest} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
