import Link from "next/link";
import { Sparkles, MessageSquareText, PenLine, Lightbulb, BookOpen, FileText, BarChart3, ArrowRight, Zap, Shield, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-zinc-200/60 bg-white/80 backdrop-blur-md dark:border-zinc-800/60 dark:bg-zinc-950/80">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-900 dark:bg-zinc-100">
              <Sparkles className="size-4 text-zinc-100 dark:text-zinc-900" />
            </div>
            <span className="text-sm font-semibold tracking-tight">AI Ops Hub</span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild><Link href="/login">登录</Link></Button>
            <Button size="sm" asChild className="rounded-xl"><Link href="/signup">免费试用</Link></Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-zinc-50 dark:bg-zinc-950">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_0%,rgba(120,119,198,0.08),rgba(255,255,255,0))]" />
        <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 text-center sm:pt-24 lg:pt-32">
          <Badge variant="secondary" className="mb-6 gap-1.5 px-3 py-1 text-xs"><Zap className="size-3" />AI 驱动的企业运营中台</Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            用 AI 重塑
            <br />
            <span className="bg-gradient-to-r from-zinc-900 via-zinc-600 to-zinc-900 bg-clip-text text-transparent dark:from-zinc-100 dark:via-zinc-400 dark:to-zinc-100">
              运营工作流
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Enterprise AI Operations Hub — 面向企业运营团队的 AI 协同中台。
            用自然语言驱动内容生成、活动策划、知识问答与周报自动化，让运营回归策略与创意。
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Button size="lg" asChild className="rounded-xl text-base"><Link href="/signup">开始使用 <ArrowRight className="size-4" /></Link></Button>
            <Button variant="outline" size="lg" asChild className="rounded-xl text-base"><Link href="/login">登录已有账号</Link></Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">无需信用卡，免费开始使用</p>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-zinc-200 bg-white py-20 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center space-y-3 mb-16">
            <h2 className="text-3xl font-bold tracking-tight">六大核心能力</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">覆盖运营全链路，从内容创作到数据分析，一站式 AI 赋能</p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: MessageSquareText, title: "AI 对话", desc: "通用 AI 助手，支持多轮对话、上下文记忆和多种运营场景", color: "bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400" },
              { icon: PenLine, title: "内容生成", desc: "一键生成公众号、小红书、微博、抖音等5大平台运营内容", color: "bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400" },
              { icon: Lightbulb, title: "活动策划", desc: "结构化活动方案策划，含主题、机制、排期、预算和风险预案", color: "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400" },
              { icon: BookOpen, title: "知识库问答", desc: "RAG 检索增强生成，上传企业文档即可获得准确的智能问答", color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400" },
              { icon: FileText, title: "周报生成", desc: "自动聚合运营数据，AI 分析趋势并生成结构化的专业周报", color: "bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400" },
              { icon: BarChart3, title: "数据分析", desc: "可视化运营数据仪表盘，Token 用量追踪和模块产出统计", color: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/30 dark:text-cyan-400" },
            ].map((f) => (
              <div key={f.title} className="group rounded-2xl border border-zinc-200 p-6 transition-all hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:hover:border-zinc-700">
                <div className={`flex size-11 items-center justify-center rounded-xl ${f.color} mb-5`}><f.icon className="size-5" /></div>
                <h3 className="text-base font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="border-t border-zinc-200 bg-zinc-50 py-16 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid gap-8 sm:grid-cols-3 text-center">
            {[
              { icon: Shield, label: "企业级安全", desc: "Supabase RLS 数据隔离 + Row Level Security" },
              { icon: Zap, label: "AI 驱动", desc: "DeepSeek 大模型 + RAG 检索增强生成" },
              { icon: Users, label: "团队协作", desc: "多角色权限管理 + 品牌统一配置" },
            ].map((t) => (
              <div key={t.label} className="space-y-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-zinc-200/50 dark:bg-zinc-800 mx-auto"><t.icon className="size-5 text-zinc-500" /></div>
                <h3 className="text-sm font-semibold">{t.label}</h3>
                <p className="text-xs text-muted-foreground">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-zinc-200 bg-white py-20 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight">准备好提升运营效率了吗？</h2>
          <p className="mt-3 text-muted-foreground">加入数千名运营专家，用 AI 将重复工作自动化。</p>
          <Button size="lg" asChild className="mt-8 rounded-xl text-base"><Link href="/signup">免费开始使用 <ArrowRight className="size-4" /></Link></Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 py-8 dark:border-zinc-800">
        <div className="mx-auto max-w-6xl px-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Enterprise AI Ops Hub. Built with Next.js 16, Supabase, DeepSeek & shadcn/ui.
        </div>
      </footer>
    </div>
  );
}
