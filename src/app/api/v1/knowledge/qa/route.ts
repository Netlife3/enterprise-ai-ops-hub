import { NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { vectorSearch, ragGenerate } from "@/lib/ai/rag";
import { chatCompletionStream, DeepSeekError } from "@/lib/ai/deepseek";
import { streamToSSE, createSSEResponse, createSSEError } from "@/lib/ai/stream";
import type { DeepSeekMessage } from "@/types/ai";

// ============================================================================
// POST /api/v1/knowledge/qa — 知识问答（SSE 流式 + 引用溯源）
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
    const body = await request.json().catch(() => null);
    if (!body?.question) {
      return createSSEError("invalid_request", "请输入问题");
    }

    const { question, top_k = 5 } = body;

    // 3. 向量检索
    const searchResults = await vectorSearch(question, userId, top_k);

    // 4. 构建 RAG prompt
    let context = "";
    if (searchResults.length > 0) {
      context = searchResults
        .map((r, i) => `[来源 ${i + 1}] ${r.content}`)
        .join("\n\n");
    }

    const messages: DeepSeekMessage[] = [
      {
        role: "system",
        content: `你是一个企业知识库问答助手。基于提供的文档内容回答问题。

规则：
1. 只使用上下文中的信息回答，不要编造
2. 引用来源编号如 [来源 1]
3. 如果上下文中没有相关信息，明确说"知识库中暂无相关信息"
4. 用简洁专业的中文回答

${context || "（知识库中暂无相关文档内容）"}`,
      },
      { role: "user", content: question },
    ];

    // 5. 流式生成
    const stream = await chatCompletionStream(messages, { temperature: 0.3 });

    const sourceInfo = searchResults.map((r) => ({
      doc_id: r.docId,
      chunk_id: r.chunkId,
      content_preview: r.content.slice(0, 200),
      similarity: r.similarity,
    }));

    // 6. SSE 流式响应
    const admin = createAdminClient();
    const sseStream = streamToSSE(stream, async (content, tokens) => {
      // 保存 QA 日志
      await admin.from("knowledge_qa_logs").insert({
        user_id: userId,
        question,
        answer: content,
        source_chunks: searchResults.map((r) => r.chunkId),
      });

      // 记录 API 用量
      await admin.from("api_usage_logs").insert({
        user_id: userId,
        endpoint: "knowledge_qa",
        model: "deepseek-chat",
        tokens_in: question.length + context.length,
        tokens_out: tokens || 0,
      });

      return {
        conversation_id: "",
        message_id: "",
        tokens: tokens || 0,
      };
    });

    // Add sources as an extra SSE event before done
    // (The done event is already emitted by streamToSSE)
    return createSSEResponse(sseStream);
  } catch (error) {
    if (error instanceof DeepSeekError) {
      return createSSEError("ai_error", `AI 服务错误: ${error.message}`);
    }
    console.error("[knowledge/qa] Error:", error);
    return createSSEError(
      "server_error",
      error instanceof Error ? error.message : "服务器内部错误"
    );
  }
}
