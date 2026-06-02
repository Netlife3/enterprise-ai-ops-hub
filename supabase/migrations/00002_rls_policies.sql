-- ============================================================================
-- Enterprise AI Operations Hub — RLS 安全策略
-- ============================================================================

-- 辅助函数
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS profiles_insert ON public.profiles;
CREATE POLICY profiles_insert ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS profiles_update ON public.profiles;
CREATE POLICY profiles_update ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS profiles_delete ON public.profiles;
CREATE POLICY profiles_delete ON public.profiles FOR DELETE USING (auth.uid() = id);

-- brand_settings
ALTER TABLE public.brand_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS brand_settings_all ON public.brand_settings;
CREATE POLICY brand_settings_all ON public.brand_settings FOR ALL USING (auth.uid() = user_id);

-- conversations
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS conversations_all ON public.conversations;
CREATE POLICY conversations_all ON public.conversations FOR ALL USING (auth.uid() = user_id);

-- messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS messages_select ON public.messages;
CREATE POLICY messages_select ON public.messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.conversations WHERE conversations.id = messages.conversation_id AND conversations.user_id = auth.uid())
);
DROP POLICY IF EXISTS messages_insert ON public.messages;
CREATE POLICY messages_insert ON public.messages FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.conversations WHERE conversations.id = messages.conversation_id AND conversations.user_id = auth.uid())
);
DROP POLICY IF EXISTS messages_update ON public.messages;
CREATE POLICY messages_update ON public.messages FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.conversations WHERE conversations.id = messages.conversation_id AND conversations.user_id = auth.uid())
);
DROP POLICY IF EXISTS messages_delete ON public.messages;
CREATE POLICY messages_delete ON public.messages FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.conversations WHERE conversations.id = messages.conversation_id AND conversations.user_id = auth.uid())
);

-- knowledge_docs
ALTER TABLE public.knowledge_docs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS knowledge_docs_all ON public.knowledge_docs;
CREATE POLICY knowledge_docs_all ON public.knowledge_docs FOR ALL USING (auth.uid() = user_id);

-- knowledge_chunks
ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS knowledge_chunks_select ON public.knowledge_chunks;
CREATE POLICY knowledge_chunks_select ON public.knowledge_chunks FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.knowledge_docs WHERE knowledge_docs.id = knowledge_chunks.doc_id AND knowledge_docs.user_id = auth.uid())
);
DROP POLICY IF EXISTS knowledge_chunks_insert ON public.knowledge_chunks;
CREATE POLICY knowledge_chunks_insert ON public.knowledge_chunks FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.knowledge_docs WHERE knowledge_docs.id = knowledge_chunks.doc_id AND knowledge_docs.user_id = auth.uid())
);
DROP POLICY IF EXISTS knowledge_chunks_update ON public.knowledge_chunks;
CREATE POLICY knowledge_chunks_update ON public.knowledge_chunks FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.knowledge_docs WHERE knowledge_docs.id = knowledge_chunks.doc_id AND knowledge_docs.user_id = auth.uid())
);
DROP POLICY IF EXISTS knowledge_chunks_delete ON public.knowledge_chunks;
CREATE POLICY knowledge_chunks_delete ON public.knowledge_chunks FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.knowledge_docs WHERE knowledge_docs.id = knowledge_chunks.doc_id AND knowledge_docs.user_id = auth.uid())
);

-- knowledge_qa_logs
ALTER TABLE public.knowledge_qa_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS knowledge_qa_logs_all ON public.knowledge_qa_logs;
CREATE POLICY knowledge_qa_logs_all ON public.knowledge_qa_logs FOR ALL USING (auth.uid() = user_id);

-- generated_contents
ALTER TABLE public.generated_contents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS generated_contents_all ON public.generated_contents;
CREATE POLICY generated_contents_all ON public.generated_contents FOR ALL USING (auth.uid() = user_id);

-- campaign_plans
ALTER TABLE public.campaign_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS campaign_plans_all ON public.campaign_plans;
CREATE POLICY campaign_plans_all ON public.campaign_plans FOR ALL USING (auth.uid() = user_id);

-- campaign_templates (所有人可读，admin 可写)
ALTER TABLE public.campaign_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS campaign_templates_select ON public.campaign_templates;
CREATE POLICY campaign_templates_select ON public.campaign_templates FOR SELECT USING (true);
DROP POLICY IF EXISTS campaign_templates_insert ON public.campaign_templates;
CREATE POLICY campaign_templates_insert ON public.campaign_templates FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS campaign_templates_update ON public.campaign_templates;
CREATE POLICY campaign_templates_update ON public.campaign_templates FOR UPDATE USING (public.is_admin());
DROP POLICY IF EXISTS campaign_templates_delete ON public.campaign_templates;
CREATE POLICY campaign_templates_delete ON public.campaign_templates FOR DELETE USING (public.is_admin());

-- weekly_reports
ALTER TABLE public.weekly_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS weekly_reports_all ON public.weekly_reports;
CREATE POLICY weekly_reports_all ON public.weekly_reports FOR ALL USING (auth.uid() = user_id);

-- report_data_sources
ALTER TABLE public.report_data_sources ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS report_data_sources_select ON public.report_data_sources;
CREATE POLICY report_data_sources_select ON public.report_data_sources FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.weekly_reports WHERE weekly_reports.id = report_data_sources.report_id AND weekly_reports.user_id = auth.uid())
);
DROP POLICY IF EXISTS report_data_sources_insert ON public.report_data_sources;
CREATE POLICY report_data_sources_insert ON public.report_data_sources FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.weekly_reports WHERE weekly_reports.id = report_data_sources.report_id AND weekly_reports.user_id = auth.uid())
);
DROP POLICY IF EXISTS report_data_sources_update ON public.report_data_sources;
CREATE POLICY report_data_sources_update ON public.report_data_sources FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.weekly_reports WHERE weekly_reports.id = report_data_sources.report_id AND weekly_reports.user_id = auth.uid())
);
DROP POLICY IF EXISTS report_data_sources_delete ON public.report_data_sources;
CREATE POLICY report_data_sources_delete ON public.report_data_sources FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.weekly_reports WHERE weekly_reports.id = report_data_sources.report_id AND weekly_reports.user_id = auth.uid())
);

-- api_usage_logs
ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS api_usage_logs_select ON public.api_usage_logs;
CREATE POLICY api_usage_logs_select ON public.api_usage_logs FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS api_usage_logs_insert ON public.api_usage_logs;
CREATE POLICY api_usage_logs_insert ON public.api_usage_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
