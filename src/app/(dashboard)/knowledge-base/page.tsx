"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  Send,
  Loader2,
  BookOpen,
  FileText,
  Quote,
  ExternalLink,
  PanelRightClose,
  PanelRightOpen,
  Sparkles,
} from "lucide-react";

import { DocUploader } from "@/components/knowledge/DocUploader";
import { DocList, type DocItem } from "@/components/knowledge/DocList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// ============================================================================
// Knowledge Base 页面
// ============================================================================

interface QAMessage {
  id: string;
  question: string;
  answer: string;
  sources: SourceItem[];
  isStreaming: boolean;
}

interface SourceItem {
  doc_id: string;
  chunk_id: string;
  content_preview: string;
  similarity: number;
}

export default function KnowledgeBasePage() {
  // 文档
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<DocItem | null>(null);

  // QA
  const [question, setQuestion] = useState("");
  const [qaHistory, setQaHistory] = useState<QAMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // 布局
  const [docsOpen, setDocsOpen] = useState(true);

  // 加载文档
  const loadDocs = useCallback(async () => {
    setDocsLoading(true);
    try {
      const res = await fetch("/api/v1/knowledge/docs");
      if (res.ok) {
        const { data } = await res.json();
        setDocs(data ?? []);
      }
    } catch {
      // silent
    } finally {
      setDocsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  // 删除文档
  async function handleDeleteDoc(id: string) {
    try {
      const res = await fetch(`/api/v1/knowledge/docs/${id}`, { method: "DELETE" });
      if (res.ok) {
        setDocs((prev) => prev.filter((d) => d.id !== id));
        if (selectedDoc?.id === id) setSelectedDoc(null);
        toast.success("文档已删除");
      }
    } catch {
      toast.error("删除失败");
    }
  }

  // 知识问答（SSE 流式）
  async function handleAsk() {
    if (!question.trim() || isStreaming) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const qaMsg: QAMessage = {
      id: `qa-${Date.now()}`,
      question: question.trim(),
      answer: "",
      sources: [],
      isStreaming: true,
    };
    setQaHistory((prev) => [...prev, qaMsg]);
    setQuestion("");
    setIsStreaming(true);

    try {
      const res = await fetch("/api/v1/knowledge/qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: qaMsg.question, top_k: 5 }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) throw new Error("请求失败");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("event:") || !line.startsWith("data: ")) continue;
          const dataStr = line.slice(6).trim();
          if (!dataStr) continue;

          try {
            const data = JSON.parse(dataStr);
            if (data.token) {
              setQaHistory((prev) =>
                prev.map((m) =>
                  m.id === qaMsg.id ? { ...m, answer: m.answer + data.token } : m
                )
              );
            }
            if (data.error) {
              toast.error(data.message || data.error);
            }
          } catch {
            // skip
          }
        }
      }

      setQaHistory((prev) =>
        prev.map((m) =>
          m.id === qaMsg.id ? { ...m, isStreaming: false } : m
        )
      );
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      setQaHistory((prev) =>
        prev.map((m) =>
          m.id === qaMsg.id
            ? { ...m, answer: "请求失败，请重试", isStreaming: false }
            : m
        )
      );
      toast.error(error instanceof Error ? error.message : "问答失败");
    } finally {
      setIsStreaming(false);
    }
  }

  return (
    <div className="flex h-full gap-4">
      {/* 左侧：文档面板 */}
      <div
        className={cn(
          "flex flex-col rounded-lg border border-zinc-200 bg-white transition-all duration-200 dark:border-zinc-800 dark:bg-zinc-950",
          docsOpen ? "w-[340px] shrink-0" : "w-auto shrink-0"
        )}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
          {docsOpen && (
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <FileText className="size-4" />
              文档库
            </h2>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => setDocsOpen((o) => !o)}
          >
            {docsOpen ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
          </Button>
        </div>

        {docsOpen && (
          <ScrollArea className="flex-1 px-4 py-4">
            <div className="space-y-6">
              <DocUploader onUploaded={loadDocs} />
              <div className="space-y-2">
                <h3 className="text-xs font-medium text-muted-foreground">
                  已上传文档 ({docs.length})
                </h3>
                <DocList
                  docs={docs}
                  isLoading={docsLoading}
                  onDelete={handleDeleteDoc}
                  selectedId={selectedDoc?.id}
                  onSelect={setSelectedDoc}
                />
              </div>
            </div>
          </ScrollArea>
        )}
      </div>

      {/* 右侧：问答区 */}
      <div className="flex flex-1 flex-col rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        {/* QA Header */}
        <div className="border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <BookOpen className="size-4" />
            知识库问答
          </h2>
        </div>

        {/* QA Messages */}
        <ScrollArea className="flex-1">
          {qaHistory.length === 0 ? (
            <div className="flex flex-col items-center gap-4 px-4 py-20 text-center">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800">
                <Search className="size-8 text-zinc-400" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">知识库问答</h3>
                <p className="max-w-sm text-sm text-muted-foreground">
                  上传企业文档后，你可以向 AI 提问，AI 将基于文档内容给出准确回答并标注引用来源。
                </p>
              </div>
              {docs.length === 0 && !docsLoading && (
                <p className="text-xs text-muted-foreground">
                  请先上传至少一份文档以开始使用
                </p>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
              {qaHistory.map((qa) => (
                <QAMessageBubble key={qa.id} qa={qa} />
              ))}
              <div ref={(el) => el?.scrollIntoView({ behavior: "smooth" })} />
            </div>
          )}
        </ScrollArea>

        {/* QA Input */}
        <div className="border-t border-zinc-100 px-4 py-3 dark:border-zinc-800">
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleAsk();
                }
              }}
              placeholder="向知识库提问..."
              disabled={isStreaming}
              className="rounded-xl border-zinc-200 bg-zinc-50 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
            <Button
              size="icon"
              onClick={handleAsk}
              disabled={!question.trim() || isStreaming}
              className="size-10 shrink-0 rounded-xl"
            >
              {isStreaming ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// QAMessageBubble — QA 消息气泡
// ============================================================================

function QAMessageBubble({ qa }: { qa: QAMessage }) {
  return (
    <div className="space-y-4">
      {/* 用户问题 */}
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl bg-zinc-900 px-4 py-3 text-sm text-zinc-100 dark:bg-zinc-100 dark:text-zinc-900">
          {qa.question}
        </div>
      </div>

      {/* AI 回答 */}
      <div className="space-y-3">
        <div className="rounded-2xl bg-zinc-100 px-4 py-3 text-sm leading-relaxed dark:bg-zinc-800">
          {!qa.answer && qa.isStreaming ? (
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:0s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:0.3s]" />
            </span>
          ) : (
            <div className="prose prose-sm prose-zinc max-w-none dark:prose-invert">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {qa.answer}
              </ReactMarkdown>
              {qa.isStreaming && (
                <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-zinc-400 align-text-bottom" />
              )}
            </div>
          )}
        </div>

        {/* 引用来源 */}
        {qa.sources.length > 0 && (
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Quote className="size-3" />
              引用来源
            </p>
            <div className="flex flex-wrap gap-2">
              {qa.sources.map((src, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="cursor-pointer text-[10px] max-w-[200px] truncate"
                  title={src.content_preview}
                >
                  [来源 {i + 1}] {(src.similarity * 100).toFixed(0)}%
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
