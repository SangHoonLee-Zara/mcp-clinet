"use client";

import { useState, useCallback } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  className?: string;
  children?: React.ReactNode;
}

/** 코드 블록에서 언어명 추출 (highlight.js 클래스: "hljs language-xxx") */
function extractLanguage(className?: string): string | null {
  if (!className) return null;
  const match = className.match(/language-(\w+)/);
  return match ? match[1] : null;
}

export function CodeBlock({ className, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const language = extractLanguage(className);

  const handleCopy = useCallback(async () => {
    const text =
      typeof children === "string"
        ? children
        : extractTextFromChildren(children);

    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [children]);

  return (
    <div className="group relative">
      {/* 헤더: 언어 라벨 + 복사 버튼 */}
      <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-border bg-muted/50 px-4 py-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          {language ?? "code"}
        </span>
        <button
          onClick={handleCopy}
          className={cn(
            "flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors",
            "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
          aria-label="코드 복사"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>복사됨</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>복사</span>
            </>
          )}
        </button>
      </div>

      {/* 코드 본문 */}
      <pre className="!mt-0 !rounded-t-none">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

/** 인라인 코드 */
export function InlineCode({ children }: { children?: React.ReactNode }) {
  return (
    <code className="rounded-md bg-muted px-1.5 py-0.5 text-[0.85em] font-mono text-foreground">
      {children}
    </code>
  );
}

/** React children에서 텍스트 추출 */
function extractTextFromChildren(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (!node) return "";
  if (Array.isArray(node)) return node.map(extractTextFromChildren).join("");
  if (typeof node === "object" && "props" in node) {
    return extractTextFromChildren(
      (node as React.ReactElement<{ children?: React.ReactNode }>).props
        .children,
    );
  }
  return "";
}
