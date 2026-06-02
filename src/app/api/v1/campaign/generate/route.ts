import { NextRequest } from "next/server";
import { chatCompletionStream, DeepSeekError } from "@/lib/ai/deepseek";
import { streamToSSE, createSSEResponse, createSSEError } from "@/lib/ai/stream";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DeepSeekMessage } from "@/types/ai";

// ============================================================================
// POST /api/v1/campaign/generate — 生成活动方案（SSE 流式）
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      return createSSEError("unauthorized", "请先登录");
    }

    const userId = authData.user.id;
    const body = await request.json().catch(() => ({}));
    const {
      title = "新活动",
      description = "",
      category = "promotion",
      budget = 0,
      target_audience = "",
      goals = "",
      timeline_start = "",
      timeline_end = "",
      reference_content = "",
    } = body;

    const systemPrompt = `你是一位资深的活动策划专家。请为以下活动需求生成一份结构化的活动策划方案。

活动信息：
- 活动名称：${title}
- 活动类型：${category}
- 目标用户：${target_audience || "未指定"}
- 活动目标：${goals || "未指定"}
- 预算：${budget ? `¥${budget}` : "未指定"}
- 时间范围：${timeline_start ? `${timeline_start} ~ ${timeline_end}` : "未指定"}
- 需求描述：${description || "无"}
${reference_content ? `\n参考资料：${reference_content}` : ""}

请生成一份结构化的活动方案，使用 Markdown 格式，包含以下章节：

## 活动主题
## 活动目标（量化指标）
## 目标用户画像
## 活动机制与玩法
## 执行排期（按阶段列出时间线和任务）
## 预算分配（含细项拆解）
## 预期效果与ROI
## 风险与应对预案
## 推广策略`;

    const messages: DeepSeekMessage[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: `请为"${title}"生成一份完整的活动策划方案。${description ? `需求：${description}` : ""}` },
    ];

    const stream = await chatCompletionStream(messages, { temperature: 0.7, max_tokens: 3000 });
    const admin = createAdminClient();

    // 创建方案记录
    const { data: plan } = await admin
      .from("campaign_plans")
      .insert({
        user_id: userId,
        title,
        description: description || title,
        plan_content: {},
        status: "draft",
      })
      .select("id")
      .single();

    const planId = plan?.id || "";

    const sseStream = streamToSSE(stream, async (content, tokens) => {
      await admin
        .from("campaign_plans")
        .update({
          plan_content: { title, description, generated_content: content },
          status: "review",
          updated_at: new Date().toISOString(),
        })
        .eq("id", planId);

      await admin.from("api_usage_logs").insert({
        user_id: userId,
        endpoint: "campaign_generate",
        model: "deepseek-chat",
        tokens_in: systemPrompt.length,
        tokens_out: tokens || 0,
      });

      return { conversation_id: planId, message_id: planId, tokens: tokens || 0 };
    });

    return createSSEResponse(sseStream);
  } catch (error) {
    if (error instanceof DeepSeekError) {
      return createSSEError("ai_error", `AI 服务错误: ${error.message}`);
    }
    console.error("[campaign/generate] Error:", error);
    return createSSEError("server_error", error instanceof Error ? error.message : "服务器内部错误");
  }
}
