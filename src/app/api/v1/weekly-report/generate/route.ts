import { NextRequest } from "next/server";
import { chatCompletionStream, DeepSeekError } from "@/lib/ai/deepseek";
import { streamToSSE, createSSEResponse, createSSEError } from "@/lib/ai/stream";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DeepSeekMessage } from "@/types/ai";

// ============================================================================
// POST /api/v1/weekly-report/generate — 生成周报（SSE 流式）
// ============================================================================

const REPORT_TEMPLATES: Record<string, { name: string; sections: string[] }> = {
  standard: {
    name: "标准周报",
    sections: ["本周概览", "关键指标", "工作亮点", "问题与风险", "下周计划"],
  },
  marketing: {
    name: "营销周报",
    sections: ["渠道数据总览", "内容发布统计", "活动效果分析", "用户增长", "竞品动态", "下周策略"],
  },
  community: {
    name: "社区运营周报",
    sections: ["社群数据", "活跃度分析", "话题互动", "用户反馈", "下周运营计划"],
  },
};

interface GenerateRequest {
  week_start?: string;
  week_end?: string;
  template_id?: string;
  data_sources?: {
    source_name: string;
    metric_name: string;
    metric_value: number;
    metric_unit?: string;
    previous_value?: number;
  }[];
  extra_context?: string;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      return createSSEError("unauthorized", "请先登录");
    }

    const userId = authData.user.id;
    const body: GenerateRequest = await request.json().catch(() => ({}));

    const templateId = body.template_id || "standard";
    const template = REPORT_TEMPLATES[templateId] || REPORT_TEMPLATES.standard;

    // 计算周范围
    const now = new Date();
    const weekStart = body.week_start || getMonday(now);
    const weekEnd = body.week_end || getSunday(now);

    // 构建数据上下文
    let dataContext = "";
    if (body.data_sources?.length) {
      const bySource = new Map<string, typeof body.data_sources>();
      for (const ds of body.data_sources) {
        const arr = bySource.get(ds.source_name) || [];
        arr.push(ds);
        bySource.set(ds.source_name, arr);
      }

      for (const [source, metrics] of bySource) {
        dataContext += `\n### ${source}\n`;
        for (const m of metrics) {
          let line = `- ${m.metric_name}: ${m.metric_value}${m.metric_unit || ""}`;
          if (m.previous_value != null) {
            const change = ((m.metric_value - m.previous_value) / m.previous_value * 100);
            line += ` (环比 ${change > 0 ? "+" : ""}${change.toFixed(1)}%)`;
          }
          dataContext += line + "\n";
        }
      }
    }

    if (body.extra_context) {
      dataContext += `\n补充说明：${body.extra_context}\n`;
    }

    // System prompt
    const systemPrompt = `你是一位资深的运营总监，负责撰写高质量的周报。

格式要求：
- 周报模板：${template.name}
- 报告周期：${weekStart} ~ ${weekEnd}
- 包含以下章节：${template.sections.join("、")}
- 使用 Markdown 格式（标题 ##、列表、加粗、表格）
- 数据要精准呈现（包含环比变化分析）
- 语言简洁专业，有数据洞察和可操作的建议
- 字数：1500-3000 字

${dataContext ? `\n本周数据：${dataContext}` : "（用户将提供数据）"}`;

    const messages: DeepSeekMessage[] = [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `请根据上述数据生成 ${weekStart} 至 ${weekEnd} 的${template.name}。${body.data_sources?.length ? "" : "请基于常见的运营指标结构生成一份示例周报框架，标注需要填入的数据。"}`,
      },
    ];

    // 流式生成
    const stream = await chatCompletionStream(messages, { temperature: 0.5, max_tokens: 3000 });

    const admin = createAdminClient();

    // 保存数据源
    let reportId: string | null = null;
    if (body.data_sources?.length) {
      const { data: report } = await admin
        .from("weekly_reports")
        .insert({
          user_id: userId,
          title: `${template.name} (${weekStart} ~ ${weekEnd})`,
          week_start: weekStart,
          week_end: weekEnd,
          template_id: templateId,
          report_data: {},
          content: "",
          status: "draft",
        })
        .select("id")
        .single();

      if (report) {
        reportId = report.id;
        // 保存数据源
        await admin.from("report_data_sources").insert(
          (body.data_sources || []).map((ds) => ({
            report_id: report.id,
            source_name: ds.source_name,
            metric_name: ds.metric_name,
            metric_value: ds.metric_value,
            metric_unit: ds.metric_unit || "",
            previous_value: ds.previous_value || null,
          }))
        );
      }
    }

    const finalReportId = reportId;

    const sseStream = streamToSSE(stream, async (content, tokens) => {
      // 更新周报内容
      if (finalReportId) {
        await admin
          .from("weekly_reports")
          .update({ content, status: "published" })
          .eq("id", finalReportId);
      }

      await admin.from("api_usage_logs").insert({
        user_id: userId,
        endpoint: "weekly_report_generate",
        model: "deepseek-chat",
        tokens_in: systemPrompt.length,
        tokens_out: tokens || 0,
      });

      return {
        conversation_id: finalReportId || "",
        message_id: finalReportId || "",
        tokens: tokens || 0,
      };
    });

    return createSSEResponse(sseStream);
  } catch (error) {
    if (error instanceof DeepSeekError) {
      return createSSEError("ai_error", `AI 服务错误: ${error.message}`);
    }
    console.error("[weekly-report/generate] Error:", error);
    return createSSEError("server_error", error instanceof Error ? error.message : "服务器内部错误");
  }
}

function getMonday(d: Date): string {
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return d.toISOString().split("T")[0];
}

function getSunday(d: Date): string {
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 7);
  return d.toISOString().split("T")[0];
}
