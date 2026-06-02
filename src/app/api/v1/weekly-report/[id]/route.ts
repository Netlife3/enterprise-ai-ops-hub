import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// ============================================================================
// GET /api/v1/weekly-report/:id — 获取周报详情（含数据源）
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

    const { data: report } = await supabase
      .from("weekly_reports")
      .select("id, title, week_start, week_end, report_data, template_id, content, status, created_at, updated_at")
      .eq("id", id)
      .eq("user_id", authData.user.id)
      .single();

    if (!report) {
      return NextResponse.json({ error: "周报不存在" }, { status: 404 });
    }

    // 获取数据源
    const { data: sources } = await supabase
      .from("report_data_sources")
      .select("source_name, metric_name, metric_value, metric_unit, previous_value")
      .eq("report_id", id);

    return NextResponse.json({
      data: { ...report, data_sources: sources ?? [] },
    });
  } catch (error) {
    console.error("[weekly-report/:id] Error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}

// ============================================================================
// DELETE /api/v1/weekly-report/:id — 删除周报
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
      .from("weekly_reports")
      .delete()
      .eq("id", id)
      .eq("user_id", authData.user.id);

    if (error) {
      return NextResponse.json({ error: "删除失败" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[weekly-report/:id] Delete error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
