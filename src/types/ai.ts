// ============================================================================
// AI / Chat 类型定义
// ============================================================================

// ---------------------------------------------------------------------------
// DeepSeek API 类型
// ---------------------------------------------------------------------------

export type DeepSeekRole = "system" | "user" | "assistant";

export interface DeepSeekMessage {
  role: DeepSeekRole;
  content: string;
}

export interface DeepSeekChatRequest {
  model: string;
  messages: DeepSeekMessage[];
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
}

export interface DeepSeekChatChoice {
  index: number;
  message: {
    role: DeepSeekRole;
    content: string;
  };
  finish_reason: "stop" | "length" | "content_filter" | null;
}

export interface DeepSeekUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface DeepSeekChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: DeepSeekChatChoice[];
  usage: DeepSeekUsage;
}

// ---------------------------------------------------------------------------
// SSE Stream Chunk 类型
// ---------------------------------------------------------------------------

export interface DeepSeekStreamChoice {
  index: number;
  delta: {
    role?: DeepSeekRole;
    content?: string;
  };
  finish_reason: string | null;
}

export interface DeepSeekStreamChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: DeepSeekStreamChoice[];
  usage?: DeepSeekUsage;
}

// ---------------------------------------------------------------------------
// Chat API 请求/响应类型（/api/v1/chat）
// ---------------------------------------------------------------------------

export interface ChatRequest {
  conversation_id?: string;
  message: string;
  context_type?: "chat" | "content_gen" | "campaign" | "kb_qa";
}

export interface ChatSSETokenEvent {
  token: string;
}

export interface ChatSSEDoneEvent {
  conversation_id: string;
  message_id: string;
  tokens: number;
}

export interface ChatSSEErrorEvent {
  error: string;
  message: string;
}

export type ChatSSEEvent =
  | { type: "token"; data: ChatSSETokenEvent }
  | { type: "done"; data: ChatSSEDoneEvent }
  | { type: "error"; data: ChatSSEErrorEvent };

// ---------------------------------------------------------------------------
// 内容生成 API 类型
// ---------------------------------------------------------------------------

export type ContentPlatform =
  | "wechat"
  | "xiaohongshu"
  | "weibo"
  | "douyin"
  | "friends_circle";

export interface ContentGenerateRequest {
  topic: string;
  platform: ContentPlatform;
  tone_override?: string;
  reference_material?: string;
  word_count?: number;
}

// ---------------------------------------------------------------------------
// AI 配置
// ---------------------------------------------------------------------------

export interface AIModelConfig {
  model: string;
  temperature: number;
  max_tokens: number;
  top_p: number;
}

export const DEEPSEEK_CONFIG: AIModelConfig = {
  model: "deepseek-chat",
  temperature: 0.7,
  max_tokens: 4096,
  top_p: 0.9,
};

export const DEEPSEEK_EMBEDDING_CONFIG = {
  model: "deepseek-chat", // DeepSeek uses same model for embeddings
  dimensions: 1536,
};
