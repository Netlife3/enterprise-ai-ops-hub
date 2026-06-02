import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// ============================================================================
// GET /api/v1/content — 获取内容历史列表
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const platform = searchParams.get("platform");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    let query = supabase
      .from("generated_contents")
      .select("id, title, platform, prompt, content, version, is_favorite, tags, created_at")
      .eq("user_id", authData.user.id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (platform) {
      query = query.eq("platform", platform);
    }

    const { data, error } = await query;

    if (error) {
      console.error("[content] List error:", error);
      return NextResponse.json({ error: "获取内容列表失败" }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (error) {
    console.error("[content] Unexpected error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}

// ============================================================================
// DELETE /api/v1/content — 批量删除
// ============================================================================

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { ids } = await request.json().catch(() => ({}));
    if (!ids?.length) {
      return NextResponse.json({ error: "ids 不能为空" }, { status: 400 });
    }

    const { error } = await supabase
      .from("generated_contents")
      .delete()
      .in("id", ids)
      .eq("user_id", authData.user.id);

    if (error) {
      return NextResponse.json({ error: "删除失败" }, { status: 500 });
    }

    return NextResponse.json({ success: true, deleted: ids.length });
  } catch (error) {
    console.error("[content] Delete error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
