import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// ============================================================================
// DELETE /api/v1/knowledge/docs/:id — 删除文档及关联 chunks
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

    // 验证所有权
    const { data: doc } = await supabase
      .from("knowledge_docs")
      .select("id, file_url")
      .eq("id", id)
      .eq("user_id", authData.user.id)
      .single();

    if (!doc) {
      return NextResponse.json({ error: "文档不存在" }, { status: 404 });
    }

    const admin = createAdminClient();

    // 删除 chunks（CASCADE 可能不生效，手动删除）
    await admin.from("knowledge_chunks").delete().eq("doc_id", id);

    // 删除 Storage 文件（如果有）
    if (doc.file_url) {
      try {
        const path = doc.file_url.split("/").slice(-2).join("/");
        await admin.storage.from("knowledge-docs").remove([path]);
      } catch {
        // 忽略 storage 删除错误
      }
    }

    // 删除文档记录
    const { error } = await admin
      .from("knowledge_docs")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[knowledge/docs/:id] Delete error:", error);
      return NextResponse.json({ error: "删除失败" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[knowledge/docs/:id] Error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
