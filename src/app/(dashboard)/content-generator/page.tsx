"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Sparkles,
  Loader2,
  History,
  PanelRightClose,
  PanelRightOpen,
  Trash2,
  Clock,
  ChevronRight,
} from "lucide-react";

import {
  PlatformSelector,
  ContentResult,
  platforms,
  type ContentPlatform,
} from "@/components/content";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ============================================================================
// Content Generator 页面
// ============================================================================

interface HistoryItem {
  id: string;
  title: string;
  platform: string;
  prompt: string;
  content: string;
  created_at: string;
}

export default function ContentGeneratorPage() {
  // 表单状态
  const [platform, setPlatform] = useState<ContentPlatform | null>(null);
  const [topic, setTopic] = useState("");
  const [wordCount, setWordCount] = useState("");
  const [toneOverride, setToneOverride] = useState("");
  const [referenceMaterial, setReferenceMaterial] = useState("");

  // 生成状态
  const [content, setContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentPlatform, setCurrentPlatform] = useState<string>("");
  const abortRef = useRef<AbortController | null>(null);

  // 历史
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  // 加载历史
  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/v1/content?limit=30");
      if (res.ok) {
        const { data } = await res.json();
        setHistory(data ?? []);
      }
    } catch {
      // silent
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // 生成内容
  async function handleGenerate() {
    if (!topic.trim() || !platform || isStreaming) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setContent("");
    setCurrentPlatform(platform);
    setIsStreaming(true);

    try {
      const body: Record<string, unknown> = {
        topic: topic.trim(),
        platform,
      };
      if (wordCount) body.word_count = parseInt(wordCount);
      if (toneOverride) body.tone_override = toneOverride;
      if (referenceMaterial.trim()) body.reference_material = referenceMaterial.trim();

      const res = await fetch("/api/v1/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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
              setContent((prev) => prev + data.token);
            }
            if (data.error) {
              toast.error(data.message || data.error);
            }
          } catch {
            // skip non-JSON
          }
        }
      }

      toast.success("内容生成完成");
      loadHistory();
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      toast.error(error instanceof Error ? error.message : "生成失败");
    } finally {
      setIsStreaming(false);
    }
  }

  // 重新生成
  function handleRegenerate() {
    handleGenerate();
  }

  // 清除
  function handleClear() {
    abortRef.current?.abort();
    setContent("");
    setCurrentPlatform("");
  }

  // 加载历史内容
  function loadHistoryItem(item: HistoryItem) {
    setPlatform(item.platform as ContentPlatform);
    setTopic(item.prompt);
    setContent(item.content);
    setCurrentPlatform(item.platform);
    setHistoryOpen(false);
    toast.success("已加载历史内容");
  }

  // 删除历史
  async function deleteHistoryItem(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/v1/content/${id}`, { method: "DELETE" });
      if (res.ok) {
        setHistory((prev) => prev.filter((h) => h.id !== id));
        toast.success("已删除");
      }
    } catch {
      toast.error("删除失败");
    }
  }

  // 快捷键
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleGenerate();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [platform, topic, wordCount, toneOverride, referenceMaterial, isStreaming]);

  const platformLabel = platforms.find((p: typeof platforms[number]) => p.key === currentPlatform)?.label || currentPlatform;

  return (
    <div className="flex h-full gap-4">
      {/* 左侧：输入区 + 结果区 */}
      <div className="flex flex-1 flex-col gap-4 min-w-0">
        {/* 输入卡片 */}
        <Card className="shrink-0 border-zinc-200/60 dark:border-zinc-800/60">
          <CardContent className="space-y-4 p-5">
            {/* 平台选择 */}
            <PlatformSelector
              selected={platform}
              onSelect={setPlatform}
              disabled={isStreaming}
            />

            {/* 主题输入 */}
            <div className="space-y-2">
              <Label htmlFor="topic" className="text-xs font-medium text-muted-foreground">
                内容需求
              </Label>
              <Textarea
                id="topic"
                placeholder="描述你想要生成的内容，例如：写一篇关于夏季护肤的公众号推文，包含防晒和补水两个重点..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={isStreaming}
                rows={3}
                className="resize-none rounded-xl border-zinc-200 bg-zinc-50 text-sm placeholder:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>

            {/* 高级选项 */}
            <details className="group">
              <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                高级选项
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="wordCount" className="text-[11px] text-muted-foreground">
                    目标字数
                  </Label>
                  <Input
                    id="wordCount"
                    type="number"
                    placeholder="500"
                    value={wordCount}
                    onChange={(e) => setWordCount(e.target.value)}
                    disabled={isStreaming}
                    className="h-8 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tone" className="text-[11px] text-muted-foreground">
                    语气风格
                  </Label>
                  <select
                    id="tone"
                    value={toneOverride}
                    onChange={(e) => setToneOverride(e.target.value)}
                    disabled={isStreaming}
                    className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <option value="">品牌默认</option>
                    <option value="professional">正式专业</option>
                    <option value="friendly">亲切友好</option>
                    <option value="humorous">幽默风趣</option>
                    <option value="authoritative">权威可信</option>
                    <option value="casual">轻松随意</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reference" className="text-[11px] text-muted-foreground">
                    参考素材
                  </Label>
                  <Input
                    id="reference"
                    placeholder="可选"
                    value={referenceMaterial}
                    onChange={(e) => setReferenceMaterial(e.target.value)}
                    disabled={isStreaming}
                    className="h-8 rounded-lg text-xs"
                  />
                </div>
              </div>
            </details>

            {/* 生成按钮 */}
            <div className="flex items-center gap-3">
              <Button
                onClick={handleGenerate}
                disabled={!topic.trim() || !platform || isStreaming}
                className="rounded-xl"
              >
                {isStreaming ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    生成内容
                  </>
                )}
              </Button>
              {isStreaming && (
                <Button variant="ghost" size="sm" onClick={handleClear} className="text-xs">
                  取消
                </Button>
              )}
              <span className="hidden text-[11px] text-muted-foreground sm:block">
                Ctrl+Enter 快捷生成
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 结果展示 */}
        <div className="flex-1 min-h-0 overflow-auto">
          <ContentResult
            content={content}
            isStreaming={isStreaming}
            platform={currentPlatform}
            platformLabel={platformLabel}
            onRegenerate={content && !isStreaming ? handleRegenerate : undefined}
            onClear={content ? handleClear : undefined}
          />
        </div>
      </div>

      {/* 右侧：历史侧栏 */}
      <div
        className={cn(
          "flex flex-col rounded-lg border border-zinc-200 bg-white transition-all duration-200 dark:border-zinc-800 dark:bg-zinc-950",
          historyOpen ? "w-[300px] shrink-0" : "w-auto shrink-0"
        )}
      >
        {/* 打开/关闭按钮 */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-3 py-2 dark:border-zinc-800">
          {historyOpen && (
            <h3 className="flex items-center gap-2 text-xs font-semibold">
              <History className="size-3.5" />
              生成历史
            </h3>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => setHistoryOpen((o) => !o)}
          >
            {historyOpen ? (
              <PanelRightClose className="size-4" />
            ) : (
              <PanelRightOpen className="size-4" />
            )}
          </Button>
        </div>

        {historyOpen && (
          <ScrollArea className="flex-1">
            {history.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <Clock className="size-6 text-zinc-300 dark:text-zinc-600" />
                <p className="text-xs text-muted-foreground">暂无生成记录</p>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5 p-2">
                {history.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => loadHistoryItem(item)}
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="truncate text-xs font-medium">{item.title}</p>
                      <p className="line-clamp-2 text-[11px] text-muted-foreground">
                        {item.prompt}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                          {item.platform}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDate(item.created_at)}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => deleteHistoryItem(item.id, e)}
                      className="shrink-0 rounded p-1 text-muted-foreground hover:bg-zinc-200 hover:text-red-500 dark:hover:bg-zinc-700"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>
        )}
      </div>
    </div>
  );
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
}
