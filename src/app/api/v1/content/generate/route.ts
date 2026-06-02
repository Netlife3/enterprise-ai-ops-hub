import { NextRequest } from "next/server";
import { chatCompletionStream, DeepSeekError } from "@/lib/ai/deepseek";
import { streamToSSE, createSSEResponse, createSSEError } from "@/lib/ai/stream";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ContentGenerateRequest, DeepSeekMessage } from "@/types/ai";

// ============================================================================
// POST /api/v1/content/generate — 内容生成（SSE 流式）
// ============================================================================

const PLATFORM_CONTEXT: Record<string, { name: string; style: string; limit: number }> = {
  wechat: { name: "微信公众号", style: "正式专业，段落分明，适合深度阅读，可包含引导关注和点赞", limit: 2000 },
  xiaohongshu: { name: "小红书", style: "活泼亲切，多用emoji，分点列举，包含话题标签#，适合种草分享", limit: 1000 },
  weibo: { name: "微博", style: "精炼有力，善用话题#话题名#，140字核心+长图扩展，适合热点传播", limit: 2000 },
  douyin: { name: "抖音", style: "口语化强，节奏快，善用热梗，前3秒抓眼球，包含互动引导", limit: 500 },
  friends_circle: { name: "朋友圈", style: "亲切自然，个人口吻，简短有力，可配图说明", limit: 500 },
};

export async function POST(request: NextRequest) {
  try {
    // 1. 认证
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      return createSSEError("unauthorized", "请先登录");
    }

    const userId = authData.user.id;

    // 2. 解析请求
    const body: ContentGenerateRequest = await request.json().catch(() => null);
    if (!body?.topic) {
      return createSSEError("invalid_request", "请输入内容主题");
    }
    if (!body?.platform || !PLATFORM_CONTEXT[body.platform]) {
      return createSSEError("invalid_request", "请选择有效的发布平台");
    }

    const { topic, platform, tone_override, reference_material, word_count } = body;
    const platformInfo = PLATFORM_CONTEXT[platform];

    // 3. 获取品牌设置
    const admin = createAdminClient();
    const { data: brand } = await admin
      .from("brand_settings")
      .select("brand_name, tone")
      .eq("user_id", userId)
      .single();

    const tone = tone_override || brand?.tone || "professional";
    const toneDesc: Record<string, string> = {
      professional: "正式专业",
      friendly: "亲切友好",
      humorous: "幽默风趣",
      authoritative: "权威可信",
      casual: "轻松随意",
    };
    const toneLabel = toneDesc[tone] || "专业";

    // 4. 构建 prompt
    const systemPrompt = `你是一位专业的内容运营专家，擅长为${platformInfo.name}创作高质量内容。

写作要求：
- 风格：${platformInfo.style}
- 语气：${toneLabel}
- 字数：${word_count || platformInfo.limit} 字以内
- 根据平台特性调整结构和语言风格
- 内容要有吸引力、有价值、适合目标受众
- 使用 Markdown 格式输出（标题、列表、加粗等）
${reference_material ? `\n参考素材：\n${reference_material}` : ""}`;

    const messages: DeepSeekMessage[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: topic },
    ];

    // 5. 获取流式响应
    const stream = await chatCompletionStream(messages);

    // 6. 构建 SSE 响应（保存结果在 onDone 回调）
    const sseStream = streamToSSE(stream, async (content, tokens) => {
      // 推导标题
      const title = topic.slice(0, 40) + (topic.length > 40 ? "..." : "");

      const { data: saved } = await admin
        .from("generated_contents")
        .insert({
          user_id: userId,
          title,
          platform: platform as "wechat" | "xiaohongshu" | "weibo" | "douyin" | "friends_circle" | "other",
          prompt: topic,
          content,
          version: 1,
          tags: [platform],
        })
        .select("id")
        .single();

      // 日志 API 用量
      await admin.from("api_usage_logs").insert({
        user_id: userId,
        endpoint: "content_generate",
        model: "deepseek-chat",
        tokens_in: topic.length,
        tokens_out: tokens || 0,
      });

      return {
        conversation_id: saved?.id || "",
        message_id: saved?.id || "",
        tokens: tokens || 0,
      };
    });

    return createSSEResponse(sseStream);
  } catch (error) {
    if (error instanceof DeepSeekError) {
      return createSSEError("ai_error", `AI 服务错误: ${error.message}`);
    }
    console.error("[content/generate] Error:", error);
    return createSSEError("server_error", error instanceof Error ? error.message : "服务器内部错误");
  }
}
