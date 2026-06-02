import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// ============================================================================
// 路由保护中间件
// ============================================================================

// 需要登录才能访问的路径
const PROTECTED_PATHS = ["/dashboard", "/chat", "/content", "/campaign", "/knowledge", "/reports", "/settings"];

// Auth 页面（已登录用户自动跳转）
const AUTH_PATHS = ["/login", "/signup", "/forgot-password"];

// 公开路径（无需任何处理）
const PUBLIC_PATHS = ["/", "/auth", "/api"];

function matchesPath(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 跳过公开路径和静态资源
  if (matchesPath(pathname, PUBLIC_PATHS)) return NextResponse.next();
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.match(/\.(svg|png|jpg|jpeg|gif|ico|css|js)$/)
  ) {
    return NextResponse.next();
  }

  // 如果 Supabase 未配置，跳过认证检查（允许预览 UI 页面）
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL === "your_project_url_here"
  ) {
    return NextResponse.next();
  }

  // 创建 Supabase 客户端
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            request.cookies.set(name, value);
          }
        },
      },
    }
  );

  const { data } = await supabase.auth.getUser();
  const isAuthenticated = !!data.user;

  // 已登录用户访问 auth 页面 → 重定向到 dashboard
  if (isAuthenticated && matchesPath(pathname, AUTH_PATHS)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // 未登录用户访问受保护页面 → 重定向到 login
  if (!isAuthenticated && matchesPath(pathname, PROTECTED_PATHS)) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
