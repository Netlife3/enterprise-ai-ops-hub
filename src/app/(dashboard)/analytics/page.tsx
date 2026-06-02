"use client";

import { useState, useEffect } from "react";
import { BarChart3, TrendingUp, MessageSquareText, FileCheck, Lightbulb, FileText, Zap, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface StatsData { total_conversations: number; total_contents: number; total_campaigns: number; total_reports: number; total_tokens: number; avg_tokens_per_day: number; }

// Simple bar chart component
function SimpleBar({ value, max, label, color }: { value: number; max: number; label: string; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs"><span>{label}</span><span className="tabular-nums font-medium">{value}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"><div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/v1/analytics");
        if (res.ok) { const { data } = await res.json(); setStats(data); }
      } catch {} finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;

  const s = stats || { total_conversations: 0, total_contents: 0, total_campaigns: 0, total_reports: 0, total_tokens: 0, avg_tokens_per_day: 0 };

  const maxVal = Math.max(s.total_conversations, s.total_contents, s.total_campaigns, s.total_reports, 1);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-1"><h2 className="text-2xl font-bold tracking-tight">数据分析</h2><p className="text-sm text-muted-foreground">运营数据可视化与分析洞察</p></div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "总对话", value: s.total_conversations, icon: MessageSquareText, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/30" },
          { label: "生成内容", value: s.total_contents, icon: FileCheck, color: "text-violet-600 bg-violet-50 dark:bg-violet-950/30" },
          { label: "活动方案", value: s.total_campaigns, icon: Lightbulb, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/30" },
          { label: "周报", value: s.total_reports, icon: FileText, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30" },
        ].map((kpi) => (
          <Card key={kpi.label} className="border-zinc-200/60 dark:border-zinc-800/60">
            <CardContent className="flex items-center gap-4 p-5">
              <div className={`flex size-10 items-center justify-center rounded-xl ${kpi.color}`}><kpi.icon className="size-5" /></div>
              <div><p className="text-xs text-muted-foreground">{kpi.label}</p><p className="text-2xl font-bold tabular-nums">{kpi.value}</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><BarChart3 className="size-4" />各模块产出分布</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <SimpleBar value={s.total_conversations} max={maxVal} label="AI 对话" color="bg-blue-500" />
            <SimpleBar value={s.total_contents} max={maxVal} label="内容生成" color="bg-violet-500" />
            <SimpleBar value={s.total_campaigns} max={maxVal} label="活动策划" color="bg-amber-500" />
            <SimpleBar value={s.total_reports} max={maxVal} label="周报" color="bg-emerald-500" />
          </CardContent>
        </Card>

        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><Zap className="size-4" />Token 用量</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4 py-8">
            <div className="text-center">
              <p className="text-4xl font-bold tabular-nums">{(s.total_tokens / 1000).toFixed(1)}K</p>
              <p className="text-sm text-muted-foreground">累计 Token 消耗</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums">{s.avg_tokens_per_day.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">日均 Token</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Insight placeholder */}
      <Card className="border-dashed border-zinc-300 bg-transparent dark:border-zinc-700">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <TrendingUp className="size-8 text-zinc-400" />
          <p className="text-sm text-muted-foreground">AI 数据分析与洞察即将上线</p>
          <p className="text-xs text-muted-foreground">未来将支持自动数据趋势分析、异常检测和自然语言查询</p>
        </CardContent>
      </Card>
    </div>
  );
}
