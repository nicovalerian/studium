'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { easeOut } from '@/lib/motion';
import { AlertCircle, FileText, RotateCw } from 'lucide-react';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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

/** The Studium mark at avatar size, so replies read as coming from the app. */
export function AssistantAvatar() {
  return (
    <span className="relative mt-0.5 flex h-8 w-8 shrink-0 overflow-hidden bg-warm-900" aria-hidden="true">
      <span className="absolute left-[7px] right-[7px] top-[9px] h-[3px] bg-primary" />
      <span className="absolute left-[7px] right-[7px] top-[15px] h-[3px] bg-white" />
      <span className="absolute left-[7px] right-[12px] top-[21px] h-[3px] bg-white/60" />
    </span>
  );
}

/** One chip per document the answer drew on, in the order they ranked. Each opens the passages used. */
function SourceList({
  sources,
  onShowDocument,
}: {
  sources: MessageSource[];
  onShowDocument?: (documentId: string) => void;
}) {
  const groups = new Map<string, { source: MessageSource; passages: string[] }>();
  for (const source of sources) {
    const key = source.document_id || source.document_name;
    if (!key) continue;
    const group = groups.get(key) ?? { source, passages: [] };
    const passage = source.chunk_preview?.trim();
    if (passage && group.passages.length < 2) group.passages.push(passage);
    groups.set(key, group);
  }
  if (groups.size === 0) return null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-medium text-warm-500">From your notes:</span>
      <ul className="contents">
        {Array.from(groups.entries()).map(([key, { source, passages }]) => {
          const name = source.document_name?.trim() || 'Uploaded document';
          return (
            <li key={key} className="max-w-[16rem]">
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex min-h-8 max-w-full cursor-pointer items-center gap-1 rounded-sm border border-warm-300 bg-white px-2 py-1 text-[13px] font-medium text-warm-800 transition-colors hover:border-primary/50 hover:text-warm-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-primary data-[state=open]:text-warm-900"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate">{name}</span>
                    <span className="sr-only">, show the passage used</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-warm-800">
                    <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 break-words">{name}</span>
                  </p>
                  {passages.length > 0 ? (
                    <div className="mt-3 space-y-2">
                      {passages.map((passage, index) => (
                        <blockquote
                          key={index}
                          className="max-h-40 overflow-y-auto border-l-2 border-primary bg-warm-50 px-3 py-2 font-serif text-[15px] leading-[1.5] text-warm-800"
                        >
                          {passage}
                          {passage.length >= 300 ? '…' : ''}
                        </blockquote>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-[13px] text-warm-500">The passage wasn&apos;t saved with this answer.</p>
                  )}
                  {onShowDocument && source.document_id ? (
                    <PopoverClose asChild>
                      <button
                        type="button"
                        onClick={() => onShowDocument(source.document_id)}
                        className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Show in Documents
                      </button>
                    </PopoverClose>
                  ) : null}
                </PopoverContent>
              </Popover>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface MessageViewProps extends MessageProps {
  onRetry?: () => void;
  onShowDocument?: (documentId: string) => void;
}

export function Message({ role, content, sources, status, error, onRetry, onShowDocument }: MessageViewProps) {
  const isUser = role === 'user';
  const failed = status === 'failed';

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
            'relative px-4 py-3 font-serif text-[17px] leading-[1.55]',
            isUser
              ? failed
                ? 'border border-dashed border-primary bg-warm-50 text-warm-900'
                : 'border border-warm-200 bg-warm-50 text-warm-900'
              : 'border-t-2 border-warm-900 bg-white text-warm-700'
          )}
        >
          <MessageContent content={content} variant="default" />
        </div>

        {failed ? (
          <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-xs" role="alert">
            <span className="inline-flex items-center gap-1 font-semibold text-destructive">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Not sent.
            </span>
            <span className="text-warm-600">{error}</span>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md px-2 font-semibold text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
            ) : null}
          </div>
        ) : null}

        {!isUser && sources && sources.length > 0 ? (
          <SourceList sources={sources} onShowDocument={onShowDocument} />
        ) : null}

        {!isUser && (
          <div className="opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
            <CopyButton content={content} />
          </div>
        )}
      </div>
    </motion.div>
  );
}
