"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { ChevronRight, Search } from "lucide-react";

import { mainNavItems, secondaryNavItems, bottomNavItems } from "@/lib/nav";
import { UserMenu } from "./UserMenu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// ============================================================================
// Header — 顶部导航栏（面包屑 + 搜索 + 用户菜单）
// ============================================================================

export function Header() {
  const pathname = usePathname();

  const breadcrumbs = useMemo(() => {
    const allItems = [
      ...mainNavItems,
      ...secondaryNavItems,
      ...bottomNavItems,
    ];

    const segments = pathname.split("/").filter(Boolean);
    const crumbs: { label: string; href: string }[] = [];

    let accumulated = "";
    for (const segment of segments) {
      accumulated += `/${segment}`;
      const match = allItems.find((item) => item.href === accumulated);
      crumbs.push({
        label: match?.label || decodeURIComponent(segment),
        href: accumulated,
      });
    }

    return crumbs;
  }, [pathname]);

  // 页面标题
  const pageTitle = breadcrumbs[breadcrumbs.length - 1]?.label || "仪表盘";

  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-950">
      {/* 左侧：面包屑 */}
      <div className="flex min-w-0 items-center gap-1.5">
        <h1 className="truncate text-sm font-semibold tracking-tight">
          {pageTitle}
        </h1>
        {breadcrumbs.length > 1 && (
          <nav className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
            {breadcrumbs.slice(0, -1).map((crumb, i) => (
              <span key={crumb.href} className="flex items-center gap-1">
                <Link
                  href={crumb.href}
                  className="hover:text-foreground hover:underline"
                >
                  {crumb.label}
                </Link>
                <ChevronRight className="size-3" />
              </span>
            ))}
          </nav>
        )}
      </div>

      {/* 右侧：搜索 + 用户菜单 */}
      <div className="flex items-center gap-3">
        {/* 搜索框（暂为装饰，后续实现全局搜索） */}
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索..."
            className="h-8 w-[200px] rounded-md pl-8 text-xs lg:w-[260px]"
          />
        </div>

        <UserMenu />
      </div>
    </header>
  );
}
