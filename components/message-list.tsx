"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { MessageCircle, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MessageBubble } from "@/components/message-bubble";
import type { Message } from "@/lib/types/chat";

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  onRetry?: (lastUserContent: string, failedMessageId: string) => void;
}

function isErrorMessage(content: string): boolean {
  return (
    content.startsWith("오류:") ||
    content === "죄송합니다. 오류가 발생했습니다. 다시 시도해 주세요." ||
    content === "응답을 생성하지 못했습니다."
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 px-4">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
        <div className="h-4 w-4" />
      </div>
      <div className="rounded-2xl rounded-bl-md bg-muted px-4 py-3">
        <div className="flex gap-1">
          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:0ms]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:150ms]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
        <MessageCircle className="h-8 w-8 text-muted-foreground" />
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-foreground">
          대화를 시작해 보세요
        </h3>
        <p className="max-w-sm text-sm text-muted-foreground">
          아래 입력창에 메시지를 입력하면 AI와 대화할 수 있습니다.
        </p>
      </div>
    </div>
  );
}

const SCROLL_THRESHOLD = 80;

export function MessageList({
  messages,
  isLoading,
  onRetry,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const checkScrollPosition = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const isNearBottom =
      scrollHeight - scrollTop - clientHeight < SCROLL_THRESHOLD;
    setShowScrollButton(!isNearBottom);
  }, []);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // 새 메시지 추가 시 자동 스크롤
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // 스크롤 위치 감지
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    checkScrollPosition();
    el.addEventListener("scroll", checkScrollPosition);
    return () => el.removeEventListener("scroll", checkScrollPosition);
  }, [checkScrollPosition, messages, isLoading]);

  if (messages.length === 0 && !isLoading) {
    return <EmptyState />;
  }

  return (
    <div
      ref={containerRef}
      className="relative flex-1 overflow-y-auto w-full"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-4">
        {messages.map((message, index) => {
          const prevMessage = messages[index - 1];
          const isError =
            message.role === "assistant" && isErrorMessage(message.content);
          const onRetryClick =
            isError &&
            onRetry &&
            prevMessage?.role === "user"
              ? () => onRetry(prevMessage.content, message.id)
              : undefined;

          return (
            <MessageBubble
              key={message.id}
              message={message}
              onRetry={onRetryClick}
            />
          );
        })}
        {isLoading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* 플로팅 스크롤 버튼 - 스크롤 시에도 화면 하단에 고정 */}
      {showScrollButton && (
        <div className="sticky bottom-4 flex justify-end px-4 pb-4">
          <Button
            size="icon"
            className="h-10 w-10 rounded-full shadow-lg"
            onClick={scrollToBottom}
            aria-label="맨 아래로"
          >
            <ChevronDown className="h-5 w-5" />
          </Button>
        </div>
      )}
    </div>
  );
}
