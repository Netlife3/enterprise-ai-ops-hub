// ============================================================================
// Enterprise AI Operations Hub — 数据库类型定义
// 基于 PRD v1.0 第 7 节数据库设计，13 张表
//
// 更新方式：执行 supabase gen types typescript 自动生成
// ============================================================================

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export type UserRole = "admin" | "manager" | "operator";

export type BrandTone = "professional" | "friendly" | "humorous" | "authoritative" | "casual";

export type ConversationType = "chat" | "content_gen" | "campaign" | "kb_qa" | "weekly_report";

export type MessageRole = "user" | "assistant" | "system";

export type DocFileType = "pdf" | "markdown" | "txt" | "docx";

export type DocStatus = "processing" | "ready" | "error";

export type QaFeedback = "positive" | "negative";

export type ContentPlatform = "wechat" | "xiaohongshu" | "weibo" | "douyin" | "friends_circle" | "other";

export type CampaignCategory = "holiday" | "promotion" | "community" | "product_launch" | "other";

export type CampaignStatus = "draft" | "review" | "approved" | "archived";

export type ReportStatus = "draft" | "published";

// ---------------------------------------------------------------------------
// Table Row Types
// ---------------------------------------------------------------------------

/** profiles — 用户扩展信息 */
export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

/** brand_settings — 品牌配置 */
export interface BrandSettings {
  id: string;
  user_id: string;
  brand_name: string;
  tone: BrandTone;
  custom_tone: string | null;
  banned_words: string[];
  created_at: string;
  updated_at: string;
}

/** conversations — 对话会话 */
export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  conversation_type: ConversationType;
  created_at: string;
  updated_at: string;
}

/** messages — 对话消息 */
export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  token_count: number | null;
  metadata: MessageMetadata | null;
  created_at: string;
}

export interface MessageMetadata {
  references?: string[];
  model?: string;
  [key: string]: unknown;
}

/** knowledge_docs — 知识库文档 */
export interface KnowledgeDoc {
  id: string;
  user_id: string;
  title: string;
  file_type: DocFileType;
  file_url: string;
  file_size: number | null;
  status: DocStatus;
  chunk_count: number;
  tags: string[];
  created_at: string;
  updated_at: string;
}

/** knowledge_chunks — 文档分块（向量存储） */
export interface KnowledgeChunk {
  id: string;
  doc_id: string;
  user_id: string;
  chunk_index: number;
  content: string;
  embedding: number[] | null; // vector(1536)
  metadata: Record<string, unknown> | null;
  created_at: string;
}

/** knowledge_qa_logs — 知识问答日志 */
export interface KnowledgeQaLog {
  id: string;
  user_id: string;
  question: string;
  answer: string;
  source_chunks: string[];
  feedback: QaFeedback | null;
  created_at: string;
}

/** generated_contents — 生成内容存档 */
export interface GeneratedContent {
  id: string;
  user_id: string;
  conversation_id: string | null;
  title: string;
  platform: ContentPlatform;
  prompt: string;
  content: string;
  version: number;
  is_favorite: boolean;
  tags: string[];
  created_at: string;
}

/** campaign_templates — 活动模板 */
export interface CampaignTemplate {
  id: string;
  name: string;
  description: string | null;
  category: CampaignCategory;
  structure: CampaignTemplateStructure;
  is_default: boolean;
  created_at: string;
}

export interface CampaignTemplateStructure {
  sections: string[];
  [key: string]: unknown;
}

/** campaign_plans — 活动策划方案 */
export interface CampaignPlan {
  id: string;
  user_id: string;
  title: string;
  description: string;
  template_id: string | null;
  plan_content: CampaignPlanContent;
  status: CampaignStatus;
  created_at: string;
  updated_at: string;
}

export interface CampaignPlanContent {
  theme: string;
  mechanism: string;
  timeline: CampaignTimelineItem[];
  budget: CampaignBudget;
  risks: CampaignRisk[];
  promo_copy?: string;
  [key: string]: unknown;
}

export interface CampaignTimelineItem {
  phase: string;
  start: string;
  end: string;
  tasks: string[];
}

export interface CampaignBudget {
  total: number;
  breakdown: Record<string, number>;
}

export interface CampaignRisk {
  risk: string;
  mitigation: string;
}

/** weekly_reports — 周报 */
export interface WeeklyReport {
  id: string;
  user_id: string;
  title: string;
  week_start: string;
  week_end: string;
  report_data: WeeklyReportData;
  template_id: string | null;
  content: string;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
}

export interface WeeklyReportData {
  metrics: Record<string, number>;
  highlights: string[];
  lowlights: string[];
  ai_analysis: string;
  next_week_plan: string;
}

/** report_data_sources — 周报数据源 */
export interface ReportDataSource {
  id: string;
  report_id: string;
  source_name: string;
  metric_name: string;
  metric_value: number;
  metric_unit: string;
  previous_value: number | null;
  created_at: string;
}

/** api_usage_logs — API 用量日志 */
export interface ApiUsageLog {
  id: string;
  user_id: string;
  endpoint: string;
  model: string;
  tokens_in: number;
  tokens_out: number;
  latency_ms: number | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Composite / View Types
// ---------------------------------------------------------------------------

/** 对话 + 最新消息 */
export interface ConversationWithPreview extends Conversation {
  latest_message: string | null;
  message_count: number;
}

/** 生成内容 + 用户信息 */
export interface GeneratedContentWithUser extends GeneratedContent {
  profiles: Pick<Profile, "display_name" | "avatar_url"> | null;
}

/** 周报 + 数据源 */
export interface WeeklyReportWithSources extends WeeklyReport {
  data_sources: ReportDataSource[];
}

/** 活动方案 + 模板信息 */
export interface CampaignPlanWithTemplate extends CampaignPlan {
  campaign_templates: Pick<CampaignTemplate, "name" | "category"> | null;
}

// ---------------------------------------------------------------------------
// Supabase Database Schema Type
// ---------------------------------------------------------------------------

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at"> & { id?: string };
        Update: Partial<Omit<Profile, "id" | "created_at" | "updated_at">>;
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      brand_settings: {
        Row: BrandSettings;
        Insert: Omit<BrandSettings, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<BrandSettings, "id" | "created_at" | "updated_at">>;
        Relationships: [
          {
            foreignKeyName: "brand_settings_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      conversations: {
        Row: Conversation;
        Insert: Omit<Conversation, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Conversation, "id" | "created_at" | "updated_at">>;
        Relationships: [
          {
            foreignKeyName: "conversations_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      messages: {
        Row: Message;
        Insert: Omit<Message, "id" | "created_at">;
        Update: Partial<Omit<Message, "id" | "created_at">>;
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          }
        ];
      };
      knowledge_docs: {
        Row: KnowledgeDoc;
        Insert: Omit<KnowledgeDoc, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<KnowledgeDoc, "id" | "created_at" | "updated_at">>;
        Relationships: [
          {
            foreignKeyName: "knowledge_docs_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      knowledge_chunks: {
        Row: KnowledgeChunk;
        Insert: Omit<KnowledgeChunk, "id" | "created_at">;
        Update: Partial<Omit<KnowledgeChunk, "id" | "created_at">>;
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_doc_id_fkey";
            columns: ["doc_id"];
            referencedRelation: "knowledge_docs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "knowledge_chunks_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      knowledge_qa_logs: {
        Row: KnowledgeQaLog;
        Insert: Omit<KnowledgeQaLog, "id" | "created_at">;
        Update: Partial<Omit<KnowledgeQaLog, "id" | "created_at">>;
        Relationships: [
          {
            foreignKeyName: "knowledge_qa_logs_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      generated_contents: {
        Row: GeneratedContent;
        Insert: Omit<GeneratedContent, "id" | "created_at">;
        Update: Partial<Omit<GeneratedContent, "id" | "created_at">>;
        Relationships: [
          {
            foreignKeyName: "generated_contents_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "generated_contents_conversation_id_fkey";
            columns: ["conversation_id"];
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          }
        ];
      };
      campaign_templates: {
        Row: CampaignTemplate;
        Insert: Omit<CampaignTemplate, "id" | "created_at">;
        Update: Partial<Omit<CampaignTemplate, "id" | "created_at">>;
        Relationships: [];
      };
      campaign_plans: {
        Row: CampaignPlan;
        Insert: Omit<CampaignPlan, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<CampaignPlan, "id" | "created_at" | "updated_at">>;
        Relationships: [
          {
            foreignKeyName: "campaign_plans_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaign_plans_template_id_fkey";
            columns: ["template_id"];
            referencedRelation: "campaign_templates";
            referencedColumns: ["id"];
          }
        ];
      };
      weekly_reports: {
        Row: WeeklyReport;
        Insert: Omit<WeeklyReport, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<WeeklyReport, "id" | "created_at" | "updated_at">>;
        Relationships: [
          {
            foreignKeyName: "weekly_reports_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      report_data_sources: {
        Row: ReportDataSource;
        Insert: Omit<ReportDataSource, "id" | "created_at">;
        Update: Partial<Omit<ReportDataSource, "id" | "created_at">>;
        Relationships: [
          {
            foreignKeyName: "report_data_sources_report_id_fkey";
            columns: ["report_id"];
            referencedRelation: "weekly_reports";
            referencedColumns: ["id"];
          }
        ];
      };
      api_usage_logs: {
        Row: ApiUsageLog;
        Insert: Omit<ApiUsageLog, "id" | "created_at">;
        Update: Partial<Omit<ApiUsageLog, "id" | "created_at">>;
        Relationships: [
          {
            foreignKeyName: "api_usage_logs_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
