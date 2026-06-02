"use client";

import {
  FileText,
  FileType,
  Trash2,
  Loader2,
  CheckCircle,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

// ============================================================================
// DocList — 文档列表
// ============================================================================

interface DocItem {
  id: string;
  title: string;
  file_type: string;
  file_url: string;
  file_size: number | null;
  status: "processing" | "ready" | "error";
  chunk_count: number;
  tags: string[];
  created_at: string;
}

type DocListProps = {
  docs: DocItem[];
  isLoading: boolean;
  onDelete: (id: string) => void;
  selectedId?: string | null;
  onSelect?: (doc: DocItem) => void;
};

const typeIcons: Record<string, typeof FileText> = {
  pdf: FileType,
  markdown: FileText,
  txt: FileText,
  docx: FileType,
};

const statusConfig = {
  processing: {
    icon: Loader2,
    label: "处理中",
    className: "text-amber-600 bg-amber-50 dark:bg-amber-950/30",
  },
  ready: {
    icon: CheckCircle,
    label: "就绪",
    className: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30",
  },
  error: {
    icon: AlertCircle,
    label: "失败",
    className: "text-red-600 bg-red-50 dark:bg-red-950/30",
  },
};

export function DocList({
  docs,
  isLoading,
  onDelete,
  selectedId,
  onSelect,
}: DocListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (docs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <FileText className="size-8 text-zinc-300 dark:text-zinc-600" />
        <p className="text-xs text-muted-foreground">暂无文档</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {docs.map((doc) => {
        const Icon = typeIcons[doc.file_type] || FileText;
        const status = statusConfig[doc.status] || statusConfig.processing;
        const StatusIcon = status.icon;
        const isSelected = selectedId === doc.id;

        return (
          <button
            key={doc.id}
            onClick={() => onSelect?.(doc)}
            className={cn(
              "flex items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors",
              isSelected
                ? "bg-zinc-100 dark:bg-zinc-800"
                : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
            )}
          >
            <Icon className="size-5 shrink-0 text-zinc-400 mt-0.5" />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium">{doc.title}</p>
                <Badge
                  variant="outline"
                  className={cn("shrink-0 text-[9px] gap-1", status.className)}
                >
                  <StatusIcon
                    className={cn(
                      "size-2.5",
                      doc.status === "processing" && "animate-spin"
                    )}
                  />
                  {status.label}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span>{doc.file_type.toUpperCase()}</span>
                {doc.file_size && <span>{formatSize(doc.file_size)}</span>}
                {doc.status === "ready" && (
                  <span>{doc.chunk_count} 分块</span>
                )}
                <span>{formatDate(doc.created_at)}</span>
              </div>
              {doc.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {doc.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="text-[9px] px-1.5 py-0"
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(doc.id);
              }}
              className="shrink-0 rounded p-1 text-muted-foreground hover:bg-zinc-200 hover:text-red-500 dark:hover:bg-zinc-700"
            >
              <Trash2 className="size-3.5" />
            </button>
          </button>
        );
      })}
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
}

export type { DocItem };
