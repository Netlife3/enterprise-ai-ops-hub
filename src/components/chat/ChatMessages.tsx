"use client";

import { useEffect, useRef } from "react";
import { Sparkles, User, RefreshCw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import type { ChatMessage } from "@/hooks/useChat";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

// ============================================================================
// ChatMessages — 消息展示区
// ============================================================================

type ChatMessagesProps = {
  messages: ChatMessage[];
  isStreaming: boolean;
  isLoading: boolean;
  onRegenerate?: () => void;
};

export function ChatMessages({
  messages,
  isStreaming,
  isLoading,
  onRegenerate,
}: ChatMessagesProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 空状态
  if (messages.length === 0 && !isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex size-20 items-center justify-center rounded-2xl bg-zinc-100 ring-1 ring-inset ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700">
            <Sparkles className="size-10 text-zinc-400 dark:text-zinc-500" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold tracking-tight">
              AI 运营助手
            </h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              我是你的 AI 运营副驾驶，可以帮助你生成内容、策划活动、回答知识库问题以及更多。
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {[
              "今天有什么运营热点？",
              "帮我写一篇公众号推文",
              "分析上周的运营数据",
              "策划一个社群活动",
            ].map((hint) => (
              <HintChip key={hint} text={hint} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 加载历史消息中
  if (isLoading && messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          加载消息中...
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-6">
        {messages.map((msg, i) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isLast={i === messages.length - 1}
            showRegenerate={
              i === messages.length - 1 &&
              msg.role === "assistant" &&
              !isStreaming &&
              !!onRegenerate &&
              msg.content.length > 0
            }
            onRegenerate={onRegenerate}
          />
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

// ============================================================================
// MessageBubble — 单条消息气泡
// ============================================================================

function MessageBubble({
  message,
  isLast,
  showRegenerate,
  onRegenerate,
}: {
  message: ChatMessage;
  isLast: boolean;
  showRegenerate: boolean;
  onRegenerate?: () => void;
}) {
  const isUser = message.role === "user";
  const isEmpty =
    message.role === "assistant" && !message.content && message.isStreaming;

  return (
    <div
      className={cn(
        "group flex gap-3 py-4",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {/* AI 头像 */}
      {!isUser && (
        <Avatar className="size-8 shrink-0 ring-1 ring-inset ring-zinc-200 dark:ring-zinc-700">
          <AvatarFallback className="bg-zinc-900 text-[11px] text-zinc-100 dark:bg-zinc-100 dark:text-zinc-900">
            AI
          </AvatarFallback>
        </Avatar>
      )}

      <div
        className={cn(
          "min-w-0 max-w-[85%] space-y-2",
          isUser && "flex flex-col items-end"
        )}
      >
        {/* 消息内容 */}
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm leading-relaxed",
            isUser
              ? "bg-zinc-900 text-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
              : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
          )}
        >
          {isEmpty ? (
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:0s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:0.3s]" />
            </span>
          ) : isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm prose-zinc max-w-none dark:prose-invert prose-headings:text-zinc-900 dark:prose-headings:text-zinc-100 prose-a:text-primary prose-code:bg-zinc-200 prose-code:px-1 prose-code:py-0.5 prose-code:rounded dark:prose-code:bg-zinc-700">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
              {message.isStreaming && (
                <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-zinc-400 align-text-bottom" />
              )}
            </div>
          )}
        </div>

        {/* 重新生成按钮 */}
        {showRegenerate && onRegenerate && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7 opacity-0 transition-opacity group-hover:opacity-100"
            onClick={onRegenerate}
          >
            <RefreshCw className="size-3.5" />
          </Button>
        )}
      </div>

      {/* 用户头像 */}
      {isUser && (
        <Avatar className="size-8 shrink-0 ring-1 ring-inset ring-zinc-200 dark:ring-zinc-700">
          <AvatarFallback className="bg-primary text-[11px] text-primary-foreground">
            U
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
}

// ============================================================================
// HintChip — 快捷提示词
// ============================================================================

function HintChip({ text }: { text: string }) {
  return (
    <button className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200">
      {text}
    </button>
  );
}
