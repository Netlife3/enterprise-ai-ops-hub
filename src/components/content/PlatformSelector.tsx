"use client";

import type { ContentPlatform } from "@/types/ai";
import { cn } from "@/lib/utils";

// ============================================================================
// Platform Data
// ============================================================================

interface PlatformInfo {
  key: ContentPlatform;
  label: string;
  icon: string;
  color: string;
  bg: string;
  border: string;
  activeBg: string;
}

const platforms: PlatformInfo[] = [
  {
    key: "wechat",
    label: "公众号",
    icon: "微",
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-950/30",
    border: "border-emerald-200 dark:border-emerald-800",
    activeBg: "bg-emerald-100 dark:bg-emerald-900/50",
  },
  {
    key: "xiaohongshu",
    label: "小红书",
    icon: "红",
    color: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-50 dark:bg-rose-950/30",
    border: "border-rose-200 dark:border-rose-800",
    activeBg: "bg-rose-100 dark:bg-rose-900/50",
  },
  {
    key: "weibo",
    label: "微博",
    icon: "博",
    color: "text-red-600 dark:text-red-400",
    bg: "bg-red-50 dark:bg-red-950/30",
    border: "border-red-200 dark:border-red-800",
    activeBg: "bg-red-100 dark:bg-red-900/50",
  },
  {
    key: "douyin",
    label: "抖音",
    icon: "音",
    color: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-50 dark:bg-cyan-950/30",
    border: "border-cyan-200 dark:border-cyan-800",
    activeBg: "bg-cyan-100 dark:bg-cyan-900/50",
  },
  {
    key: "friends_circle",
    label: "朋友圈",
    icon: "圈",
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-950/30",
    border: "border-violet-200 dark:border-violet-800",
    activeBg: "bg-violet-100 dark:bg-violet-900/50",
  },
];

// ============================================================================
// PlatformSelector
// ============================================================================

type PlatformSelectorProps = {
  selected: ContentPlatform | null;
  onSelect: (platform: ContentPlatform) => void;
  disabled?: boolean;
};

export function PlatformSelector({
  selected,
  onSelect,
  disabled,
}: PlatformSelectorProps) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-muted-foreground">
        选择发布平台
      </label>
      <div className="flex flex-wrap gap-2">
        {platforms.map((p) => (
          <button
            key={p.key}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(p.key)}
            className={cn(
              "flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all",
              p.bg,
              p.border,
              p.color,
              selected === p.key
                ? cn(p.activeBg, "ring-2 ring-offset-1 ring-zinc-300 dark:ring-zinc-600")
                : "hover:shadow-sm",
              disabled && "cursor-not-allowed opacity-50"
            )}
          >
            <span
              className={cn(
                "flex size-5 items-center justify-center rounded-md text-[10px] font-bold",
                p.bg
              )}
            >
              {p.icon}
            </span>
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export { platforms, type PlatformInfo };
export type { ContentPlatform };
