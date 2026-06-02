import {
  DEEPSEEK_CONFIG,
  type DeepSeekChatRequest,
  type DeepSeekChatResponse,
  type DeepSeekMessage,
} from "@/types/ai";

// ============================================================================
// DeepSeek API 客户端
// ============================================================================

const DEEPSEEK_BASE_URL =
  process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1";

function getApiKey(): string {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) {
    throw new Error(
      "DEEPSEEK_API_KEY is not configured. Please add it to .env.local"
    );
  }
  return key;
}

// ---------------------------------------------------------------------------
// Chat Completion（非流式）
// ---------------------------------------------------------------------------

export async function chatCompletion(
  messages: DeepSeekMessage[],
  options?: Partial<{
    temperature: number;
    max_tokens: number;
    top_p: number;
  }>
): Promise<DeepSeekChatResponse> {
  const apiKey = getApiKey();

  const body: DeepSeekChatRequest = {
    model: DEEPSEEK_CONFIG.model,
    messages,
    stream: false,
    temperature: options?.temperature ?? DEEPSEEK_CONFIG.temperature,
    max_tokens: options?.max_tokens ?? DEEPSEEK_CONFIG.max_tokens,
    top_p: options?.top_p ?? DEEPSEEK_CONFIG.top_p,
  };

  const response = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000), // 60s timeout
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new DeepSeekError(response.status, errorText);
  }

  return response.json();
}

// ---------------------------------------------------------------------------
// Chat Completion（流式）
// ---------------------------------------------------------------------------

export async function chatCompletionStream(
  messages: DeepSeekMessage[],
  options?: Partial<{
    temperature: number;
    max_tokens: number;
    top_p: number;
  }>
): Promise<ReadableStream<Uint8Array>> {
  const apiKey = getApiKey();

  const body: DeepSeekChatRequest = {
    model: DEEPSEEK_CONFIG.model,
    messages,
    stream: true,
    temperature: options?.temperature ?? DEEPSEEK_CONFIG.temperature,
    max_tokens: options?.max_tokens ?? DEEPSEEK_CONFIG.max_tokens,
    top_p: options?.top_p ?? DEEPSEEK_CONFIG.top_p,
  };

  const response = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120000), // 2min timeout for streaming
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new DeepSeekError(response.status, errorText);
  }

  if (!response.body) {
    throw new DeepSeekError(0, "No response body received");
  }

  return response.body;
}

// ---------------------------------------------------------------------------
// 错误处理
// ---------------------------------------------------------------------------

export class DeepSeekError extends Error {
  status: number;

  constructor(status: number, message: string) {
    const parsed = tryParseError(message);
    super(parsed);
    this.name = "DeepSeekError";
    this.status = status;
  }
}

function tryParseError(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    return parsed?.error?.message || parsed?.message || raw;
  } catch {
    // 可能是 JSON 解析错误
    if (raw.includes("rate_limit")) return "请求过于频繁，请稍后重试";
    if (raw.includes("insufficient_quota")) return "API 额度不足";
    if (raw.includes("invalid_api_key")) return "API Key 无效";
    if (raw.includes("timeout")) return "请求超时，请重试";
    return raw || "未知错误";
  }
}

// ---------------------------------------------------------------------------
// Embedding（向量化）
// ---------------------------------------------------------------------------

export async function createEmbedding(text: string): Promise<number[]> {
  const apiKey = getApiKey();

  const response = await fetch(`${DEEPSEEK_BASE_URL}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      input: text,
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new DeepSeekError(response.status, errorText);
  }

  const data = await response.json();
  return data.data?.[0]?.embedding ?? [];
}

export async function createEmbeddings(
  texts: string[]
): Promise<number[][]> {
  const apiKey = getApiKey();

  const response = await fetch(`${DEEPSEEK_BASE_URL}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      input: texts,
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new DeepSeekError(response.status, errorText);
  }

  const data = await response.json();
  return data.data?.map((d: { embedding: number[] }) => d.embedding) ?? [];
}
