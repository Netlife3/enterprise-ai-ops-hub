import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// ============================================================================
// POST /api/v1/weekly-report/:id/export — 导出周报（Markdown）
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
      .select("title, content")
      .eq("id", id)
      .eq("user_id", authData.user.id)
      .single();

    if (!report) {
      return NextResponse.json({ error: "周报不存在" }, { status: 404 });
    }

    const format = _request.nextUrl.searchParams.get("format") || "md";

    if (format === "md" || format === "markdown") {
      // 导出 Markdown
      const header = `# ${report.title}\n\n> 由 AI Ops Hub 自动生成\n\n---\n\n`;
      const markdown = header + report.content;

      return new NextResponse(markdown, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="${encodeURIComponent(report.title)}.md"`,
        },
      });
    }

    // 纯文本导出
    const plainText = `# ${report.title}\n\n${report.content}`;
    return new NextResponse(plainText, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(report.title)}.txt"`,
      },
    });
  } catch (error) {
    console.error("[weekly-report/:id/export] Error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
