import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// ============================================================================
// GET /api/v1/conversations — 获取对话列表
// ============================================================================

export async function GET(_request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("conversations")
      .select("id, title, conversation_type, updated_at, created_at")
      .eq("user_id", authData.user.id)
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("[conversations] List error:", error);
      return NextResponse.json({ error: "获取对话列表失败" }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (error) {
    console.error("[conversations] Unexpected error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}

// ============================================================================
// DELETE /api/v1/conversations — 批量删除对话
// ============================================================================

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { ids }: { ids?: string[] } = await request.json().catch(() => ({}));

    if (!ids?.length) {
      return NextResponse.json({ error: "ids 不能为空" }, { status: 400 });
    }

    const { error } = await supabase
      .from("conversations")
      .delete()
      .in("id", ids)
      .eq("user_id", authData.user.id);

    if (error) {
      console.error("[conversations] Delete error:", error);
      return NextResponse.json({ error: "删除对话失败" }, { status: 500 });
    }

    return NextResponse.json({ success: true, deleted: ids.length });
  } catch (error) {
    console.error("[conversations] Unexpected error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
