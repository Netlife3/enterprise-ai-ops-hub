import {
  LayoutDashboard,
  MessageSquareText,
  PenLine,
  Lightbulb,
  BookOpen,
  BarChart3,
  FileText,
  Settings,
  type LucideIcon,
} from "lucide-react";

// ============================================================================
// 导航配置
// ============================================================================

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  shortcut?: string;
  description?: string;
}

export const mainNavItems: NavItem[] = [
  {
    label: "仪表盘",
    href: "/dashboard",
    icon: LayoutDashboard,
    shortcut: "G D",
    description: "概览与快捷入口",
  },
  {
    label: "AI 对话",
    href: "/chat",
    icon: MessageSquareText,
    shortcut: "G C",
    description: "通用 AI 对话助手",
  },
  {
    label: "内容生成",
    href: "/content-generator",
    icon: PenLine,
    shortcut: "G G",
    description: "多平台内容创作",
  },
  {
    label: "活动策划",
    href: "/campaign-planner",
    icon: Lightbulb,
    shortcut: "G P",
    description: "活动方案策划",
  },
  {
    label: "知识库",
    href: "/knowledge-base",
    icon: BookOpen,
    shortcut: "G K",
    description: "企业知识管理",
  },
];

export const secondaryNavItems: NavItem[] = [
  {
    label: "数据分析",
    href: "/analytics",
    icon: BarChart3,
    description: "运营数据洞察",
  },
  {
    label: "周报",
    href: "/weekly-report",
    icon: FileText,
    shortcut: "G R",
    description: "自动周报生成",
  },
];

export const bottomNavItems: NavItem[] = [
  {
    label: "设置",
    href: "/settings",
    icon: Settings,
    shortcut: "G S",
    description: "品牌与账户设置",
  },
];
