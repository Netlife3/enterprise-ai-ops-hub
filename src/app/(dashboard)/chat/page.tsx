"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { PanelRightOpen, PanelRightClose } from "lucide-react";

import { useChat } from "@/hooks/useChat";
import { ConversationList } from "@/components/chat/ConversationList";
import { ChatMessages } from "@/components/chat/ChatMessages";
import { ChatInput } from "@/components/chat/ChatInput";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// ============================================================================
// Chat 页面 — 对话列表 + 消息区 + 输入框
// ============================================================================

export default function ChatPage() {
  return (
    <Suspense>
      <ChatContent />
    </Suspense>
  );
}

function ChatContent() {
  const searchParams = useSearchParams();
  const initialConvId = searchParams.get("id");

  const {
    conversations,
    conversationsLoading,
    currentConversationId,
    messages,
    isLoading,
    isStreaming,
    switchConversation,
    newConversation,
    sendMessage,
    deleteConversation,
    loadConversations,
    regenerate,
  } = useChat({
    onError: (error) => toast.error(error),
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);

  // 从 dashboard 跳转过来时自动加载指定对话
  useEffect(() => {
    if (initialConvId) {
      switchConversation(initialConvId);
    }
  }, [initialConvId, switchConversation]);

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        newConversation();
      }
    },
    [newConversation]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="flex h-full overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      {/* 对话列表侧栏 */}
      {sidebarOpen && (
        <div className="w-[280px] shrink-0 lg:w-[300px]">
          <ConversationList
            conversations={conversations}
            currentId={currentConversationId}
            isLoading={conversationsLoading}
            onSelect={switchConversation}
            onNew={newConversation}
            onDelete={deleteConversation}
          />
        </div>
      )}

      {/* 主聊天区 */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* 顶部栏 */}
        <div className="flex h-11 items-center justify-between border-b border-zinc-200 px-4 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={() => setSidebarOpen((o) => !o)}
            >
              {sidebarOpen ? (
                <PanelRightClose className="size-4" />
              ) : (
                <PanelRightOpen className="size-4" />
              )}
            </Button>
            <span className="text-xs text-muted-foreground">
              {currentConversationId ? "对话中" : "新对话"}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">
            Ctrl+K 新对话
          </span>
        </div>

        {/* 消息区 */}
        <ChatMessages
          messages={messages}
          isStreaming={isStreaming}
          isLoading={isLoading}
          onRegenerate={() => regenerate()}
        />

        {/* 输入框 */}
        <ChatInput
          onSend={sendMessage}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
}
