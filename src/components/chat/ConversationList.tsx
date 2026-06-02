"use client";

import { useState } from "react";
import {
  MessageSquareText,
  Plus,
  Trash2,
  Search,
  Loader2,
  PenLine,
  Lightbulb,
  BookOpen,
  FileText,
  type LucideIcon,
} from "lucide-react";

import type { ConversationSummary } from "@/hooks/useChat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// ============================================================================
// ConversationList — 对话列表侧栏
// ============================================================================

type ConversationListProps = {
  conversations: ConversationSummary[];
  currentId: string | null;
  isLoading: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
};

export function ConversationList({
  conversations,
  currentId,
  isLoading,
  onSelect,
  onNew,
  onDelete,
}: ConversationListProps) {
  const [search, setSearch] = useState("");

  const filtered = search
    ? conversations.filter((c) =>
        c.title.toLowerCase().includes(search.toLowerCase())
      )
    : conversations;

  return (
    <div className="flex h-full flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      {/* 顶部：新建 + 搜索 */}
      <div className="space-y-3 border-b border-zinc-200 px-3 py-3 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight">对话</h2>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={onNew}
              >
                <Plus className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">新对话</TooltipContent>
          </Tooltip>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索对话..."
            className="h-8 rounded-md pl-8 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* 列表 */}
      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <MessageSquareText className="size-8 text-zinc-300 dark:text-zinc-600" />
            <p className="text-xs text-muted-foreground">
              {search ? "未找到匹配的对话" : "暂无对话"}
            </p>
            <Button variant="outline" size="sm" onClick={onNew} className="mt-1">
              <Plus className="size-3.5" />
              新对话
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5 p-2">
            {filtered.map((conv) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isActive={conv.id === currentId}
                onSelect={() => onSelect(conv.id)}
                onDelete={() => onDelete(conv.id)}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

// ============================================================================
// ConversationItem — 单个对话条目
// ============================================================================

const typeIconMap: Record<string, LucideIcon> = {
  chat: MessageSquareText,
  content_gen: PenLine,
  campaign: Lightbulb,
  kb_qa: BookOpen,
  weekly_report: FileText,
};

function ConversationItem({
  conversation,
  isActive,
  onSelect,
  onDelete,
}: {
  conversation: ConversationSummary;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const [showDelete, setShowDelete] = useState(false);
  const Icon = typeIconMap[conversation.conversation_type] || MessageSquareText;

  return (
    <button
      onClick={onSelect}
      onMouseEnter={() => setShowDelete(true)}
      onMouseLeave={() => setShowDelete(false)}
      className={cn(
        "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
        isActive
          ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
          : "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800/50"
      )}
    >
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="flex-1 truncate text-xs">{conversation.title}</span>

      {showDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="shrink-0 rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-zinc-200 hover:text-red-500 group-hover:opacity-100 dark:hover:bg-zinc-700"
        >
          <Trash2 className="size-3" />
        </button>
      )}
    </button>
  );
}
