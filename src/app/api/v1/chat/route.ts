import { NextRequest } from "next/server";
import { chatCompletionStream, DeepSeekError } from "@/lib/ai/deepseek";
import { streamToSSE, createSSEResponse, createSSEError } from "@/lib/ai/stream";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ChatRequest, DeepSeekMessage } from "@/types/ai";
import type { ConversationType } from "@/types/database";

// ============================================================================
// POST /api/v1/chat — AI 对话（SSE 流式）
// ============================================================================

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
    const body: ChatRequest = await request.json().catch(() => null);
    if (!body?.message) {
      return createSSEError("invalid_request", "消息不能为空");
    }

    const { conversation_id, message, context_type = "chat" } = body;

    // 3. 获取或创建对话
    const admin = createAdminClient();
    let conversationId = conversation_id;

    if (conversationId) {
      // 验证对话属于当前用户
      const { data: conv } = await admin
        .from("conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", userId)
        .single();

      if (!conv) {
        return createSSEError("not_found", "对话不存在");
      }
    } else {
      // 创建新对话
      const { data: newConv, error: convError } = await admin
        .from("conversations")
        .insert({
          user_id: userId,
          title: message.slice(0, 50) + (message.length > 50 ? "..." : ""),
          conversation_type: getConversationType(context_type),
        })
        .select("id")
        .single();

      if (convError || !newConv) {
        return createSSEError("server_error", "创建对话失败");
      }

      conversationId = newConv.id;
    }

    // 4. 构建消息历史
    const { data: historyMessages } = await admin
      .from("messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(20);

    const messages: DeepSeekMessage[] = [
      {
        role: "system",
        content: getSystemPrompt(context_type),
      },
      ...(historyMessages ?? []).map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      { role: "user", content: message },
    ];

    // 5. 保存用户消息
    const userMsgPromise = admin.from("messages").insert({
      conversation_id: conversationId,
      role: "user",
      content: message,
    });

    // 6. 保存用户消息 + 获取 AI 流式响应
    const stream = await chatCompletionStream(messages);
    await userMsgPromise;

    // 7. 更新对话 updated_at
    await admin
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId);

    // 8. 流式响应（onDone 回调在流结束后保存 assistant 消息）
    const sseStream = streamToSSE(stream, async (content, tokens) => {
      const { data: savedMsg } = await admin
        .from("messages")
        .insert({
          conversation_id: conversationId!,
          role: "assistant",
          content,
          token_count: tokens || null,
          metadata: { model: "deepseek-chat", context_type },
        })
        .select("id")
        .single();

      // 日志 API 用量
      await admin.from("api_usage_logs").insert({
        user_id: userId,
        endpoint: "chat",
        model: "deepseek-chat",
        tokens_in: messages.reduce((sum, m) => sum + m.content.length, 0),
        tokens_out: tokens || 0,
      });

      return {
        conversation_id: conversationId!,
        message_id: savedMsg?.id || "",
        tokens: tokens || 0,
      };
    });

    return createSSEResponse(sseStream);
  } catch (error) {
    if (error instanceof DeepSeekError) {
      return createSSEError(
        "ai_error",
        `AI 服务错误 (${error.status}): ${error.message}`
      );
    }

    console.error("[chat] Unexpected error:", error);
    return createSSEError(
      "server_error",
      error instanceof Error ? error.message : "服务器内部错误"
    );
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getConversationType(
  context_type: ChatRequest["context_type"]
): ConversationType {
  switch (context_type) {
    case "content_gen":
      return "content_gen";
    case "campaign":
      return "campaign";
    case "kb_qa":
      return "kb_qa";
    default:
      return "chat";
  }
}

function getSystemPrompt(
  context_type: ChatRequest["context_type"]
): string {
  const base =
    "你是一位专业的企业运营助手，拥有丰富的运营经验和行业知识。用简洁、专业的中文回答问题。";

  switch (context_type) {
    case "content_gen":
      return `${base}\n你擅长内容创作，熟悉各大社交媒体平台的写作风格和最佳实践。根据用户需求生成高质量、符合平台调性的内容。`;
    case "campaign":
      return `${base}\n你擅长活动策划，能够设计完整的活动方案，包括主题、机制、排期、预算和风险预案。`;
    case "kb_qa":
      return `${base}\n你基于提供的知识库文档回答问题。如果知识库中没有相关信息，请明确告知用户，不要编造内容。`;
    default:
      return base;
  }
}
