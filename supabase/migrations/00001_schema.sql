-- ============================================================================
-- Enterprise AI Operations Hub — 数据库迁移 v1.0
-- 数据库: Supabase PostgreSQL 15 + pgvector
-- ============================================================================

-- 0. 扩展
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT,
  role          TEXT NOT NULL DEFAULT 'operator'
                CHECK (role IN ('admin', 'manager', 'operator')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 自动创建 profile 的触发器
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', NULL),
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'operator')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. brand_settings
CREATE TABLE IF NOT EXISTS public.brand_settings (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  brand_name    TEXT NOT NULL DEFAULT 'MyBrand',
  tone          TEXT NOT NULL DEFAULT 'professional'
                CHECK (tone IN ('professional', 'friendly', 'humorous', 'authoritative', 'casual')),
  custom_tone   TEXT,
  banned_words  TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- 3. conversations
CREATE TABLE IF NOT EXISTS public.conversations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title             TEXT NOT NULL DEFAULT '新对话',
  conversation_type TEXT NOT NULL DEFAULT 'chat'
                    CHECK (conversation_type IN ('chat', 'content_gen', 'campaign', 'kb_qa', 'weekly_report')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at DESC);

-- 4. messages
CREATE TABLE IF NOT EXISTS public.messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content         TEXT NOT NULL DEFAULT '',
  token_count     INTEGER,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at ASC);

-- 5. knowledge_docs
CREATE TABLE IF NOT EXISTS public.knowledge_docs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  file_type     TEXT NOT NULL CHECK (file_type IN ('pdf', 'markdown', 'txt', 'docx')),
  file_url      TEXT NOT NULL,
  file_size     INTEGER,
  status        TEXT NOT NULL DEFAULT 'processing'
                CHECK (status IN ('processing', 'ready', 'error')),
  chunk_count   INTEGER DEFAULT 0,
  tags          TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_knowledge_docs_user ON knowledge_docs(user_id);

-- 6. knowledge_chunks (pgvector)
CREATE TABLE IF NOT EXISTS public.knowledge_chunks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id        UUID NOT NULL REFERENCES public.knowledge_docs(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chunk_index   INTEGER NOT NULL,
  content       TEXT NOT NULL,
  embedding     vector(1536),
  metadata      JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chunks_doc ON knowledge_chunks(doc_id);
CREATE INDEX IF NOT EXISTS idx_chunks_embedding ON knowledge_chunks
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- 7. knowledge_qa_logs
CREATE TABLE IF NOT EXISTS public.knowledge_qa_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question      TEXT NOT NULL,
  answer        TEXT NOT NULL,
  source_chunks UUID[] DEFAULT '{}',
  feedback      TEXT CHECK (feedback IN ('positive', 'negative', NULL)),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. generated_contents
CREATE TABLE IF NOT EXISTS public.generated_contents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  title           TEXT NOT NULL DEFAULT '',
  platform        TEXT NOT NULL
                  CHECK (platform IN ('wechat', 'xiaohongshu', 'weibo', 'douyin', 'friends_circle', 'other')),
  prompt          TEXT NOT NULL,
  content         TEXT NOT NULL,
  version         INTEGER DEFAULT 1,
  is_favorite     BOOLEAN DEFAULT false,
  tags            TEXT[] DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_gen_contents_user ON generated_contents(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gen_contents_platform ON generated_contents(platform);

-- 9. campaign_templates
CREATE TABLE IF NOT EXISTS public.campaign_templates (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  description TEXT,
  category    TEXT NOT NULL
              CHECK (category IN ('holiday', 'promotion', 'community', 'product_launch', 'other')),
  structure   JSONB NOT NULL DEFAULT '{}',
  is_default  BOOLEAN DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 预设模板数据（跳过已存在的）
INSERT INTO public.campaign_templates (name, description, category, structure, is_default)
SELECT '节日活动模板', '适用于传统节日和电商大促的通用活动模板', 'holiday', '{"sections":["活动主题","目标设定","目标用户","活动机制","执行排期","预算分配","风险预案","宣传策略"]}', true
WHERE NOT EXISTS (SELECT 1 FROM public.campaign_templates WHERE name = '节日活动模板');

INSERT INTO public.campaign_templates (name, description, category, structure, is_default)
SELECT '社区互动模板', '适用于社群活跃度和用户粘性提升的活动模板', 'community', '{"sections":["活动主题","互动机制","激励设计","社群运营计划","内容日历","数据指标","风险预案"]}', true
WHERE NOT EXISTS (SELECT 1 FROM public.campaign_templates WHERE name = '社区互动模板');

INSERT INTO public.campaign_templates (name, description, category, structure, is_default)
SELECT '产品发布模板', '适用于新产品或功能上线的推广活动模板', 'product_launch', '{"sections":["产品亮点","目标市场","发布策略","渠道计划","时间线","预算","成功指标","风险预案"]}', true
WHERE NOT EXISTS (SELECT 1 FROM public.campaign_templates WHERE name = '产品发布模板');

INSERT INTO public.campaign_templates (name, description, category, structure, is_default)
SELECT '促销活动模板', '适用于短期促销和转化的活动模板', 'promotion', '{"sections":["促销主题","优惠策略","目标用户","渠道选择","执行计划","预算","预期ROI","风险控制"]}', true
WHERE NOT EXISTS (SELECT 1 FROM public.campaign_templates WHERE name = '促销活动模板');

-- 10. campaign_plans
CREATE TABLE IF NOT EXISTS public.campaign_plans (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  template_id   UUID REFERENCES public.campaign_templates(id) ON DELETE SET NULL,
  plan_content  JSONB NOT NULL DEFAULT '{}',
  status        TEXT NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft', 'review', 'approved', 'archived')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. weekly_reports
CREATE TABLE IF NOT EXISTS public.weekly_reports (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL DEFAULT '周报',
  week_start    DATE NOT NULL,
  week_end      DATE NOT NULL,
  report_data   JSONB NOT NULL DEFAULT '{}',
  template_id   TEXT,
  content       TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft', 'published')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_user ON weekly_reports(user_id, week_start DESC);

-- 12. report_data_sources
CREATE TABLE IF NOT EXISTS public.report_data_sources (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id      UUID NOT NULL REFERENCES public.weekly_reports(id) ON DELETE CASCADE,
  source_name    TEXT NOT NULL,
  metric_name    TEXT NOT NULL,
  metric_value   NUMERIC NOT NULL,
  metric_unit    TEXT DEFAULT '',
  previous_value NUMERIC,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. api_usage_logs
CREATE TABLE IF NOT EXISTS public.api_usage_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint      TEXT NOT NULL,
  model         TEXT NOT NULL,
  tokens_in     INTEGER DEFAULT 0,
  tokens_out    INTEGER DEFAULT 0,
  latency_ms    INTEGER,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_api_usage_user ON api_usage_logs(user_id, created_at DESC);

-- 14. updated_at 触发器
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY['profiles', 'brand_settings', 'conversations', 'knowledge_docs', 'campaign_plans', 'weekly_reports'])
  LOOP
    EXECUTE format('
      DROP TRIGGER IF EXISTS update_%1$s_updated_at ON public.%1$I;
      CREATE TRIGGER update_%1$s_updated_at
        BEFORE UPDATE ON public.%1$I
        FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
    ', tbl);
  END LOOP;
END;
$$ LANGUAGE plpgsql;
