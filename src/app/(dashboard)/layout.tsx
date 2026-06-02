"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";

// ============================================================================
// AppShell — 主应用布局（Sidebar + Header + Content）
// 所有 /dashboard/* 路由的父布局
// ============================================================================

const COLLAPSED_KEY = "sidebar-collapsed";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  // 从 localStorage 恢复折叠状态
  useEffect(() => {
    const stored = localStorage.getItem(COLLAPSED_KEY);
    if (stored === "true") setCollapsed(true);
    setMounted(true);
  }, []);

  function handleToggle() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem(COLLAPSED_KEY, String(next));
  }

  // 避免 hydration mismatch
  if (!mounted) {
    return (
      <div className="flex h-screen">
        <div className="w-[240px] shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
        <div className="flex flex-1 flex-col">
          <div className="h-14 border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
          <main className="flex-1 overflow-auto bg-zinc-50 p-6 dark:bg-zinc-950/50" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar collapsed={collapsed} onToggle={handleToggle} />

      {/* Main area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto bg-zinc-50 p-4 dark:bg-zinc-950/50 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
