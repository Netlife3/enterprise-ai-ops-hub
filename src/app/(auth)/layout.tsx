import Link from "next/link";
import { Sparkles } from "lucide-react";

// ============================================================================
// Auth Layout — 居中卡片 + 品牌展示
// ============================================================================

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* 左侧品牌面板 */}
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 lg:flex lg:flex-col">
        {/* 装饰性背景 */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.15),rgba(255,255,255,0))]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px]" />

        {/* 品牌内容 */}
        <div className="relative flex flex-1 flex-col items-center justify-center px-12">
          <div className="space-y-8 text-center">
            {/* Logo */}
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-zinc-100 ring-1 ring-inset ring-zinc-700/10">
                <Sparkles className="size-6 text-zinc-800" />
              </div>
              <span className="text-2xl font-semibold tracking-tight text-zinc-100">
                AI Ops Hub
              </span>
            </Link>

            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tight text-white">
                企业 AI 运营中台
              </h2>
              <p className="mx-auto max-w-sm text-sm leading-relaxed text-zinc-400">
                用 AI 驱动内容生成、活动策划、知识问答和数据分析，让运营回归策略与创意。
              </p>
            </div>

            {/* 特性列表 */}
            <div className="flex flex-col gap-3 pt-8">
              {[
                { label: "AI 内容生成", desc: "一键生成多平台营销内容" },
                { label: "知识库问答", desc: "基于企业文档的智能问答" },
                { label: "智能周报", desc: "自动聚合数据生成周报" },
              ].map((feature) => (
                <div
                  key={feature.label}
                  className="flex items-center gap-3 rounded-xl border border-zinc-700/50 bg-zinc-800/50 px-5 py-3.5 backdrop-blur-sm"
                >
                  <div className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                  <div className="text-left">
                    <p className="text-sm font-medium text-zinc-200">
                      {feature.label}
                    </p>
                    <p className="text-xs text-zinc-500">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 底部 */}
        <div className="relative border-t border-zinc-700/30 px-8 py-5">
          <p className="text-center text-xs text-zinc-500">
            © {new Date().getFullYear()} Enterprise AI Ops Hub. All rights
            reserved.
          </p>
        </div>
      </div>

      {/* 右侧表单区域 */}
      <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 dark:bg-zinc-950 lg:px-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
