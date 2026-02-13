"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  MessageSquarePlus,
  Trash2,
  MessageCircle,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import type { ChatSession } from "@/lib/types/chat";

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
}

function formatDate(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return "오늘";
  if (days === 1) return "어제";
  if (days < 7) return `${days}일 전`;
  return date.toLocaleDateString("ko-KR", {
    month: "short",
    day: "numeric",
  });
}

// --- 인라인 편집 컴포넌트 ---

interface EditableTitleProps {
  title: string;
  isEditing: boolean;
  onStartEdit: () => void;
  onConfirm: (newTitle: string) => void;
  onCancel: () => void;
}

function EditableTitle({
  title,
  isEditing,
  onStartEdit,
  onConfirm,
  onCancel,
}: EditableTitleProps) {
  if (!isEditing) {
    return (
      <span
        className="truncate font-medium"
        onDoubleClick={(e) => {
          e.stopPropagation();
          onStartEdit();
        }}
      >
        {title}
      </span>
    );
  }

  return (
    <TitleInput
      initialValue={title}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}

/** 편집 모드 전용 입력 컴포넌트 (마운트 시 자동 포커스) */
function TitleInput({
  initialValue,
  onConfirm,
  onCancel,
}: {
  initialValue: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleConfirm = useCallback(() => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== initialValue) {
      onConfirm(trimmed);
    } else {
      onCancel();
    }
  }, [draft, initialValue, onConfirm, onCancel]);

  return (
    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleConfirm();
          if (e.key === "Escape") onCancel();
        }}
        onBlur={handleConfirm}
        className="min-w-0 flex-1 rounded border border-input bg-background px-1.5 py-0.5 text-sm font-medium outline-none focus:ring-1 focus:ring-ring"
        maxLength={50}
      />
      <button
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleConfirm}
        className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground"
        aria-label="확인"
      >
        <Check className="h-3 w-3" />
      </button>
      <button
        onMouseDown={(e) => e.preventDefault()}
        onClick={onCancel}
        className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-destructive"
        aria-label="취소"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

// --- 사이드바 ---

export function ChatSidebar({
  sessions,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onRename,
}: ChatSidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r bg-muted/30">
      {/* 헤더 */}
      <div className="flex items-center justify-between px-3 py-3">
        <h2 className="text-sm font-semibold text-foreground">채팅 히스토리</h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onNew}
          aria-label="새 대화"
        >
          <MessageSquarePlus className="h-4 w-4" />
        </Button>
      </div>

      <Separator />

      {/* 채팅 목록 */}
      <nav className="flex-1 overflow-y-auto px-2 py-2">
        {sessions.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            대화가 없습니다
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {sessions.map((session) => (
              <li key={session.id}>
                <button
                  onClick={() => onSelect(session.id)}
                  className={cn(
                    "group flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    session.id === activeId
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <EditableTitle
                      title={session.title}
                      isEditing={editingId === session.id}
                      onStartEdit={() => setEditingId(session.id)}
                      onConfirm={(newTitle) => {
                        onRename(session.id, newTitle);
                        setEditingId(null);
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      {formatDate(session.updatedAt)}
                      {session.messages.length > 0 &&
                        ` · ${session.messages.length}개 메시지`}
                    </span>
                  </div>
                  {/* 액션 버튼 (편집 중이 아닐 때만) */}
                  {editingId !== session.id && (
                    <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(session.id);
                        }}
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label="이름 변경"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSessionToDelete(session.id);
                          setDeleteDialogOpen(true);
                        }}
                        className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label="대화 삭제"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      {/* 삭제 확인 다이얼로그 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>대화 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 대화를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (sessionToDelete) {
                  onDelete(sessionToDelete);
                  setSessionToDelete(null);
                }
                setDeleteDialogOpen(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  );
}
