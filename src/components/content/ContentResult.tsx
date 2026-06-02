"use client";

import { useState } from "react";
import {
  Copy,
  Check,
  Save,
  RefreshCw,
  Trash2,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ============================================================================
// ContentResult — 生成结果展示
// ============================================================================

type ContentResultProps = {
  content: string;
  isStreaming: boolean;
  platform: string;
  platformLabel: string;
  onCopy?: () => void;
  onSave?: () => void;
  onRegenerate?: () => void;
  onClear?: () => void;
};

export function ContentResult({
  content,
  isStreaming,
  platform,
  platformLabel,
  onCopy,
  onSave,
  onRegenerate,
  onClear,
}: ContentResultProps) {
  const [copied, setCopied] = useState(false);

  // 空状态
  if (!content && !isStreaming) {
    return (
      <Card className="border-dashed border-zinc-300 bg-transparent dark:border-zinc-700">
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
            <ExternalLink className="size-6 text-zinc-400" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-zinc-500">
              生成内容将在这里显示
            </p>
            <p className="text-xs text-muted-foreground">
              选择平台并输入需求，AI 将为你生成高质量内容
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // 加载中（无内容）
  if (!content && isStreaming) {
    return (
      <Card className="border-zinc-200/60 dark:border-zinc-800/60">
        <CardContent className="flex items-center justify-center gap-3 py-16">
          <span className="size-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:0s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:0.15s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:0.3s]" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="relative border-zinc-200/60 dark:border-zinc-800/60">
      {/* 操作栏 */}
      <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-[10px]">
            {platformLabel}
          </Badge>
          {isStreaming && (
            <Badge
              variant="outline"
              className="animate-pulse text-[10px] text-amber-600"
            >
              生成中...
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1">
          {/* 复制 */}
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            disabled={isStreaming}
            onClick={() => {
              navigator.clipboard.writeText(content);
              setCopied(true);
              toast.success("已复制到剪贴板");
              setTimeout(() => setCopied(false), 2000);
              onCopy?.();
            }}
          >
            {copied ? (
              <Check className="size-3.5 text-emerald-500" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </Button>

          {/* 保存 */}
          {onSave && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              disabled={isStreaming}
              onClick={onSave}
            >
              <Save className="size-3.5" />
            </Button>
          )}

          {/* 重新生成 */}
          {onRegenerate && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              disabled={isStreaming}
              onClick={onRegenerate}
            >
              <RefreshCw className="size-3.5" />
            </Button>
          )}

          {/* 清除 */}
          {onClear && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground hover:text-destructive"
              onClick={onClear}
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* 内容区 */}
      <CardContent className="p-5">
        <div className="prose prose-sm prose-zinc max-w-none dark:prose-invert prose-headings:text-zinc-900 dark:prose-headings:text-zinc-100 prose-a:text-primary prose-code:bg-zinc-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded-md prose-code:text-sm dark:prose-code:bg-zinc-800">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {content}
          </ReactMarkdown>
          {isStreaming && (
            <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-zinc-400 align-text-bottom" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
