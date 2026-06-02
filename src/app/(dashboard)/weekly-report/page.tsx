"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Sparkles,
  Loader2,
  Download,
  Copy,
  Check,
  Trash2,
  Calendar,
  TrendingUp,
  TrendingDown,
  Plus,
  X,
  History,
  FileText,
  ChevronRight,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ============================================================================
// Types
// ============================================================================

interface DataSource {
  source_name: string;
  metric_name: string;
  metric_value: number;
  metric_unit: string;
  previous_value: number | null;
}

interface ReportSummary {
  id: string;
  title: string;
  week_start: string;
  week_end: string;
  template_id: string;
  status: string;
  created_at: string;
}

const TEMPLATES = [
  { id: "standard", name: "标准周报", desc: "概览 + 指标 + 亮点 + 问题 + 计划" },
  { id: "marketing", name: "营销周报", desc: "渠道数据 + 内容统计 + 活动效果 + 竞品" },
  { id: "community", name: "社区运营周报", desc: "社群数据 + 活跃度 + 话题 + 反馈" },
];

const EMPTY_METRIC: DataSource = {
  source_name: "",
  metric_name: "",
  metric_value: 0,
  metric_unit: "",
  previous_value: null,
};

// ============================================================================
// Weekly Report 页面
// ============================================================================

export default function WeeklyReportPage() {
  // 表单
  const [templateId, setTemplateId] = useState("standard");
  const [dataSources, setDataSources] = useState<DataSource[]>([{ ...EMPTY_METRIC }]);
  const [extraContext, setExtraContext] = useState("");

  // 生成
  const [content, setContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentReportId, setCurrentReportId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // 历史
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  // 导出
  const [copied, setCopied] = useState(false);

  // 加载历史
  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const res = await fetch("/api/v1/weekly-report?limit=20");
      if (res.ok) {
        const { data } = await res.json();
        setReports(data ?? []);
      }
    } catch { /* silent */ } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  // 添加/删除数据源行
  function addDataSource() {
    setDataSources((prev) => [...prev, { ...EMPTY_METRIC }]);
  }
  function removeDataSource(i: number) {
    setDataSources((prev) => prev.filter((_, idx) => idx !== i));
  }
  function updateDataSource(i: number, field: keyof DataSource, value: string | number | null) {
    setDataSources((prev) =>
      prev.map((ds, idx) =>
        idx === i ? { ...ds, [field]: field === "metric_value" || field === "previous_value" ? Number(value) || 0 : value } : ds
      )
    );
  }

  // 生成周报
  async function handleGenerate() {
    const validSources = dataSources.filter((ds) => ds.source_name && ds.metric_name);
    if (validSources.length === 0 && !extraContext.trim()) {
      toast.error("请至少输入一条数据或补充说明");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setContent("");
    setIsStreaming(true);
    setCurrentReportId(null);

    try {
      const res = await fetch("/api/v1/weekly-report/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template_id: templateId,
          data_sources: validSources.map((ds) => ({
            source_name: ds.source_name,
            metric_name: ds.metric_name,
            metric_value: ds.metric_value,
            metric_unit: ds.metric_unit,
            previous_value: ds.previous_value || undefined,
          })),
          extra_context: extraContext.trim() || undefined,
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
          if (line.startsWith("event:") || !line.startsWith("data: ")) continue;
          const dataStr = line.slice(6).trim();
          if (!dataStr) continue;

          try {
            const data = JSON.parse(dataStr);
            if (data.token) setContent((prev) => prev + data.token);
            if (data.conversation_id) setCurrentReportId(data.conversation_id);
            if (data.error) toast.error(data.message || data.error);
          } catch { /* skip */ }
        }
      }

      toast.success("周报生成完成");
      loadReports();
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      toast.error(error instanceof Error ? error.message : "生成失败");
    } finally {
      setIsStreaming(false);
    }
  }

  // 复制
  function handleCopy() {
    navigator.clipboard.writeText(content);
    setCopied(true);
    toast.success("已复制到剪贴板");
    setTimeout(() => setCopied(false), 2000);
  }

  // 下载 Markdown
  function handleDownload() {
    if (!currentReportId) {
      // 本地下载
      const blob = new Blob([content], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "周报.md";
      a.click();
      URL.revokeObjectURL(url);
    } else {
      window.open(`/api/v1/weekly-report/${currentReportId}/export?format=md`, "_blank");
    }
  }

  // 加载历史周报
  async function loadReport(id: string) {
    try {
      const res = await fetch(`/api/v1/weekly-report/${id}`);
      if (res.ok) {
        const { data } = await res.json();
        setContent(data.content);
        setTemplateId(data.template_id || "standard");
        setCurrentReportId(data.id);
        if (data.data_sources?.length) {
          setDataSources(
            data.data_sources.map((ds: DataSource) => ({ ...ds }))
          );
        }
        toast.success("已加载周报");
      }
    } catch {
      toast.error("加载失败");
    }
  }

  async function deleteReport(id: string) {
    try {
      const res = await fetch(`/api/v1/weekly-report/${id}`, { method: "DELETE" });
      if (res.ok) {
        setReports((prev) => prev.filter((r) => r.id !== id));
        if (currentReportId === id) {
          setCurrentReportId(null);
          setContent("");
        }
        toast.success("已删除");
      }
    } catch {
      toast.error("删除失败");
    }
  }

  return (
    <div className="flex h-full gap-4">
      {/* 左侧：输入 */}
      <div className="w-[400px] shrink-0 space-y-4 overflow-auto">
        {/* 模板选择 */}
        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">周报模板</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTemplateId(t.id)}
                disabled={isStreaming}
                className={cn(
                  "w-full rounded-lg border px-3.5 py-3 text-left transition-colors",
                  templateId === t.id
                    ? "border-zinc-400 bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700",
                  isStreaming && "cursor-not-allowed opacity-50"
                )}
              >
                <p className="text-sm font-medium">{t.name}</p>
                <p className="text-[11px] text-muted-foreground">{t.desc}</p>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* 数据源 */}
        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-semibold">数据录入</CardTitle>
            <Button variant="ghost" size="icon" className="size-7" onClick={addDataSource} disabled={isStreaming}>
              <Plus className="size-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {dataSources.map((ds, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-zinc-100 p-3 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">指标 #{i + 1}</span>
                  {dataSources.length > 1 && (
                    <button onClick={() => removeDataSource(i)} className="text-muted-foreground hover:text-red-500">
                      <X className="size-3" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="来源 (如: 公众号)"
                    value={ds.source_name}
                    onChange={(e) => updateDataSource(i, "source_name", e.target.value)}
                    disabled={isStreaming}
                    className="h-7 text-xs"
                  />
                  <Input
                    placeholder="指标 (如: 阅读量)"
                    value={ds.metric_name}
                    onChange={(e) => updateDataSource(i, "metric_name", e.target.value)}
                    disabled={isStreaming}
                    className="h-7 text-xs"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    type="number"
                    placeholder="本周值"
                    value={ds.metric_value || ""}
                    onChange={(e) => updateDataSource(i, "metric_value", e.target.value)}
                    disabled={isStreaming}
                    className="h-7 text-xs"
                  />
                  <Input
                    placeholder="单位"
                    value={ds.metric_unit}
                    onChange={(e) => updateDataSource(i, "metric_unit", e.target.value)}
                    disabled={isStreaming}
                    className="h-7 text-xs"
                  />
                  <Input
                    type="number"
                    placeholder="上周值 (可选)"
                    value={ds.previous_value ?? ""}
                    onChange={(e) => updateDataSource(i, "previous_value", e.target.value || null)}
                    disabled={isStreaming}
                    className="h-7 text-xs"
                  />
                </div>
              </div>
            ))}

            <div className="space-y-1.5">
              <Label className="text-[11px] text-muted-foreground">补充说明</Label>
              <textarea
                placeholder="其他需要包含在周报中的内容..."
                value={extraContext}
                onChange={(e) => setExtraContext(e.target.value)}
                disabled={isStreaming}
                rows={2}
                className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs placeholder:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>
          </CardContent>
        </Card>

        {/* 生成按钮 */}
        <Button onClick={handleGenerate} disabled={isStreaming} className="w-full rounded-xl">
          {isStreaming ? (
            <><Loader2 className="size-4 animate-spin" />生成中...</>
          ) : (
            <><Sparkles className="size-4" />生成周报</>
          )}
        </Button>

        {/* 历史 */}
        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <History className="size-4" />历史周报
            </CardTitle>
          </CardHeader>
          <CardContent>
            {reports.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">暂无历史周报</p>
            ) : (
              <div className="space-y-1">
                {reports.slice(0, 10).map((r) => (
                  <div key={r.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <button onClick={() => loadReport(r.id)} className="flex flex-1 items-center gap-2 text-left min-w-0">
                      <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{r.title}</span>
                    </button>
                    <button onClick={() => deleteReport(r.id)} className="shrink-0 text-muted-foreground hover:text-red-500">
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 右侧：预览 */}
      <div className="flex flex-1 flex-col rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        {/* 操作栏 */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2">
          <Badge variant="secondary" className="text-[10px]">
            {TEMPLATES.find((t) => t.id === templateId)?.name || "周报"}
          </Badge>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="size-7" disabled={!content || isStreaming} onClick={handleCopy}>
              {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
            </Button>
            <Button variant="ghost" size="icon" className="size-7" disabled={!content || isStreaming} onClick={handleDownload}>
              <Download className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* 预览内容 */}
        <ScrollArea className="flex-1">
          {!content && !isStreaming ? (
            <div className="flex flex-col items-center gap-3 py-20 text-center">
              <Calendar className="size-10 text-zinc-300 dark:text-zinc-600" />
              <p className="text-sm text-muted-foreground">输入数据后点击生成</p>
            </div>
          ) : (
            <div className="prose prose-sm prose-zinc max-w-none px-8 py-6 dark:prose-invert prose-headings:text-zinc-900 dark:prose-headings:text-zinc-100 prose-table:border-collapse prose-td:border prose-td:border-zinc-200 prose-td:px-3 prose-td:py-1.5 prose-th:border prose-th:border-zinc-200 prose-th:bg-zinc-50 prose-th:px-3 prose-th:py-1.5 dark:prose-td:border-zinc-700 dark:prose-th:border-zinc-700 dark:prose-th:bg-zinc-800">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content}
              </ReactMarkdown>
              {isStreaming && (
                <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-zinc-400 align-text-bottom" />
              )}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}
