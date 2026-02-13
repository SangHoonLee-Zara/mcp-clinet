"use client";

import { useState, useCallback, useEffect } from "react";
import type {
  ChatSession,
  Message,
  SerializedChatSession,
} from "@/lib/types/chat";

const STORAGE_KEY = "mcp-chat-sessions";
const ACTIVE_KEY = "mcp-chat-active-session";

// --- LocalStorage 유틸 ---

function deserializeSession(raw: SerializedChatSession): ChatSession {
  return {
    ...raw,
    createdAt: new Date(raw.createdAt),
    updatedAt: new Date(raw.updatedAt),
    messages: raw.messages.map((m) => ({
      ...m,
      createdAt: new Date(m.createdAt),
    })),
  };
}

function loadSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SerializedChatSession[];
    return parsed.map(deserializeSession);
  } catch {
    return [];
  }
}

function saveSessions(sessions: ChatSession[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // 용량 초과 등 무시
  }
}

function saveActiveId(id: string | null) {
  if (typeof window === "undefined") return;
  if (id) {
    localStorage.setItem(ACTIVE_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_KEY);
  }
}

/** 첫 유저 메시지에서 제목 생성 (최대 30자) */
function generateTitle(messages: Message[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "새 대화";
  const text = firstUser.content.trim();
  return text.length > 30 ? text.slice(0, 30) + "…" : text;
}

function createSession(): ChatSession {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    title: "새 대화",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

/** 초기 상태 계산 (lazy initializer용) */
function getInitialState(): { sessions: ChatSession[]; activeId: string } {
  let loaded = loadSessions();
  let activeId =
    typeof window !== "undefined"
      ? localStorage.getItem(ACTIVE_KEY)
      : null;

  // 기존 단일 채팅 데이터 마이그레이션
  if (loaded.length === 0) {
    const oldMessages = migrateOldMessages();
    if (oldMessages.length > 0) {
      const session = createSession();
      session.messages = oldMessages;
      session.title = generateTitle(oldMessages);
      session.updatedAt = new Date();
      loaded = [session];
      activeId = session.id;
      if (typeof window !== "undefined") {
        localStorage.removeItem("mcp-chat-messages");
      }
    }
  }

  // 세션이 없으면 빈 세션 하나 생성
  if (loaded.length === 0) {
    const session = createSession();
    loaded = [session];
    activeId = session.id;
  }

  // activeId 유효성 검사
  if (!activeId || !loaded.find((s) => s.id === activeId)) {
    activeId = loaded[0].id;
  }

  return { sessions: loaded, activeId };
}

// 캐시: lazy initializer가 두 번 호출되지 않도록
let _cachedInit: { sessions: ChatSession[]; activeId: string } | null = null;

function getCachedInitialState() {
  if (!_cachedInit) {
    _cachedInit = getInitialState();
  }
  return _cachedInit;
}

// --- Hook ---

export function useChatStore() {
  const [sessions, setSessions] = useState<ChatSession[]>(
    () => getCachedInitialState().sessions,
  );
  const [activeId, setActiveId] = useState<string>(
    () => getCachedInitialState().activeId,
  );

  // 초기화 후 캐시 정리
  useEffect(() => {
    _cachedInit = null;
  }, []);

  // sessions 변경 시 저장
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  // activeId 변경 시 저장
  useEffect(() => {
    saveActiveId(activeId);
  }, [activeId]);

  const activeSession = sessions.find((s) => s.id === activeId) ?? null;

  // 새 채팅 생성
  const createNewChat = useCallback(() => {
    const session = createSession();
    setSessions((prev) => [session, ...prev]);
    setActiveId(session.id);
    return session.id;
  }, []);

  // 채팅 선택
  const selectChat = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  // 채팅 삭제
  const deleteChat = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== id);
        if (filtered.length === 0) {
          const session = createSession();
          setActiveId(session.id);
          return [session];
        }
        if (id === activeId) {
          setActiveId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeId],
  );

  // 특정 세션의 메시지 업데이트
  const updateMessages = useCallback(
    (sessionId: string, updater: (prev: Message[]) => Message[]) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          const newMessages = updater(s.messages);
          return {
            ...s,
            messages: newMessages,
            title:
              s.title === "새 대화" ? generateTitle(newMessages) : s.title,
            updatedAt: new Date(),
          };
        }),
      );
    },
    [],
  );

  // 채팅 이름 변경
  const renameChat = useCallback(
    (id: string, newTitle: string) => {
      const trimmed = newTitle.trim();
      if (!trimmed) return;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, title: trimmed, updatedAt: new Date() } : s,
        ),
      );
    },
    [],
  );

  // 정렬된 세션 목록 (최근 업데이트 순)
  const sortedSessions = [...sessions].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
  );

  return {
    sessions: sortedSessions,
    activeSession,
    activeId,
    createNewChat,
    selectChat,
    deleteChat,
    renameChat,
    updateMessages,
  };
}

// --- 기존 단일 채팅 마이그레이션 ---

function migrateOldMessages(): Message[] {
  try {
    const raw = localStorage.getItem("mcp-chat-messages");
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{
      id: string;
      role: "user" | "assistant";
      content: string;
      createdAt: string;
    }>;
    return parsed.map((m) => ({
      ...m,
      createdAt: new Date(m.createdAt),
    }));
  } catch {
    return [];
  }
}
