"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  MessageSquareText,
  PenLine,
  Lightbulb,
  BookOpen,
  FileText,
  TrendingUp,
  Users,
  FileCheck,
  ArrowUpRight,
  Plus,
  Sparkles,
  Clock,
} from "lucide-react";

import { getBrowserClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  Conversation,
  GeneratedContent,
  WeeklyReport,
} from "@/types/database";

// ============================================================================
// Dashboard 首页
// ============================================================================

// 快捷入口配置
const quickActions = [
  {
    label: "AI 对话",
    description: "通用 AI 助手，解答运营问题",
    href: "/chat",
    icon: MessageSquareText,
    color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400",
    gradient: "from-blue-500/10 to-blue-600/5",
  },
  {
    label: "内容生成",
    description: "一键生成多平台运营内容",
    href: "/content-generator",
    icon: PenLine,
    color:
      "bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400",
    gradient: "from-violet-500/10 to-violet-600/5",
  },
  {
    label: "活动策划",
    description: "结构化活动方案策划",
    href: "/campaign-planner",
    icon: Lightbulb,
    color:
      "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    gradient: "from-amber-500/10 to-amber-600/5",
  },
  {
    label: "知识库",
    description: "企业文档管理与智能问答",
    href: "/knowledge-base",
    icon: BookOpen,
    color:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
    gradient: "from-emerald-500/10 to-emerald-600/5",
  },
];

// 概览统计
const statCards = [
  { label: "本周对话", value: "--", icon: MessageSquareText, trend: null },
  { label: "生成内容", value: "--", icon: FileCheck, trend: null },
  { label: "活跃项目", value: "--", icon: TrendingUp, trend: null },
  { label: "团队人数", value: "--", icon: Users, trend: null },
];

export default function DashboardPage() {
  const [recentConversations, setRecentConversations] = useState<Conversation[]>(
    []
  );
  const [recentContents, setRecentContents] = useState<GeneratedContent[]>([]);
  const [recentReports, setRecentReports] = useState<WeeklyReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = getBrowserClient();

        const [convRes, contentRes, reportRes] = await Promise.all([
          supabase
            .from("conversations")
            .select("*")
            .order("updated_at", { ascending: false })
            .limit(5),
          supabase
            .from("generated_contents")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(5),
          supabase
            .from("weekly_reports")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(5),
        ]);

        if (convRes.data) setRecentConversations(convRes.data);
        if (contentRes.data) setRecentContents(contentRes.data);
        if (reportRes.data) setRecentReports(reportRes.data);
      } catch {
        setError("数据加载失败");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);

  // 获取今天的日期问候
  const greeting = getGreeting();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* 欢迎区 */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">
            {greeting} 👋
          </h2>
          <p className="text-sm text-muted-foreground">
            欢迎回到 AI 运营中台，今天需要做什么？
          </p>
        </div>
        <Button asChild>
          <Link href="/chat">
            <Plus className="size-4" />
            新对话
          </Link>
        </Button>
      </div>

      {/* 快捷入口卡片 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((action) => (
          <Link key={action.href} href={action.href} className="group">
            <Card className="relative h-full overflow-hidden border-zinc-200/60 transition-all duration-200 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800/60 dark:hover:border-zinc-700">
              {/* 渐变背景 */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${action.gradient} opacity-0 transition-opacity group-hover:opacity-100`}
              />
              <CardContent className="relative flex flex-col gap-3 p-5">
                <div
                  className={`flex size-10 items-center justify-center rounded-xl ${action.color}`}
                >
                  <action.icon className="size-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold">{action.label}</p>
                    <ArrowUpRight className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {action.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* 概览统计 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card
            key={stat.label}
            className="border-zinc-200/60 dark:border-zinc-800/60"
          >
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                <stat.icon className="size-5 text-zinc-500 dark:text-zinc-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-bold tabular-nums">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 最近动态 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 最近对话 */}
        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <MessageSquareText className="size-4 text-muted-foreground" />
              最近对话
            </CardTitle>
            <Button variant="ghost" size="sm" asChild className="text-xs">
              <Link href="/chat">查看全部</Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : recentConversations.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="暂无对话"
                description="开始你的第一次 AI 对话"
                actionLabel="新对话"
                actionHref="/chat"
              />
            ) : (
              <div className="space-y-1">
                {recentConversations.map((conv) => (
                  <Link
                    key={conv.id}
                    href={`/chat?id=${conv.id}`}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <Clock className="size-4 shrink-0 text-muted-foreground" />
                    <span className="flex-1 truncate">{conv.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatRelativeTime(conv.updated_at)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 最近内容 / 周报 */}
        <Card className="border-zinc-200/60 dark:border-zinc-800/60">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <FileText className="size-4 text-muted-foreground" />
              最近生成
            </CardTitle>
            <Button variant="ghost" size="sm" asChild className="text-xs">
              <Link href="/content-generator">查看全部</Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : recentContents.length === 0 && recentReports.length === 0 ? (
              <EmptyState
                icon={FileCheck}
                title="暂无生成记录"
                description="开始生成你的第一条内容"
                actionLabel="内容生成"
                actionHref="/content-generator"
              />
            ) : (
              <div className="space-y-1">
                {recentContents.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm"
                  >
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-zinc-100 dark:bg-zinc-800">
                      <PenLine className="size-3.5 text-zinc-500" />
                    </div>
                    <span className="flex-1 truncate">{item.title}</span>
                    <Badge variant="outline" className="shrink-0 text-[10px]">
                      {item.platform}
                    </Badge>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>
                ))}
                {recentReports.slice(0, 3).map((report) => (
                  <Link
                    key={report.id}
                    href={`/weekly-report?id=${report.id}`}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-50 dark:bg-emerald-950/50">
                      <FileText className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <span className="flex-1 truncate">{report.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatRelativeTime(report.created_at)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// EmptyState — 空状态占位
// ============================================================================

function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  icon: typeof Sparkles;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
        <Icon className="size-6 text-zinc-400" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Button variant="outline" size="sm" asChild>
        <Link href={actionHref}>
          <Plus className="size-3.5" />
          {actionLabel}
        </Link>
      </Button>
    </div>
  );
}

// ============================================================================
// Helpers
// ============================================================================

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return "夜深了";
  if (hour < 12) return "早上好";
  if (hour < 14) return "中午好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "刚刚";
  if (diffMins < 60) return `${diffMins} 分钟前`;
  if (diffHours < 24) return `${diffHours} 小时前`;
  if (diffDays < 7) return `${diffDays} 天前`;
  return date.toLocaleDateString("zh-CN");
}
