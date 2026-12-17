'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { easeOut } from '@/lib/motion';
import { FileText } from 'lucide-react';
import { MessageContent } from './message-content';
import { CopyButton } from './copy-button';

export interface MessageSource {
  document_id: string;
  document_name: string;
  chunk_preview?: string;
}

export interface MessageProps {
  role: 'user' | 'assistant';
  content: string;
  sources?: MessageSource[];
}

/** The Studium mark at avatar size, so replies read as coming from the app. */
export function AssistantAvatar() {
  return (
    <span
      className="relative isolate mt-0.5 flex h-8 w-8 shrink-0 overflow-hidden rounded-xl bg-[hsl(var(--warm-900))] shadow-raised"
      aria-hidden="true"
    >
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.28),_transparent_48%),linear-gradient(135deg,hsl(var(--terracotta)),hsl(var(--warm-900))_65%,hsl(var(--sage-dark)))]" />
      <span className="absolute left-[7px] top-[7px] h-[5px] w-[5px] rounded-full bg-white/95" />
      <span className="absolute left-[7px] right-[7px] top-[14px] h-[4px] rounded-full bg-white/90" />
      <span className="absolute left-[7px] right-[11px] top-[20px] h-[4px] rounded-full bg-white/65" />
    </span>
  );
}

/** One chip per document the answer drew on, in the order they ranked. */
function SourceList({ sources }: { sources: MessageSource[] }) {
  const seen = new Set<string>();
  const unique = sources.filter((s) => {
    const key = s.document_id || s.document_name;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (unique.length === 0) return null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-medium text-warm-500">From your notes:</span>
      <ul className="contents">
        {unique.map((source) => (
          <li
            key={source.document_id || source.document_name}
            title={source.chunk_preview ? `"${source.chunk_preview.trim()}…"` : undefined}
            className="inline-flex max-w-[16rem] items-center gap-1 rounded-md border border-warm-200 bg-white px-2 py-1 text-xs font-medium text-warm-700"
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{source.document_name?.trim() || 'Uploaded document'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Message({ role, content, sources }: MessageProps) {
  const isUser = role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={easeOut}
      className={cn('flex w-full gap-3 py-2', isUser ? 'flex-row-reverse' : 'flex-row')}
    >
      {!isUser && <AssistantAvatar />}

      <div
        className={cn(
          'group relative flex max-w-[85%] flex-col gap-1 sm:max-w-[80%]',
          isUser ? 'items-end' : 'items-start'
        )}
      >
        <span className="sr-only">{isUser ? 'You said:' : 'Study assistant said:'}</span>
        <div
          className={cn(
            'relative rounded-2xl px-4 py-3 text-[15px]',
            isUser
              ? 'rounded-br-md bg-primary text-white'
              : 'rounded-bl-md border border-warm-200 bg-white text-warm-700 shadow-raised'
          )}
        >
          <MessageContent content={content} variant={isUser ? 'inverse' : 'default'} />
        </div>

        {!isUser && sources && sources.length > 0 ? <SourceList sources={sources} /> : null}

        {!isUser && (
          <div className="opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
            <CopyButton content={content} />
          </div>
        )}
      </div>
    </motion.div>
  );
}
