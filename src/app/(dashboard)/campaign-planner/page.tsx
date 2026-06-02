"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Sparkles, Loader2, Lightbulb, Target, Calendar, DollarSign,
  Users, Trash2, Clock, Download, Copy, Check, History, ChevronRight,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { key: "promotion", label: "促销活动", icon: DollarSign },
  { key: "holiday", label: "节日活动", icon: Calendar },
  { key: "community", label: "社区互动", icon: Users },
  { key: "product_launch", label: "产品发布", icon: Target },
  { key: "other", label: "其他", icon: Lightbulb },
];

export default function CampaignPlannerPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("promotion");
  const [budget, setBudget] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [goals, setGoals] = useState("");
  const [timelineStart, setTimelineStart] = useState("");
  const [timelineEnd, setTimelineEnd] = useState("");

  const [content, setContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [copied, setCopied] = useState(false);

  const [history, setHistory] = useState<{ id: string; title: string; status: string; created_at: string }[]>([]);
  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/campaign?limit=20");
      if (res.ok) { const { data } = await res.json(); setHistory(data ?? []); }
    } catch {}
  }, []);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  async function handleGenerate() {
    if (!title.trim() || isStreaming) { toast.error("请输入活动名称"); return; }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setContent("");
    setIsStreaming(true);

    try {
      const res = await fetch("/api/v1/campaign/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(), description: description.trim(), category,
          budget: parseInt(budget) || 0, target_audience: targetAudience.trim(),
          goals: goals.trim(), timeline_start: timelineStart, timeline_end: timelineEnd,
        }),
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
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.token) setContent((prev) => prev + data.token);
            if (data.conversation_id) setCurrentPlanId(data.conversation_id);
          } catch {}
        }
      }
      toast.success("方案生成完成");
      loadHistory();
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      toast.error(error instanceof Error ? error.message : "生成失败");
    } finally { setIsStreaming(false); }
  }

  function handleCopy() { navigator.clipboard.writeText(content); setCopied(true); toast.success("已复制"); setTimeout(() => setCopied(false), 2000); }
  async function deleteHistory(id: string) {
    await fetch(`/api/v1/campaign/${id}`, { method: "DELETE" });
    setHistory((p) => p.filter((h) => h.id !== id));
    toast.success("已删除");
  }

  return (
    <div className="flex h-full gap-4">
      {/* Left: Form */}
      <div className="w-[380px] shrink-0 space-y-4 overflow-auto">
        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold flex items-center gap-2"><Lightbulb className="size-4" />活动策划</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">活动名称 *</Label>
              <Input placeholder="如：七夕浪漫之夜" value={title} onChange={(e) => setTitle(e.target.value)} disabled={isStreaming} className="h-9 text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">活动类型</Label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => (
                  <button key={c.key} type="button" onClick={() => setCategory(c.key)} disabled={isStreaming}
                    className={cn("flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                      category === c.key ? "border-zinc-400 bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800" : "border-zinc-200 dark:border-zinc-800",
                      isStreaming && "opacity-50")}>
                    <c.icon className="size-3" />{c.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">需求描述</Label>
              <Textarea placeholder="活动具体需求..." value={description} onChange={(e) => setDescription(e.target.value)} disabled={isStreaming} rows={3} className="resize-none text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label className="text-xs">预算 (¥)</Label><Input type="number" placeholder="5000" value={budget} onChange={(e) => setBudget(e.target.value)} disabled={isStreaming} className="h-9 text-sm" /></div>
              <div className="space-y-1.5"><Label className="text-xs">目标用户</Label><Input placeholder="25-35岁女性" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} disabled={isStreaming} className="h-9 text-sm" /></div>
            </div>
            <div className="space-y-1.5"><Label className="text-xs">活动目标</Label><Input placeholder="如：DAU提升15%" value={goals} onChange={(e) => setGoals(e.target.value)} disabled={isStreaming} className="h-9 text-sm" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label className="text-xs">开始日期</Label><Input type="date" value={timelineStart} onChange={(e) => setTimelineStart(e.target.value)} disabled={isStreaming} className="h-9 text-sm" /></div>
              <div className="space-y-1.5"><Label className="text-xs">结束日期</Label><Input type="date" value={timelineEnd} onChange={(e) => setTimelineEnd(e.target.value)} disabled={isStreaming} className="h-9 text-sm" /></div>
            </div>
            <Button onClick={handleGenerate} disabled={isStreaming || !title.trim()} className="w-full rounded-xl">
              {isStreaming ? <><Loader2 className="size-4 animate-spin" />生成中...</> : <><Sparkles className="size-4" />生成方案</>}
            </Button>
          </CardContent>
        </Card>

        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold flex items-center gap-2"><History className="size-4" />历史方案</CardTitle></CardHeader>
          <CardContent>
            {history.length === 0 ? <p className="py-4 text-center text-xs text-muted-foreground">暂无历史方案</p> : (
              <div className="space-y-1">
                {history.map((h) => (
                  <div key={h.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <span className="flex-1 truncate">{h.title}</span>
                    <Badge variant="outline" className="text-[9px]">{h.status}</Badge>
                    <button onClick={() => deleteHistory(h.id)} className="text-muted-foreground hover:text-red-500"><Trash2 className="size-3" /></button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right: Preview */}
      <div className="flex flex-1 flex-col rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2">
          <Badge variant="secondary" className="text-[10px]">{CATEGORIES.find((c) => c.key === category)?.label}</Badge>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="size-7" disabled={!content || isStreaming} onClick={handleCopy}>{copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}</Button>
          </div>
        </div>
        <ScrollArea className="flex-1">
          {!content && !isStreaming ? (
            <div className="flex flex-col items-center gap-3 py-20 text-center"><Lightbulb className="size-10 text-zinc-300 dark:text-zinc-600" /><p className="text-sm text-muted-foreground">填写活动信息后点击生成方案</p></div>
          ) : (
            <div className="prose prose-sm prose-zinc max-w-none px-8 py-6 dark:prose-invert prose-headings:text-zinc-900 dark:prose-headings:text-zinc-100 prose-table:border-collapse prose-td:border prose-td:border-zinc-200 prose-td:px-3 prose-td:py-1.5 prose-th:border prose-th:border-zinc-200 prose-th:bg-zinc-50 prose-th:px-3 prose-th:py-1.5 dark:prose-td:border-zinc-700 dark:prose-th:border-zinc-700 dark:prose-th:bg-zinc-800">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
              {isStreaming && <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-zinc-400 align-text-bottom" />}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}
