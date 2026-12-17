'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileUpload } from '@/components/documents/file-upload';
import { DocumentList } from '@/components/documents/document-list';
import { FlashcardSection } from '@/components/flashcards/flashcard-section';
import { Flashcard } from '@/components/flashcards/flashcard-item';
import { Toaster } from '@/components/ui/toaster';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase/client';
import { ChatContainer, type NotesState } from '@/components/chat/chat-container';
import { ChatInput, type ChatInputHandle } from '@/components/chat/chat-input';
import { RateLimitTimer } from '@/components/chat/rate-limit-timer';
import type { MessageProps, MessageSource } from '@/components/chat/message';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Logo } from '@/components/branding/logo';
import { FileText, Layers, LayoutGrid, MessageCircle, User as UserIcon, LogOut, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { User } from '@supabase/supabase-js';
import {
  buildLoginHref,
  canUseWorkspace,
  EMAIL_VERIFICATION_REQUIRED_ERROR_CODE,
  type WorkspaceAccessState,
} from '@/lib/auth/access';
import { WorkspaceAccessBanner, WorkspaceAccessDialog } from '@/components/auth/access-gate';
import { DesktopOnlyGate } from '@/components/layout/desktop-only-gate';
import { AnimatedBackground } from '@/components/ui/animated-background';

interface Document {
  id: string;
  filename: string;
  display_name: string | null;
  embedding_status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
}

interface ClassContentProps {
  classId: string | null;
  className?: string;
  initialDocuments: Document[];
  user: User | null;
  workspaceState: WorkspaceAccessState;
  workspacePath: string;
}

interface RateLimitState {
  retryAfter: number;
  provider: string;
}

type BlockedAction = 'chat' | 'upload' | 'flashcards' | 'clear-chat';

function buildCallbackUrl(nextPath: string) {
  const confirmUrl = new URL('/auth/confirm', window.location.origin);
  confirmUrl.searchParams.set('next', nextPath);
  return confirmUrl.toString();
}

export function ClassContent({
  classId,
  className,
  initialDocuments,
  user,
  workspaceState,
  workspacePath,
}: ClassContentProps) {
  const router = useRouter();
  const { toast } = useToast();
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;
  const chatInputRef = useRef<ChatInputHandle>(null);
  const loginHref = buildLoginHref(workspacePath);
  const signupHref = buildLoginHref(workspacePath, 'signup');
  const workspaceEnabled = canUseWorkspace(workspaceState);
  const isReadOnly = !workspaceEnabled;

  const [messages, setMessages] = useState<MessageProps[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [isLoading, setIsLoading] = useState(false);
  const [isClearingChat, setIsClearingChat] = useState(false);
  const [rateLimit, setRateLimit] = useState<RateLimitState | null>(null);
  const [activeTab, setActiveTab] = useState<'documents' | 'flashcards'>('documents');
  // Below the lg breakpoint only one pane shows at a time, picked from the bottom bar.
  const [mobilePane, setMobilePane] = useState<'panel' | 'chat'>('chat');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [highlightedDocId, setHighlightedDocId] = useState<string | null>(null);
  const [blockedAction, setBlockedAction] = useState<BlockedAction | null>(null);
  const [isResendingVerification, setIsResendingVerification] = useState(false);

  useEffect(() => {
    setDocuments(initialDocuments);
  }, [initialDocuments]);

  const refreshDocuments = useCallback(async () => {
    if (!classId || !user) return;

    const { data, error } = await supabase
      .from('documents')
      .select('id, filename, display_name, embedding_status, created_at')
      .eq('class_id', classId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching documents:', error);
      return;
    }

    setDocuments(data || []);
  }, [classId, supabase, user]);

  useEffect(() => {
    if (!classId || !user) return;

    let cancelled = false;

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('class_id', classId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching messages:', error);
        return;
      }

      if (!cancelled && data) {
        setMessages(
          data.map((msg: { role: string; content: string; sources?: MessageSource[] | null }) => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content,
            sources: Array.isArray(msg.sources) ? msg.sources : undefined,
          }))
        );
      }
    };

    const fetchFlashcards = async () => {
      const { data, error } = await supabase
        .from('flashcards')
        .select('*')
        .eq('class_id', classId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching flashcards:', error);
        return;
      }

      if (!cancelled && data) {
        setFlashcards(data);
      }
    };

    void fetchMessages();
    void fetchFlashcards();

    return () => {
      cancelled = true;
    };
  }, [classId, supabase, user]);

  const handleUploadComplete = () => {
    void refreshDocuments();
    router.refresh();
  };

  useEffect(() => {
    if (!classId || !user) return;

    const hasPending = documents.some(
      (doc) => doc.embedding_status === 'pending' || doc.embedding_status === 'processing'
    );

    if (!hasPending) return;

    const intervalId = setInterval(() => {
      void refreshDocuments();
    }, 5000);

    return () => clearInterval(intervalId);
  }, [classId, documents, refreshDocuments, user]);

  const openBlockedPrompt = useCallback((action: BlockedAction) => {
    setBlockedAction(action);
  }, []);

  const handleResendVerification = useCallback(async () => {
    if (!user?.email) return;

    setIsResendingVerification(true);

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: user.email,
        options: {
          emailRedirectTo: buildCallbackUrl(workspacePath),
        },
      });

      if (error) {
        throw error;
      }

      toast({
        title: 'Verification email resent',
        description: `A fresh confirmation link is on its way to ${user.email}.`,
      });
    } catch (error) {
      toast({
        title: 'Could not resend email',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsResendingVerification(false);
    }
  }, [supabase, toast, user?.email, workspacePath]);

  /** Marks the latest copy of a user message as not sent, keeping its text for a retry. */
  const markFailed = (content: string, error: string) => {
    setMessages((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i >= 0; i -= 1) {
        if (next[i].role === 'user' && next[i].content === content && next[i].status !== 'failed') {
          next[i] = { ...next[i], status: 'failed', error };
          break;
        }
      }
      return next;
    });
  };

  const handleSendMessage = async (content: string) => {
    if (!workspaceEnabled) {
      openBlockedPrompt('chat');
      return;
    }

    if (!classId || isClearingChat || isLoading) return;

    const userMessage: MessageProps = { role: 'user', content };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ class_id: classId, message: content }),
      });

      let data: Record<string, unknown> = {};
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          data = await response.json();
        } catch (error) {
          console.error('Failed to parse chat response JSON:', error);
          markFailed(content, 'The server sent back something unreadable.');
          return;
        }
      }

      if (!response.ok) {
        if (response.status === 429) {
          const header = Number.parseInt(response.headers.get('Retry-After') ?? '', 10);
          const retryAfter =
            typeof data.retry_after === 'number' ? data.retry_after : Number.isFinite(header) ? header : 60;
          const provider = typeof data.provider === 'string' ? data.provider : 'do-gradient';
          // The timer under the chat says how long to wait; the message just shows it didn't go.
          setRateLimit({ retryAfter, provider });
          markFailed(content, 'Too many questions in a row.');
        } else if (response.status === 401) {
          markFailed(content, 'Your session ended.');
          toast({
            title: 'Session expired',
            description: 'Sign in again to keep chatting. Your question is kept here.',
            variant: 'destructive',
          });
          router.push(loginHref);
        } else if (
          response.status === 403 &&
          data.code === EMAIL_VERIFICATION_REQUIRED_ERROR_CODE
        ) {
          markFailed(content, 'Verify your email first.');
          openBlockedPrompt('chat');
        } else if (response.status === 503) {
          markFailed(content, "The assistant isn't available right now.");
        } else {
          markFailed(content, 'Something went wrong on the server.');
        }
        return;
      }

      const assistantContent = typeof data.content === 'string' ? data.content : '';
      const sources = Array.isArray(data.sources) ? (data.sources as MessageProps['sources']) : [];
      const assistantMessage: MessageProps = { role: 'assistant', content: assistantContent, sources };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      markFailed(content, "Couldn't reach Studium. Check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetry = (index: number) => {
    const failed = messages[index];
    if (!failed || failed.status !== 'failed' || isLoading || rateLimit) return;
    setMessages((prev) => prev.filter((_, i) => i !== index));
    void handleSendMessage(failed.content);
  };

  const handleShowDocument = (documentId: string) => {
    setActiveTab('documents');
    setMobilePane('panel');
    setHighlightedDocId(documentId);
    window.setTimeout(() => setHighlightedDocId((id) => (id === documentId ? null : id)), 2400);
  };

  const handleClearChat = async () => {
    if (!workspaceEnabled) {
      openBlockedPrompt('clear-chat');
      return;
    }

    if (!classId || isLoading || isClearingChat || messages.length === 0) return;

    setIsClearingChat(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ class_id: classId }),
      });

      let data: Record<string, unknown> = {};
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await response.json();
      }

      if (!response.ok) {
        if (response.status === 401) {
          toast({
            title: 'Session expired',
            description: 'Please sign in again to continue chatting.',
            variant: 'destructive',
          });
          router.push(loginHref);
          return;
        }

        if (response.status === 403 && data.code === EMAIL_VERIFICATION_REQUIRED_ERROR_CODE) {
          openBlockedPrompt('clear-chat');
          return;
        }

        const serverError = typeof data.error === 'string' ? data.error : null;
        throw new Error(serverError || 'Failed to clear chat history.');
      }

      setMessages([]);
      setRateLimit(null);
      toast({
        title: 'Chat cleared',
        description: 'This chat context has been reset.',
      });
    } catch (error) {
      console.error('Error clearing chat:', error);
      toast({
        title: 'Failed to clear chat',
        description: error instanceof Error ? error.message : 'An error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsClearingChat(false);
    }
  };

  const handleRateLimitComplete = () => {
    setRateLimit(null);
    requestAnimationFrame(() => chatInputRef.current?.focus());
  };

  const handleSignOut = async () => {
    if (!user) {
      router.push(loginHref);
      return;
    }

    const { error } = await supabase.auth.signOut({ scope: 'global' });

    if (error) {
      toast({
        title: 'Error signing out',
        description: error.message,
        variant: 'destructive',
      });
      return;
    }

    router.push('/login');
  };

  const readyCount = documents.filter((doc) => doc.embedding_status === 'completed').length;
  const notesState: NotesState =
    readyCount > 0
      ? 'ready'
      : documents.some((doc) => doc.embedding_status === 'pending' || doc.embedding_status === 'processing')
        ? 'processing'
        : 'none';

  return (
    <DesktopOnlyGate>
      <>
        <div className="flex h-svh min-h-[640px] flex-col bg-warm-100">
          <header className="relative z-20 flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-warm-900 px-4 text-white sm:px-6">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                aria-label="Back to Studium home"
                className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-warm-900"
              >
                <Logo size="sm" theme="inverse" />
              </Link>
            </div>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account"
                    className="relative h-10 w-10 cursor-pointer overflow-hidden rounded-full border border-white/20 bg-white/10 transition-colors duration-200 hover:border-white/40 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-warm-900"
                  >
                    {user.user_metadata?.avatar_url ? (
                      <Image
                        src={user.user_metadata.avatar_url}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="40px"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-white/10 text-white/75">
                        <UserIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="truncate font-normal text-warm-500">
                    {user.email ?? 'Signed in'}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard" className="cursor-pointer">
                      <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                      All classes
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void handleSignOut()} className="cursor-pointer">
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="inverse"
                  size="sm"
                  onClick={() => router.push(loginHref)}
                >
                  Sign in
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="focus-visible:ring-white focus-visible:ring-offset-warm-900"
                  onClick={() => router.push(signupHref)}
                >
                  Create account
                </Button>
              </div>
            )}
          </header>

          {workspaceState !== 'verified' ? (
            <WorkspaceAccessBanner
              state={workspaceState}
              email={user?.email}
              isResendingVerification={isResendingVerification}
              onResendVerification={handleResendVerification}
              onRefresh={() => router.refresh()}
            />
          ) : null}

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row lg:gap-3 lg:p-3">
            <aside
              className={`relative z-10 min-h-0 w-full flex-1 flex-col bg-card lg:flex lg:w-[22rem] lg:flex-none lg:rounded-2xl lg:border lg:shadow-panel ${
                mobilePane === 'panel' ? 'flex' : 'hidden'
              }`}
            >
              <div
                role="tablist"
                aria-label="Workspace panels"
                className="hidden grid-cols-2 gap-1 border-b border-border bg-warm-50 p-1.5 lg:grid lg:rounded-t-2xl"
              >
                <AnimatedBackground
                  value={activeTab}
                  onValueChange={(value) => setActiveTab(value as 'documents' | 'flashcards')}
                  className="rounded-lg bg-white shadow-raised ring-1 ring-border"
                >
                  {[
                    { id: 'documents', label: 'Documents', icon: FileText },
                    { id: 'flashcards', label: 'Flashcards', icon: Layers },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      data-id={tab.id}
                      id={`workspace-tab-${tab.id}`}
                      aria-controls="workspace-panel"
                      type="button"
                      className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:text-primary"
                    >
                      <tab.icon className="h-4 w-4" aria-hidden="true" />
                      {tab.label}
                      {tab.id === 'flashcards' && flashcards.length > 0 ? (
                        <span className="rounded-full bg-secondary px-1.5 py-0.5 text-xs tabular-nums text-secondary-foreground">
                          {flashcards.length}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </AnimatedBackground>
              </div>

              <div
                id="workspace-panel"
                role="tabpanel"
                aria-labelledby={`workspace-tab-${activeTab}`}
                className="flex-1 overflow-y-auto p-4 lg:p-5"
              >
                {activeTab === 'documents' ? (
                  <div className="space-y-4">
                    <FileUpload
                      classId={classId}
                      onUploadComplete={handleUploadComplete}
                      workspaceState={workspaceState}
                      onBlockedAction={() => openBlockedPrompt('upload')}
                    />
                    <DocumentList
                      documents={documents}
                      onDocumentsDeleted={() => void refreshDocuments()}
                      isReadOnly={isReadOnly}
                      highlightedId={highlightedDocId}
                    />
                  </div>
                ) : (
                  <FlashcardSection
                    classId={classId}
                    flashcards={flashcards}
                    onFlashcardsChange={setFlashcards}
                    hasDocuments={documents.some((doc) => doc.embedding_status === 'completed')}
                    workspaceState={workspaceState}
                    onBlockedAction={() => openBlockedPrompt('flashcards')}
                  />
                )}
              </div>
            </aside>

            <main
              id="main-content"
              className={`min-h-0 flex-1 flex-col overflow-hidden bg-white lg:flex lg:rounded-2xl lg:border lg:border-border lg:shadow-panel ${
                mobilePane === 'chat' ? 'flex' : 'hidden'
              }`}
              tabIndex={-1}
            >
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-white px-4 sm:px-5 lg:rounded-t-2xl">
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="h-5 w-5 text-primary" aria-hidden="true" />
                  <div>
                    <h1 className="line-clamp-1 font-sans text-sm font-semibold tracking-normal text-foreground">
                      {className || 'Study assistant'}
                    </h1>
                    <span className="block text-xs text-muted-foreground">
                      {readyCount === 1 ? 'Answers from 1 document' : `Answers from ${readyCount} documents`}
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 gap-1.5 px-2.5 text-xs text-warm-600"
                  onClick={() => (workspaceEnabled ? setConfirmClearOpen(true) : openBlockedPrompt('clear-chat'))}
                  disabled={
                    workspaceEnabled ? isLoading || isClearingChat || messages.length === 0 : false
                  }
                >
                  <Trash2 aria-hidden="true" />
                  {isClearingChat ? 'Clearing…' : 'Clear chat'}
                </Button>
              </div>

              <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-warm-50">
                <ChatContainer
                  messages={messages}
                  isLoading={isLoading}
                  notesState={notesState}
                  onSuggest={(prompt) => chatInputRef.current?.fill(prompt)}
                  onRetry={handleRetry}
                  onShowDocument={handleShowDocument}
                />

                <div className="shrink-0 border-t border-border bg-white p-3 sm:p-4">
                  {rateLimit ? (
                    <RateLimitTimer
                      retryAfter={rateLimit.retryAfter}
                      onComplete={handleRateLimitComplete}
                    />
                  ) : (
                    <ChatInput
                      ref={chatInputRef}
                      onSend={handleSendMessage}
                      isLoading={isLoading || isClearingChat}
                      workspaceState={workspaceState}
                      onBlockedAction={() => openBlockedPrompt('chat')}
                      placeholder={
                        workspaceState === 'guest'
                          ? 'Sign in to ask about your notes…'
                          : workspaceState === 'unverified'
                            ? 'Verify your email to unlock chat…'
                            : documents.length === 0
                              ? 'Upload documents to start chatting…'
                              : 'Ask something about your notes…'
                      }
                    />
                  )}
                </div>
              </div>
            </main>
          </div>

          <nav
            aria-label="Workspace views"
            className="grid shrink-0 grid-cols-3 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            {[
              { id: 'documents', label: 'Documents', icon: FileText, count: documents.length },
              { id: 'flashcards', label: 'Flashcards', icon: Layers, count: flashcards.length },
              { id: 'chat', label: 'Chat', icon: MessageCircle, count: 0 },
            ].map((view) => {
              const isActive =
                view.id === 'chat'
                  ? mobilePane === 'chat'
                  : mobilePane === 'panel' && activeTab === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    if (view.id === 'chat') {
                      setMobilePane('chat');
                    } else {
                      setActiveTab(view.id as 'documents' | 'flashcards');
                      setMobilePane('panel');
                    }
                  }}
                  className={`relative flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                    isActive ? 'text-primary' : 'text-warm-500 hover:text-warm-800'
                  }`}
                >
                  {isActive ? (
                    <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-primary" aria-hidden="true" />
                  ) : null}
                  <span className="relative">
                    <view.icon className="h-5 w-5" aria-hidden="true" />
                    {view.count > 0 ? (
                      <span className="absolute -right-3 -top-1.5 rounded-full bg-secondary px-1 text-[10px] leading-4 tabular-nums text-secondary-foreground">
                        {view.count}
                      </span>
                    ) : null}
                  </span>
                  {view.label}
                </button>
              );
            })}
          </nav>
        </div>

        {workspaceState !== 'verified' ? (
          <WorkspaceAccessDialog
            state={workspaceState}
            action={blockedAction}
            email={user?.email}
            nextPath={workspacePath}
            open={blockedAction !== null}
            onOpenChange={(open) => {
              if (!open) {
                setBlockedAction(null);
              }
            }}
            isResendingVerification={isResendingVerification}
            onResendVerification={handleResendVerification}
          />
        ) : null}

        <AlertDialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-warm-800">Clear this chat?</AlertDialogTitle>
              <AlertDialogDescription className="text-warm-600">
                The questions and answers in this class are deleted. Your documents and flashcards stay.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep chat</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={() => void handleClearChat()}
              >
                Clear chat
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Toaster />
      </>
    </DesktopOnlyGate>
  );
}
