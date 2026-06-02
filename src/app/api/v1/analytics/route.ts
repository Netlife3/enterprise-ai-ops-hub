import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// GET /api/v1/analytics/summary — 数据概览
export async function GET() {
  try {
    const supabase = await createServerSupabase();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = authData.user.id;

    // 聚合各表统计
    const [convCount, contentCount, campaignCount, reportCount, usageRes] = await Promise.all([
      supabase.from("conversations").select("id", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("generated_contents").select("id", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("campaign_plans").select("id", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("weekly_reports").select("id", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("api_usage_logs").select("tokens_in, tokens_out").eq("user_id", userId).limit(100),
    ]);

    const totalTokens = (usageRes.data || []).reduce(
      (sum, r) => sum + (r.tokens_in || 0) + (r.tokens_out || 0),
      0
    );

    return NextResponse.json({
      data: {
        total_conversations: convCount.count || 0,
        total_contents: contentCount.count || 0,
        total_campaigns: campaignCount.count || 0,
        total_reports: reportCount.count || 0,
        total_tokens: totalTokens,
        avg_tokens_per_day: totalTokens > 0 ? Math.round(totalTokens / Math.max(1, (usageRes.data || []).length)) : 0,
      },
    });
  } catch {
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}

// POST /api/v1/analytics/ingest — 手动录入数据（预留接口）
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const body = await request.json();
    // 预留：后续可存入自定义指标表
    return NextResponse.json({ success: true, message: "数据已记录" });
  } catch {
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
