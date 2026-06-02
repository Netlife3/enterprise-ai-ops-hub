import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// ============================================================================
// GET /api/v1/knowledge/docs — 获取文档列表
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const tag = searchParams.get("tag");
    const limit = Math.min(parseInt(searchParams.get("limit") || "30"), 100);

    let query = supabase
      .from("knowledge_docs")
      .select("id, title, file_type, file_url, file_size, status, chunk_count, tags, created_at, updated_at")
      .eq("user_id", authData.user.id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (status) query = query.eq("status", status);
    if (tag) query = query.contains("tags", [tag]);

    const { data, error } = await query;
    if (error) {
      console.error("[knowledge/docs] List error:", error);
      return NextResponse.json({ error: "获取文档列表失败" }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (error) {
    console.error("[knowledge/docs] Error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
