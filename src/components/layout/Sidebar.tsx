"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  PanelLeftClose,
  PanelLeft,
  Sparkles,
  ChevronRight,
} from "lucide-react";

import { mainNavItems, secondaryNavItems, bottomNavItems } from "@/lib/nav";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// ============================================================================
// Sidebar — 可折叠左侧导航
// ============================================================================

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "relative flex flex-col border-r border-zinc-200 bg-white transition-all duration-300 ease-in-out dark:border-zinc-800 dark:bg-zinc-950",
        collapsed ? "w-[68px]" : "w-[240px]"
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          "flex h-14 items-center border-b border-zinc-200 px-3 dark:border-zinc-800",
          collapsed ? "justify-center" : "gap-2.5 px-4"
        )}
      >
        <Link href="/dashboard" className="flex shrink-0 items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-900 dark:bg-zinc-100">
            <Sparkles className="size-4 text-zinc-100 dark:text-zinc-900" />
          </div>
          {!collapsed && (
            <span className="text-sm font-semibold tracking-tight whitespace-nowrap">
              AI Ops Hub
            </span>
          )}
        </Link>

        {/* 折叠按钮 */}
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "size-8 shrink-0 text-muted-foreground hover:text-foreground",
            collapsed && "absolute -right-3 top-16 z-10 size-6 rounded-full border bg-background shadow-sm"
          )}
          onClick={onToggle}
        >
          {collapsed ? (
            <ChevronRight className="size-3.5" />
          ) : (
            <PanelLeftClose className="size-4" />
          )}
        </Button>
      </div>

      {/* 导航链接 */}
      <ScrollArea className="flex-1 py-3">
        <nav className="flex flex-col gap-1 px-2">
          <NavSection items={mainNavItems} pathname={pathname} collapsed={collapsed} />

          <div className="my-2 border-t border-zinc-100 dark:border-zinc-800" />

          <NavSection items={secondaryNavItems} pathname={pathname} collapsed={collapsed} />
        </nav>
      </ScrollArea>

      {/* 底部导航 */}
      <div className="border-t border-zinc-200 px-2 py-2 dark:border-zinc-800">
        <NavSection items={bottomNavItems} pathname={pathname} collapsed={collapsed} />

        {/* 折叠按钮（展开态底部） */}
        {!collapsed && (
          <button
            onClick={onToggle}
            className="mt-1 flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-zinc-100 hover:text-foreground dark:hover:bg-zinc-800"
          >
            <PanelLeftClose className="size-3.5" />
            <span>收起菜单</span>
          </button>
        )}
      </div>
    </aside>
  );
}

// ============================================================================
// NavSection — 导航分组
// ============================================================================

function NavSection({
  items,
  pathname,
  collapsed,
}: {
  items: typeof mainNavItems;
  pathname: string;
  collapsed: boolean;
}) {
  return (
    <>
      {items.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(item.href + "/");

        const link = (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
              collapsed && "justify-center px-2",
              isActive
                ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
                : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-50"
            )}
          >
            <item.icon className="size-4 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 truncate">{item.label}</span>
                {item.shortcut && (
                  <kbd className="hidden rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 lg:inline dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-500">
                    {item.shortcut}
                  </kbd>
                )}
              </>
            )}
          </Link>
        );

        if (collapsed) {
          return (
            <Tooltip key={item.href} delayDuration={0}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right" className="flex items-center gap-2">
                <span>{item.label}</span>
                {item.shortcut && (
                  <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400">
                    {item.shortcut}
                  </kbd>
                )}
              </TooltipContent>
            </Tooltip>
          );
        }

        return <div key={item.href}>{link}</div>;
      })}
    </>
  );
}
