"use client";

import { useState, useRef, useCallback, type KeyboardEvent } from "react";
import { Send, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// ============================================================================
// ChatInput — 聊天输入框
// ============================================================================

type ChatInputProps = {
  onSend: (message: string) => void;
  isStreaming: boolean;
  disabled?: boolean;
};

export function ChatInput({ onSend, isStreaming, disabled }: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 自动调整高度
  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, []);

  function handleSend() {
    const trimmed = value.trim();
    if (!trimmed || isStreaming || disabled) return;
    onSend(trimmed);
    setValue("");
    // 重置高度
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Shift+Enter 换行，Enter 发送
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="border-t border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            adjustHeight();
          }}
          onKeyDown={handleKeyDown}
          placeholder="输入消息... (Shift+Enter 换行, Enter 发送)"
          rows={1}
          disabled={disabled}
          className={cn(
            "min-h-[40px] resize-none rounded-xl border-zinc-200 bg-zinc-50 py-2.5 text-sm placeholder:text-zinc-400 focus-visible:ring-1 dark:border-zinc-700 dark:bg-zinc-900 dark:placeholder:text-zinc-500",
            disabled && "opacity-60"
          )}
        />

        <Button
          size="icon"
          onClick={handleSend}
          disabled={!value.trim() || isStreaming || disabled}
          className="size-10 shrink-0 rounded-xl"
        >
          {isStreaming ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
        </Button>
      </div>

      <p className="mx-auto max-w-3xl pt-1.5 text-center text-[11px] text-muted-foreground">
        AI 可能会产生不准确的信息，请核实重要内容。
      </p>
    </div>
  );
}
