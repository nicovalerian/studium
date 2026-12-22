'use client';

import { useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { easeOut } from '@/lib/motion';
import { AlertCircle, RotateCw } from 'lucide-react';
import { markerColor, type MarkerMap } from '@/lib/markers';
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
  /** Set on a user message that didn't go through; the text stays so it can be sent again. */
  status?: 'failed';
  error?: string;
}

/** The server sends the first 320 characters of a passage, so a full-length one was cut. */
const PREVIEW_CHARS = 320;

/** One file's passage, marked in that file's colour. Long ones open in place. */
function Passage({
  name,
  text,
  color,
  onShowDocument,
}: {
  name: string;
  text?: string;
  color: string;
  onShowDocument?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const isLong = (text?.length ?? 0) > 150;

  return (
    <li style={{ '--marker': color } as CSSProperties}>
      <button
        type="button"
        onClick={onShowDocument}
        disabled={!onShowDocument}
        className="mb-1 block max-w-full cursor-pointer text-left text-[14px] font-bold leading-snug text-warm-900 underline decoration-transparent decoration-2 underline-offset-[0.2em] transition-colors hover:decoration-current disabled:cursor-default disabled:no-underline"
      >
        {name}
        <span className="sr-only">, show in Documents</span>
      </button>
      {text ? (
        <blockquote className={cn('font-serif text-[16px] leading-[1.5] text-warm-900', !open && isLong && 'line-clamp-4')}>
          <span className="mark-static">
            {text}
            {text.length >= PREVIEW_CHARS ? '…' : ''}
          </span>
        </blockquote>
      ) : (
        <p className="text-[14px] text-warm-500">The passage wasn&apos;t saved with this answer.</p>
      )}
      {isLong ? (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="mt-1 min-h-8 text-[14px] font-bold text-primary underline decoration-2 underline-offset-[0.2em]"
        >
          {open ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </li>
  );
}

/** What the answer was read from: beside it on a wide screen, under it otherwise. */
function Passages({
  sources,
  markers,
  onShowDocument,
}: {
  sources: MessageSource[];
  markers?: MarkerMap;
  onShowDocument?: (documentId: string) => void;
}) {
  const byDocument = new Map<string, MessageSource>();
  for (const source of sources) {
    const key = source.document_id || source.document_name;
    if (!key) continue;
    // Keep each file's best-ranked passage, or the first that has its text.
    const kept = byDocument.get(key);
    if (!kept || (!kept.chunk_preview && source.chunk_preview)) byDocument.set(key, source);
  }
  if (byDocument.size === 0) return null;

  return (
    <aside aria-label="From your files" className="min-w-0">
      <ul className="space-y-5">
        {Array.from(byDocument.entries()).map(([key, source]) => (
          <Passage
            key={key}
            name={source.document_name?.trim() || 'Uploaded document'}
            text={source.chunk_preview?.trim()}
            color={markerColor(markers?.[source.document_id])}
            onShowDocument={
              onShowDocument && source.document_id && markers?.[source.document_id]
                ? () => onShowDocument(source.document_id)
                : undefined
            }
          />
        ))}
      </ul>
    </aside>
  );
}

interface MessageViewProps extends MessageProps {
  onRetry?: () => void;
  onShowDocument?: (documentId: string) => void;
  markers?: MarkerMap;
}

/** Questions are headings and answers are the text under them, like a page of worked notes. */
export function Message({ role, content, sources, status, error, onRetry, onShowDocument, markers }: MessageViewProps) {
  const failed = status === 'failed';

  if (role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={easeOut}
        className="mt-6 border-t-2 border-warm-900 pt-5 first:mt-0 first:border-t-0 first:pt-0"
      >
        <span className="sr-only">You asked:</span>
        <p
          className={cn(
            'max-w-[40rem] whitespace-pre-wrap text-pretty break-words font-display text-[1.6rem] font-bold leading-[1.15] tracking-[-0.02em]',
            failed ? 'text-warm-500' : 'text-warm-900',
            content.length > 220 && 'text-lg leading-snug tracking-normal'
          )}
        >
          {content}
        </p>
        {failed ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" role="alert">
            <span className="inline-flex items-center gap-1 font-bold text-destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              Not sent.
            </span>
            <span className="text-warm-600">{error}</span>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md px-2 font-bold text-primary hover:bg-primary/5"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
            ) : null}
          </div>
        ) : null}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={easeOut}
      className="group mt-3 grid gap-x-12 gap-y-5 xl:grid-cols-[minmax(0,1fr)_18rem]"
    >
      <div className="min-w-0 max-w-[40rem]">
        <span className="sr-only">Studium answered:</span>
        <div className="text-[17px] leading-[1.6] text-warm-800">
          <MessageContent content={content} variant="default" />
        </div>
        <div className="mt-1 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          <CopyButton content={content} />
        </div>
      </div>
      {sources && sources.length > 0 ? (
        <Passages sources={sources} markers={markers} onShowDocument={onShowDocument} />
      ) : null}
    </motion.div>
  );
}
