import { createServerSupabase } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// ============================================================================
// Supabase Auth 回调处理
// GET /auth/callback?code=xxx → 交换 session → 跳转到 dashboard
// ============================================================================

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // 错误处理 → 跳转登录页
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
