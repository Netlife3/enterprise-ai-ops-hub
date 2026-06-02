import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// ============================================================================
// GET /api/v1/weekly-report — 获取周报列表
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    const { data, error } = await supabase
      .from("weekly_reports")
      .select("id, title, week_start, week_end, template_id, status, created_at, updated_at")
      .eq("user_id", authData.user.id)
      .order("week_start", { ascending: false })
      .limit(limit);

    if (error) {
      return NextResponse.json({ error: "获取周报列表失败" }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (error) {
    console.error("[weekly-report] Error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
