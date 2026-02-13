"use client";

import { useState, useCallback, useRef } from "react";
import type { Message } from "@/lib/types/chat";

interface UseChatOptions {
  messages: Message[];
  updateMessages: (updater: (prev: Message[]) => Message[]) => void;
}

function createMessage(role: Message["role"], content: string): Message {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    createdAt: new Date(),
  };
}

export function useChat({ messages, updateMessages }: UseChatOptions) {
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || isLoading) return;

      setIsLoading(true);

      const userMessage = createMessage("user", trimmed);
      const assistantMessage = createMessage("assistant", "");

      updateMessages((prev) => [...prev, userMessage, assistantMessage]);

      abortRef.current = new AbortController();
      const { signal } = abortRef.current;

      // API 페이로드 구성
      const payload = [
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: userMessage.role, content: userMessage.content },
      ];

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: payload }),
          signal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          const errorText =
            errorData?.error ?? `서버 오류 (${response.status})`;
          updateMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessage.id
                ? { ...m, content: `오류: ${errorText}` }
                : m,
            ),
          );
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("응답 스트림을 읽을 수 없습니다.");

        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          accumulated += chunk;

          const currentText = accumulated;
          updateMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessage.id
                ? { ...m, content: currentText }
                : m,
            ),
          );
        }

        if (!accumulated.trim()) {
          updateMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessage.id
                ? { ...m, content: "응답을 생성하지 못했습니다." }
                : m,
            ),
          );
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          updateMessages((prev) =>
            prev.filter(
              (m) => !(m.id === assistantMessage.id && !m.content),
            ),
          );
          return;
        }
        updateMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessage.id
              ? {
                  ...m,
                  content:
                    "죄송합니다. 오류가 발생했습니다. 다시 시도해 주세요.",
                }
              : m,
          ),
        );
      } finally {
        setIsLoading(false);
        abortRef.current = null;
      }
    },
    [isLoading, messages, updateMessages],
  );

  const stopGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }, []);

  return {
    isLoading,
    sendMessage,
    stopGeneration,
  };
}
