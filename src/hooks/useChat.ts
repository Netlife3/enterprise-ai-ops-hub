"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type { ChatRequest, ChatSSEDoneEvent } from "@/types/ai";

// ============================================================================
// Types
// ============================================================================

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
  metadata?: Record<string, unknown>;
}

export interface ConversationSummary {
  id: string;
  title: string;
  conversation_type: string;
  updated_at: string;
  created_at: string;
}

interface UseChatOptions {
  onError?: (error: string) => void;
}

// ============================================================================
// useChat — 核心聊天状态管理 Hook
// ============================================================================

export function useChat(options?: UseChatOptions) {
  // 对话列表
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);

  // 当前对话
  const [currentConversationId, setCurrentConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  // 引用
  const abortControllerRef = useRef<AbortController | null>(null);

  // ---------------------------------------------------------------------------
  // 加载对话列表
  // ---------------------------------------------------------------------------

  const loadConversations = useCallback(async () => {
    setConversationsLoading(true);
    try {
      const res = await fetch("/api/v1/conversations");
      if (res.ok) {
        const { data } = await res.json();
        setConversations(data ?? []);
      }
    } catch {
      // silent
    } finally {
      setConversationsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // ---------------------------------------------------------------------------
  // 切换到指定对话
  // ---------------------------------------------------------------------------

  const switchConversation = useCallback(async (conversationId: string) => {
    setCurrentConversationId(conversationId);
    setMessages([]);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/v1/conversations/${conversationId}`);
      if (res.ok) {
        const { data } = await res.json();
        setMessages(
          (data.messages ?? []).map((m: Record<string, unknown>) => ({
            id: m.id as string,
            role: m.role as "user" | "assistant",
            content: m.content as string,
            metadata: m.metadata as Record<string, unknown>,
          }))
        );
      }
    } catch {
      options?.onError?.("加载对话失败");
    } finally {
      setIsLoading(false);
    }
  }, [options]);

  // ---------------------------------------------------------------------------
  // 新建对话
  // ---------------------------------------------------------------------------

  const newConversation = useCallback(() => {
    setCurrentConversationId(null);
    setMessages([]);
  }, []);

  // ---------------------------------------------------------------------------
  // 发送消息（SSE 流式）
  // ---------------------------------------------------------------------------

  const sendMessage = useCallback(
    async (message: string, contextType: ChatRequest["context_type"] = "chat") => {
      if (!message.trim() || isStreaming) return;

      // 取消之前的请求
      abortControllerRef.current?.abort();
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      // 添加用户消息
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: message,
      };
      setMessages((prev) => [...prev, userMsg]);

      // 添加 AI 占位消息
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: "",
        isStreaming: true,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      setIsStreaming(true);

      try {
        const res = await fetch("/api/v1/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversation_id: currentConversationId ?? undefined,
            message,
            context_type: contextType,
          } satisfies ChatRequest),
          signal: abortController.signal,
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        if (!res.body) {
          throw new Error("No response body");
        }

        // 读取 SSE 流
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let finalConversationId = currentConversationId;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("event: token")) continue; // event line, skip
            if (line.startsWith("event: done")) continue;
            if (line.startsWith("event: error")) continue;

            if (line.startsWith("data: ")) {
              const dataStr = line.slice(6).trim();
              if (!dataStr) continue;

              try {
                const data = JSON.parse(dataStr);

                // Token 事件
                if (data.token != null) {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMsg.id
                        ? { ...m, content: m.content + data.token }
                        : m
                    )
                  );
                }

                // Done 事件
                if (data.conversation_id != null) {
                  finalConversationId = data.conversation_id;
                }

                // Error 事件
                if (data.error) {
                  throw new Error(data.message || data.error);
                }
              } catch (e) {
                if (e instanceof SyntaxError) continue; // 跳过非 JSON 行
                throw e;
              }
            }
          }
        }

        // 标记完成
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id
              ? { ...m, isStreaming: false }
              : m
          )
        );

        // 更新对话列表
        if (finalConversationId && !currentConversationId) {
          setCurrentConversationId(finalConversationId);
        }
        loadConversations();
      } catch (error) {
        if ((error as Error).name === "AbortError") return;

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id
              ? {
                  ...m,
                  content: m.content || "请求失败，请重试",
                  isStreaming: false,
                }
              : m
          )
        );

        options?.onError?.(
          error instanceof Error ? error.message : "发送消息失败"
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [currentConversationId, isStreaming, loadConversations, options]
  );

  // ---------------------------------------------------------------------------
  // 删除对话
  // ---------------------------------------------------------------------------

  const deleteConversation = useCallback(
    async (id: string) => {
      try {
        const res = await fetch("/api/v1/conversations", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: [id] }),
        });

        if (res.ok) {
          if (currentConversationId === id) {
            newConversation();
          }
          loadConversations();
        }
      } catch {
        options?.onError?.("删除对话失败");
      }
    },
    [currentConversationId, loadConversations, newConversation, options]
  );

  // ---------------------------------------------------------------------------
  // 重试/重新生成
  // ---------------------------------------------------------------------------

  const regenerate = useCallback(
    async (contextType?: ChatRequest["context_type"]) => {
      // 找到最后一条用户消息
      const lastUserMsg = [...messages]
        .reverse()
        .find((m) => m.role === "user");
      if (!lastUserMsg) return;

      // 移除最后一条 AI 消息
      setMessages((prev) => prev.filter((m) => m.role !== "assistant"));
      await sendMessage(lastUserMsg.content, contextType);
    },
    [messages, sendMessage]
  );

  // ---------------------------------------------------------------------------
  // 清理
  // ---------------------------------------------------------------------------

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  return {
    // 状态
    conversations,
    conversationsLoading,
    currentConversationId,
    messages,
    isLoading,
    isStreaming,

    // 操作
    loadConversations,
    switchConversation,
    newConversation,
    sendMessage,
    deleteConversation,
    regenerate,
  };
}
