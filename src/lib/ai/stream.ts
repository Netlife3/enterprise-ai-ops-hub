import type {
  DeepSeekStreamChunk,
  ChatSSEEvent,
  ChatSSEDoneEvent,
} from "@/types/ai";

// ============================================================================
// SSE 流式响应工具
// ============================================================================

// SSE 行前缀
const SSE_PREFIX = "data: ";

// DeepSeek stream done marker
const STREAM_DONE = "[DONE]";

// ---------------------------------------------------------------------------
// parseStreamChunk — 解析单个 SSE 数据行
// ---------------------------------------------------------------------------

export function parseStreamChunk(line: string): DeepSeekStreamChunk | null {
  if (!line.startsWith(SSE_PREFIX)) return null;

  const data = line.slice(SSE_PREFIX.length).trim();
  if (!data || data === STREAM_DONE) return null;

  try {
    return JSON.parse(data) as DeepSeekStreamChunk;
  } catch {
    console.warn("[stream] Failed to parse chunk:", data.slice(0, 80));
    return null;
  }
}

// ---------------------------------------------------------------------------
// extractToken — 从 chunk 中提取 token
// ---------------------------------------------------------------------------

export function extractToken(chunk: DeepSeekStreamChunk): string | null {
  return chunk.choices?.[0]?.delta?.content ?? null;
}

// ---------------------------------------------------------------------------
// isStreamDone — 检查 chunk 是否表示流结束
// ---------------------------------------------------------------------------

export function isStreamDone(chunk: DeepSeekStreamChunk): boolean {
  return chunk.choices?.[0]?.finish_reason != null;
}

// ---------------------------------------------------------------------------
// streamToSSE — DeepSeek stream → SSE Response
// 将 DeepSeek 的流式响应转换为发送给前端的 SSE 事件流
// ---------------------------------------------------------------------------

export function streamToSSE(
  stream: ReadableStream<Uint8Array>,
  onDone: (content: string, tokens: number) => Promise<ChatSSEDoneEvent>
): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();

  let buffer = "";
  let fullContent = "";
  let totalTokens = 0;

  return new ReadableStream({
    async start(controller) {
      const reader = stream.getReader();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          // 保留最后一个不完整的行
          buffer = lines.pop() || "";

          for (const line of lines) {
            const chunk = parseStreamChunk(line);
            if (!chunk) continue;

            const token = extractToken(chunk);
            if (token) {
              fullContent += token;
              // 发送 token 事件
              const event: ChatSSEEvent = {
                type: "token",
                data: { token },
              };
              controller.enqueue(encoder.encode(formatSSE(event)));
            }

            if (chunk.usage?.total_tokens) {
              totalTokens = chunk.usage.total_tokens;
            }
          }
        }

        // 流结束 → 调用 onDone 获取持久化结果
        const doneData = await onDone(fullContent, totalTokens);
        const doneEvent: ChatSSEEvent = { type: "done", data: doneData };
        controller.enqueue(encoder.encode(formatSSE(doneEvent)));
      } catch (error) {
        const errorEvent: ChatSSEEvent = {
          type: "error",
          data: {
            error: "stream_error",
            message:
              error instanceof Error ? error.message : "Unknown stream error",
          },
        };
        controller.enqueue(encoder.encode(formatSSE(errorEvent)));
      } finally {
        reader.releaseLock();
        controller.close();
      }
    },
  });
}

// ---------------------------------------------------------------------------
// streamToString — 将 ReadableStream 收集为完整字符串
// ---------------------------------------------------------------------------

export async function streamToString(
  stream: ReadableStream<Uint8Array>
): Promise<{ content: string; tokens: number }> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let content = "";
  let tokens = 0;
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const chunk = parseStreamChunk(line);
        if (!chunk) continue;

        const token = extractToken(chunk);
        if (token) content += token;

        if (chunk.usage?.total_tokens) tokens = chunk.usage.total_tokens;
      }
    }
  } finally {
    reader.releaseLock();
  }

  return { content, tokens };
}

// ---------------------------------------------------------------------------
// createSSEResponse — 创建 SSE Response 对象
// ---------------------------------------------------------------------------

export function createSSEResponse(
  stream: ReadableStream<Uint8Array>
): Response {
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

// ---------------------------------------------------------------------------
// createSSEError — 创建 SSE 错误响应
// ---------------------------------------------------------------------------

export function createSSEError(
  error: string,
  message: string
): Response {
  const body = formatSSE({
    type: "error",
    data: { error, message },
  });

  return new Response(body, {
    status: 200, // SSE over HTTP can't use non-200
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
    },
  });
}

// ---------------------------------------------------------------------------
// formatSSE — 将事件格式化为 SSE 字符串
// ---------------------------------------------------------------------------

function formatSSE(event: ChatSSEEvent): string {
  const lines: string[] = [];

  if (event.type === "token") {
    lines.push(`event: token`);
    lines.push(`data: ${JSON.stringify(event.data)}`);
  } else if (event.type === "done") {
    lines.push(`event: done`);
    lines.push(`data: ${JSON.stringify(event.data)}`);
  } else if (event.type === "error") {
    lines.push(`event: error`);
    lines.push(`data: ${JSON.stringify(event.data)}`);
  }

  lines.push(""); // 空行结束事件
  return lines.join("\n");
}
