import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// ============================================================================
// GET /api/v1/conversations/:id — 获取对话历史消息
// ============================================================================

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { id } = await params;

    // 验证对话属于当前用户
    const { data: conversation } = await supabase
      .from("conversations")
      .select("id, title, conversation_type")
      .eq("id", id)
      .eq("user_id", authData.user.id)
      .single();

    if (!conversation) {
      return NextResponse.json({ error: "对话不存在" }, { status: 404 });
    }

    // 获取消息
    const { data: messages } = await supabase
      .from("messages")
      .select("id, role, content, token_count, metadata, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });

    return NextResponse.json({
      data: {
        conversation,
        messages: messages ?? [],
      },
    });
  } catch (error) {
    console.error("[conversations/:id] Unexpected error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}

// ============================================================================
// DELETE /api/v1/conversations/:id — 删除单个对话
// ============================================================================

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { id } = await params;

    const { error } = await supabase
      .from("conversations")
      .delete()
      .eq("id", id)
      .eq("user_id", authData.user.id);

    if (error) {
      console.error("[conversations/:id] Delete error:", error);
      return NextResponse.json({ error: "删除对话失败" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[conversations/:id] Unexpected error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
