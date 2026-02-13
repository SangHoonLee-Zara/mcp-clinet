"use client";

import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import type { Components } from "react-markdown";
import { CodeBlock, InlineCode } from "@/components/code-block";

interface MarkdownRendererProps {
  content: string;
}

const components: Components = {
  // 코드 블록 vs 인라인 코드 분기
  code({ className, children, ...props }) {
    // pre > code 인 경우 (코드 블록) — 부모가 pre인지 확인
    // react-markdown은 코드 블록을 pre > code로 렌더링
    // inline 여부는 className 존재 여부로 판단
    const isBlock = className?.includes("hljs") || className?.includes("language-");

    if (isBlock) {
      return (
        <CodeBlock className={className}>
          {children}
        </CodeBlock>
      );
    }

    return <InlineCode {...props}>{children}</InlineCode>;
  },

  // pre 태그는 CodeBlock이 처리하므로 단순 패스스루
  pre({ children }) {
    return <>{children}</>;
  },

  // 링크: 새 탭에서 열기
  a({ href, children, ...props }) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary underline underline-offset-2 hover:text-primary/80"
        {...props}
      >
        {children}
      </a>
    );
  },
};

export const MarkdownRenderer = memo(function MarkdownRenderer({
  content,
}: MarkdownRendererProps) {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
