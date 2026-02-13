"use client";

import { useCallback } from "react";
import { Bot, PanelLeftClose, PanelLeft } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { MessageList } from "@/components/message-list";
import { ChatInput } from "@/components/chat-input";
import { ChatSidebar } from "@/components/chat-sidebar";
import { useChatStore } from "@/hooks/use-chat-store";
import { useChat } from "@/hooks/use-chat";
import type { Message } from "@/lib/types/chat";

export function ChatContainer() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const {
    sessions,
    activeSession,
    activeId,
    createNewChat,
    selectChat,
    deleteChat,
    renameChat,
    updateMessages,
  } = useChatStore();

  // 현재 활성 세션의 메시지 업데이트 래퍼
  const handleUpdateMessages = useCallback(
    (updater: (prev: Message[]) => Message[]) => {
      if (activeId) {
        updateMessages(activeId, updater);
      }
    },
    [activeId, updateMessages],
  );

  const { isLoading, sendMessage, stopGeneration } = useChat({
    messages: activeSession?.messages ?? [],
    updateMessages: handleUpdateMessages,
  });

  return (
    <div className="flex h-full">
      {/* 사이드바 */}
      {sidebarOpen && (
        <ChatSidebar
          sessions={sessions}
          activeId={activeId}
          onSelect={selectChat}
          onNew={createNewChat}
          onDelete={deleteChat}
          onRename={renameChat}
        />
      )}

      {/* 메인 채팅 영역 */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 헤더 */}
        <header className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? "사이드바 닫기" : "사이드바 열기"}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeft className="h-4 w-4" />
              )}
            </Button>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Bot className="h-5 w-5 text-primary-foreground" />
            </div>
            <h1 className="text-lg font-semibold">MCP Chat</h1>
          </div>
        </header>

        <Separator />

        {/* 메시지 목록 - 전체 너비 스크롤 */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <MessageList
            messages={activeSession?.messages ?? []}
            isLoading={isLoading}
            onRetry={(content, failedMessageId) => {
              handleUpdateMessages((prev) =>
                prev.filter((m) => m.id !== failedMessageId),
              );
              sendMessage(content);
            }}
          />
        </div>

        {/* 입력창 */}
        <ChatInput
          onSend={sendMessage}
          onStop={stopGeneration}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
