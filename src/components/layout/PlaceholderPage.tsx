import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

// ============================================================================
// PlaceholderPage — 未实现页面的占位组件
// ============================================================================

type PlaceholderPageProps = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export function PlaceholderPage({
  icon: Icon,
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <div className="flex h-full items-center justify-center">
      <Card className="w-full max-w-md border-dashed border-zinc-300 bg-transparent dark:border-zinc-700">
        <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-zinc-100 ring-1 ring-inset ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700">
            <Icon className="size-8 text-zinc-400 dark:text-zinc-500" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs text-muted-foreground dark:border-zinc-700 dark:bg-zinc-800/50">
            <span className="size-1.5 rounded-full bg-amber-400" />
            开发中
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
