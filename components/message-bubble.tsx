"use client";

import { useState, useCallback } from "react";
import { Bot, User, Copy, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import { cn } from "@/lib/utils";
import type { Message } from "@/lib/types/chat";

interface MessageBubbleProps {
  message: Message;
  onRetry?: () => void;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MessageBubble({ message, onRetry }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 복사 실패 시 무시
    }
  }, [message.content]);

  return (
    <div
      className={cn(
        "group flex items-end gap-2 px-4",
        isUser ? "flex-row-reverse" : "flex-row",
      )}
    >
      {/* 아바타 */}
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback
          className={cn(
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground",
          )}
        >
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </AvatarFallback>
      </Avatar>

      {/* 메시지 내용 */}
      <div
        className={cn(
          "flex max-w-[75%] flex-col gap-1",
          isUser ? "items-end" : "items-start",
        )}
      >
        <div
          className={cn(
            "rounded-2xl text-sm leading-relaxed",
            isUser
              ? "rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground"
              : "rounded-bl-md bg-muted px-4 py-2.5 text-foreground",
          )}
        >
          {isUser ? (
            message.content
          ) : (
            <MarkdownRenderer content={message.content} />
          )}
        </div>
        <div className="flex items-center gap-1 px-1">
          <span className="text-[11px] text-muted-foreground">
            {formatTime(message.createdAt)}
          </span>
          {/* 액션 버튼: 복사, 재시도(에러 시) */}
          <div className="flex items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
            {onRetry && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={onRetry}
                aria-label="다시 시도"
              >
                <RotateCcw className="mr-1 h-3 w-3" />
                다시 시도
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={handleCopy}
              aria-label="복사"
            >
              {copied ? (
                <Check className="h-3 w-3 text-green-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
