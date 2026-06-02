# Enterprise AI Operations Hub — 产品需求文档 (PRD)

> **版本**: v1.0  
> **日期**: 2026-06-01  
> **作者**: AI PM + Tech Lead  
> **状态**: Draft → Review  

---

## 目录

1. [产品定位](#1-产品定位)
2. [用户画像](#2-用户画像)
3. [核心用户场景](#3-核心用户场景)
4. [MVP 范围](#4-mvp-范围)
5. [功能优先级](#5-功能优先级)
6. [页面结构图](#6-页面结构图)
7. [数据库设计](#7-数据库设计)
8. [技术架构图](#8-技术架构图)
9. [API 设计](#9-api-设计)
10. [三周开发计划](#10-三周开发计划)
11. [风险评估](#11-风险评估)

---

## 1. 产品定位

### 一句话定位

> **面向企业运营团队的 AI 协同中台——用自然语言驱动内容生成、活动策划、知识问答、数据分析与周报自动化。**

### 产品愿景

让每一位运营人员拥有一个 **AI 运营副驾驶**（AI Co-pilot），将重复性、知识密集型的运营工作自动化，让运营回归策略与创意。

### 与通用 AI 聊天工具的区别

| 维度 | 通用 AI Chat | Enterprise AI Ops Hub |
|------|-------------|----------------------|
| 上下文 | 单轮对话，无业务记忆 | 持久化的企业知识库 + 用户画像 |
| 输出格式 | 自由文本 | 结构化输出（周报模板、活动方案模板） |
| 协作 | 单人使用 | 多角色协作 + 审批流 |
| 数据闭环 | 无 | 内容发布 → 效果回收 → 优化建议 |
| 安全 | 无权限控制 | RBAC + 数据隔离 |

### 核心价值主张

- **效率提升 10x**：周报生成从 2 小时 → 2 分钟
- **质量一致性**：所有输出遵循企业品牌调性与模板规范
- **知识沉淀**：运营经验从人脑迁移至知识库，不因人员流动而流失

---

## 2. 用户画像

### Persona A：内容运营专员 (Content Operator)

| 属性 | 描述 |
|------|------|
| 年龄 | 24–30 |
| 日常工作 | 公众号推文、社群文案、海报文案、短视频脚本 |
| 痛点 | 灵感枯竭、多平台适配费时、品牌调性难以统一 |
| 核心需求 | 一键生成多平台适配内容，保持品牌 voice 一致 |
| 使用频率 | 每日，5–10 次内容生成请求 |

### Persona B：社区运营经理 (Community Manager)

| 属性 | 描述 |
|------|------|
| 年龄 | 26–35 |
| 日常工作 | 活动策划、社群话题引导、用户 FAQ 回复 |
| 痛点 | 重复回答相同问题、活动方案撰写耗时、无法快速复用历史活动经验 |
| 核心需求 | 知识库问答、活动方案自动生成、历史活动效果对比 |
| 使用频率 | 每日，知识问答 20+ 次，活动策划 2–3 次/周 |

### Persona C：运营总监 (Operations Director)

| 属性 | 描述 |
|------|------|
| 年龄 | 30–40 |
| 日常工作 | 周报汇总、数据分析、团队绩效评估、策略决策 |
| 痛点 | 数据分散在多个平台、周报汇总耗时 2–4 小时、缺乏数据驱动洞察 |
| 核心需求 | 自动周报生成、跨渠道数据聚合、异常检测与预警 |
| 使用频率 | 每周 2–3 次，集中在周一/月末 |

---

## 3. 核心用户场景

### 场景 1：周一早晨的周报生成

> **Persona C (运营总监)** 周一 9:00 打开平台 → 选择「生成周报」→ 系统自动聚合上周所有运营数据（公众号阅读量、社群活跃度、活动参与人数）→ AI 分析数据趋势 → 生成结构化周报初稿 → 总监微调确认 → 一键导出 PDF/发送至企业微信群。

**技术关键词**：数据聚合、NL2SQL、结构化输出、定时任务

### 场景 2：活动策划从 0 到 1

> **Persona B (社区经理)** 需要策划七夕活动 → 输入「七夕社区互动活动，预算 5000 以内，目标提升 DAU 15%」→ 系统检索知识库中历史七夕活动 → 结合当前社区数据 → 生成包含「活动主题、玩法机制、执行排期、预算分配、风险预案」的完整方案 → 一键生成配套宣传物料文案。

**技术关键词**：RAG 检索增强、多轮对话、模板引擎

### 场景 3：知识库问答 — 新人秒变老手

> **Persona B (社区经理)** 被用户问到「如何申请退费」→ 在平台输入问题 → 系统从企业知识库（SOP 文档、FAQ、培训材料）检索 → 3 秒返回标准答案 + 引用来源 → 一键复制发送。

**技术关键词**：RAG、向量检索、文档解析、引用溯源

### 场景 4：跨平台内容一键生成

> **Persona A (内容运营)** 需要为一篇产品更新写多平台内容 → 粘贴产品更新要点 → 选择「公众号长文」「小红书」「微博」「朋友圈」四个渠道 → 系统根据各平台调性、字数限制、最佳实践 → 一次生成四版适配内容 → 运营微调确认。

**技术关键词**：Prompt Engineering、多输出格式、品牌 tone 约束

### 场景 5：数据异常自动预警

> **Persona C (运营总监)** 收到系统推送：「公众号打开率本周下降 25%，可能原因：标题吸引力不足（基于历史对比）」→ 点击查看详细分析 → AI 给出 3 条优化建议 → 总监指派内容运营跟进。

**技术关键词**：异常检测、趋势分析、推送通知

---

## 4. MVP 范围

### MVP 目标

> **3 周内交付可用的单用户版本**，覆盖「内容生成 + 知识库问答 + 周报生成」三条核心链路。

### MVP 包含

| 模块 | 功能点 | 说明 |
|------|--------|------|
| 用户系统 | 邮箱注册/登录 | Supabase Auth，MVP 阶段无 RBAC |
| AI 对话 | 通用 AI Chat 界面 | 基于 DeepSeek API 的对话式交互 |
| 内容生成 | 单平台内容生成 | 输入需求 → 选择渠道 → 生成内容 |
| 内容生成 | 多平台一键适配 | 同一主题生成公众号/小红书/微博版本 |
| 知识库 | 文档上传 | 支持 PDF、Markdown、TXT |
| 知识库 | 知识库问答 | RAG 检索 + DeepSeek 生成答案 |
| 活动策划 | 活动方案生成 | 基于模板 + AI 填充 |
| 数据分析 | 数据看板 | 基础图表展示（折线图、柱状图） |
| 周报生成 | 自动化周报 | 聚合数据 + AI 分析 + 模板渲染 |
| 基础设置 | 品牌 Tone 配置 | 设置品牌名称、调性、禁用词 |

### MVP 不包含 (v1.1+)

| 功能 | 原因 |
|------|------|
| 多租户/团队协作 | 开发周期不足，先验证单用户流程 |
| 审批工作流 | 优先级 P2，MVP 后迭代 |
| 定时自动推送 | 需要后台 Job 系统，MVP 用手动触发 |
| 第三方平台 API 对接 | 开发周期内无法完成多平台对接 |
| 高级数据分析（预测模型） | 需要更多数据积累 |
| 移动端 App | 先用 Responsive Web 覆盖 |

---

## 5. 功能优先级

### P0 — 第一周必须完成（核心链路）

| ID | 功能 | 验收标准 | 依赖 |
|----|------|---------|------|
| F01 | 用户注册/登录 | 邮箱注册 + 登录 + 密码重置 | Supabase Auth |
| F02 | AI 通用对话 | 流式输出、多轮对话、对话历史保存 | DeepSeek API |
| F03 | 内容生成（单平台） | 选择渠道 → 输入需求 → 流式生成 → 一键复制 | F02 |
| F04 | 知识库文档上传 | 支持 PDF/MD/TXT，解析为文本 | Supabase Storage |
| F05 | 知识库问答 (RAG) | 上传文档 → 分块 → Embedding → 检索问答 | F04 + DeepSeek |
| F06 | 周报生成 | 手动输入数据 → AI 分析 → 模板渲染 → 导出 | F02 |

### P1 — 第二周完成（体验增强）

| ID | 功能 | 验收标准 | 依赖 |
|----|------|---------|------|
| F07 | 多平台内容适配 | 同一主题生成 3+ 平台版本 | F03 |
| F08 | 活动策划方案生成 | 输入需求 → 结构化方案输出 | F02 |
| F09 | 知识库搜索 + 引用溯源 | 答案附带引用来源段落 | F05 |
| F10 | 数据看板（基础图表） | 折线图/柱状图/指标卡 | Supabase |
| F11 | 品牌 Tone 配置 | 保存品牌信息 → 所有生成内容遵循 tone | - |
| F12 | 对话历史管理 | 查看/删除/搜索历史对话 | Supabase |

### P2 — 第三周完成（打磨与上线）

| ID | 功能 | 验收标准 | 依赖 |
|----|------|---------|------|
| F13 | 周报模板自定义 | 创建/编辑/保存周报模板 | F06 |
| F14 | 内容历史与管理 | 生成内容存档、分类、搜索 | F03 |
| F15 | 活动方案模板库 | 预置 5+ 活动模板 + 自定义 | F08 |
| F16 | 数据导出 (CSV/PDF) | 看板数据导出 | F10 |
| F17 | 基础权限控制 | 功能模块级权限 | F01 |
| F18 | 暗色模式 | 亮/暗主题切换 | - |
| F19 | 移动端适配 | Responsive，核心流程在手机可用 | - |

---

## 6. 页面结构图

```text
Enterprise AI Operations Hub
│
├── /login                          # 登录页
├── /signup                         # 注册页
├── /forgot-password                # 忘记密码
│
├── /dashboard                      # 首页仪表盘
│   ├── 快捷入口卡片（内容生成/活动策划/知识问答/周报）
│   ├── 今日数据概览
│   └── 最近对话/生成历史
│
├── /chat                           # AI 通用对话
│   ├── 对话列表（左侧栏）
│   ├── 对话区域（中间）
│   │   ├── 消息流（流式输出）
│   │   ├── 快捷指令按钮
│   │   └── 输入框 + 附件上传
│   └── 上下文面板（右侧，可选展开）
│
├── /content-generator              # 内容生成
│   ├── 需求输入区
│   ├── 渠道选择（公众号/小红书/微博/朋友圈/短视频）
│   ├── 生成结果区（支持多版本切换）
│   ├── Tone 微调面板
│   └── 操作栏（复制/保存/重新生成/多平台视图）
│
├── /campaign-planner               # 活动策划
│   ├── 需求描述输入
│   ├── 历史活动参考（知识库联动）
│   ├── 方案模板选择
│   └── 结构化方案输出
│       ├── 活动主题
│       ├── 玩法机制
│       ├── 执行排期（甘特图）
│       ├── 预算分配
│       └── 风险预案
│
├── /knowledge-base                 # 知识库
│   ├── 文档列表（左侧）
│   │   ├── 上传按钮
│   │   ├── 文档状态（处理中/已就绪）
│   │   └── 文档分类标签
│   ├── 知识库问答（中间）
│   │   ├── 问题输入
│   │   ├── 答案输出（含引用来源）
│   │   └── 相关文档推荐
│   └── 文档管理（右侧/弹窗）
│       ├── 文档预览
│       └── 删除/重新处理
│
├── /analytics                      # 数据分析
│   ├── 时间范围选择器
│   ├── 指标卡行（总用户/活跃度/转化率）
│   ├── 趋势图（折线图）
│   ├── 渠道对比（柱状图）
│   ├── 异常标注
│   └── AI 洞察文字总结
│
├── /weekly-report                  # 周报生成
│   ├── 数据源配置
│   │   ├── 手动输入
│   │   └── 从 Analytics 拉取（计划中）
│   ├── 模板选择
│   ├── AI 分析重点
│   ├── 周报预览（实时渲染）
│   └── 导出（PDF/Markdown/复制）
│
├── /settings                       # 设置
│   ├── 品牌信息
│   │   ├── 品牌名称
│   │   ├── 品牌调性（下拉 + 自定义）
│   │   └── 禁用词列表
│   ├── 周报模板管理
│   ├── API 用量统计
│   └── 账户安全
│
└── /admin (P2)                     # 管理后台
    ├── 用户管理
    ├── 知识库审核
    └── 系统配置
```

### 页面关系图（Mermaid）

```mermaid
graph TD
    Login["/login"] --> Dashboard["/dashboard"]
    Signup["/signup"] --> Dashboard
    Dashboard --> Chat["/chat"]
    Dashboard --> ContentGen["/content-generator"]
    Dashboard --> Campaign["/campaign-planner"]
    Dashboard --> KB["/knowledge-base"]
    Dashboard --> Analytics["/analytics"]
    Dashboard --> Weekly["/weekly-report"]
    Dashboard --> Settings["/settings"]

    Chat -.->|快捷跳转| ContentGen
    ContentGen -.->|关联知识库| KB
    Campaign -.->|关联知识库| KB
    Analytics -.->|数据来源| Weekly
    Settings -->|模板管理| Weekly
```

### 全局 UI 组件

- **Sidebar**（左侧导航，可折叠）
- **Header**（面包屑 + 用户头像下拉）
- **AI 处理中指示器**（全局 loading 状态）
- **通知中心**（操作结果反馈）

---

## 7. 数据库设计

### 7.1 ER 图概览

```mermaid
erDiagram
    users ||--o{ conversations : has
    users ||--o{ generated_contents : creates
    users ||--o{ weekly_reports : creates
    users ||--o{ campaign_plans : creates
    users ||--o{ api_usage_logs : generates
    users ||--o{ brand_settings : owns

    conversations ||--o{ messages : contains

    knowledge_docs ||--o{ knowledge_chunks : splits_into
    knowledge_docs ||--o{ knowledge_qa_logs : referenced_by

    weekly_reports ||--o{ report_data_sources : contains

    campaign_plans ||--o{ campaign_templates : based_on
```

### 7.2 表结构定义

#### `users` — 用户表（Supabase Auth 扩展）

```sql
CREATE TABLE public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT,
  role          TEXT NOT NULL DEFAULT 'operator' CHECK (role IN ('admin', 'manager', 'operator')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Supabase Auth 原生管理 email/password，profiles 存放扩展信息
```

#### `brand_settings` — 品牌配置

```sql
CREATE TABLE public.brand_settings (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  brand_name    TEXT NOT NULL DEFAULT 'MyBrand',
  tone          TEXT NOT NULL DEFAULT 'professional' CHECK (tone IN ('professional','friendly','humorous','authoritative','casual')),
  custom_tone   TEXT,
  banned_words  TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);
```

#### `conversations` — 对话会话

```sql
CREATE TABLE public.conversations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL DEFAULT '新对话',
  conversation_type TEXT NOT NULL DEFAULT 'chat' CHECK (conversation_type IN ('chat','content_gen','campaign','kb_qa','weekly_report')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_conversations_user ON conversations(user_id, updated_at DESC);
```

#### `messages` — 对话消息

```sql
CREATE TABLE public.messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
  content         TEXT NOT NULL DEFAULT '',
  token_count     INTEGER,
  metadata        JSONB DEFAULT '{}',   -- { references: [], model: "deepseek-chat", ... }
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at ASC);
```

#### `knowledge_docs` — 知识库文档

```sql
CREATE TABLE public.knowledge_docs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  file_type     TEXT NOT NULL CHECK (file_type IN ('pdf','markdown','txt','docx')),
  file_url      TEXT NOT NULL,          -- Supabase Storage URL
  file_size     INTEGER,
  status        TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','ready','error')),
  chunk_count   INTEGER DEFAULT 0,
  tags          TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_knowledge_docs_user ON knowledge_docs(user_id);
```

#### `knowledge_chunks` — 文档分块（向量存储）

```sql
-- 启用 pgvector 扩展
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE public.knowledge_chunks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id        UUID NOT NULL REFERENCES public.knowledge_docs(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chunk_index   INTEGER NOT NULL,
  content       TEXT NOT NULL,
  embedding     vector(1536),           -- DeepSeek embedding 维度，实际按模型调整
  metadata      JSONB DEFAULT '{}',     -- { page, section, ... }
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_chunks_doc ON knowledge_chunks(doc_id);
CREATE INDEX idx_chunks_embedding ON knowledge_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
```

#### `knowledge_qa_logs` — 知识问答日志

```sql
CREATE TABLE public.knowledge_qa_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question      TEXT NOT NULL,
  answer        TEXT NOT NULL,
  source_chunks UUID[] DEFAULT '{}',    -- 引用的 knowledge_chunks.id
  feedback      TEXT CHECK (feedback IN ('positive','negative',NULL)),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### `generated_contents` — 生成内容存档

```sql
CREATE TABLE public.generated_contents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  title         TEXT NOT NULL DEFAULT '',
  platform      TEXT NOT NULL CHECK (platform IN ('wechat','xiaohongshu','weibo','douyin','friends_circle','other')),
  prompt        TEXT NOT NULL,
  content       TEXT NOT NULL,
  version       INTEGER DEFAULT 1,
  is_favorite   BOOLEAN DEFAULT false,
  tags          TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_gen_contents_user ON generated_contents(user_id, created_at DESC);
CREATE INDEX idx_gen_contents_platform ON generated_contents(platform);
```

#### `campaign_plans` — 活动策划方案

```sql
CREATE TABLE public.campaign_plans (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  template_id   UUID REFERENCES public.campaign_templates(id) ON DELETE SET NULL,
  plan_content  JSONB NOT NULL DEFAULT '{}',
  /*
    plan_content 结构:
    {
      "theme": "七夕浪漫之夜",
      "mechanism": "打卡集章 + 抽奖",
      "timeline": [{ "phase": "预热", "start": "...", "end": "...", "tasks": [...] }],
      "budget": { "total": 5000, "breakdown": { "prize": 3000, "promotion": 2000 } },
      "risks": [{ "risk": "...", "mitigation": "..." }],
      "promo_copy": "宣传文案..."
    }
  */
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','approved','archived')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### `campaign_templates` — 活动模板

```sql
CREATE TABLE public.campaign_templates (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  description   TEXT,
  category      TEXT NOT NULL CHECK (category IN ('holiday','promotion','community','product_launch','other')),
  structure     JSONB NOT NULL DEFAULT '{}',
  is_default    BOOLEAN DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### `weekly_reports` — 周报

```sql
CREATE TABLE public.weekly_reports (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL DEFAULT '周报',
  week_start    DATE NOT NULL,
  week_end      DATE NOT NULL,
  report_data   JSONB NOT NULL DEFAULT '{}',
  /*
    report_data 结构:
    {
      "metrics": { "new_users": 1200, "active_users": 8500, ... },
      "highlights": ["...", "..."],
      "lowlights": ["...", "..."],
      "ai_analysis": "...",
      "next_week_plan": "..."
    }
  */
  template_id   TEXT,                   -- 使用的模板标识
  content       TEXT NOT NULL DEFAULT '', -- 最终渲染的周报 Markdown
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_weekly_reports_user ON weekly_reports(user_id, week_start DESC);
```

#### `report_data_sources` — 周报数据源

```sql
CREATE TABLE public.report_data_sources (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id     UUID NOT NULL REFERENCES public.weekly_reports(id) ON DELETE CASCADE,
  source_name   TEXT NOT NULL,           -- "公众号", "社群", "活动"
  metric_name   TEXT NOT NULL,           -- "阅读量", "新增关注"
  metric_value  NUMERIC NOT NULL,
  metric_unit   TEXT DEFAULT '',
  previous_value NUMERIC,               -- 上期值，用于环比
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### `api_usage_logs` — API 用量日志

```sql
CREATE TABLE public.api_usage_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint      TEXT NOT NULL,           -- "chat", "content_gen", "kb_qa"
  model         TEXT NOT NULL,           -- "deepseek-chat", "deepseek-embedding"
  tokens_in     INTEGER DEFAULT 0,
  tokens_out    INTEGER DEFAULT 0,
  latency_ms    INTEGER,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_api_usage_user ON api_usage_logs(user_id, created_at DESC);
```

### 7.3 Supabase Storage Buckets

| Bucket | 用途 | 访问控制 |
|--------|------|---------|
| `knowledge-docs` | 上传的知识库原始文件 | 私有 (RLS) |
| `avatars` | 用户头像 | 公开读取 |
| `exports` | 导出的周报 PDF 等 | 私有 (RLS) |

### 7.4 RLS 策略（Row Level Security）

- MVP 阶段：每个用户只能访问自己的数据 (`user_id = auth.uid()`)
- P2 阶段：引入团队概念，同一 team 成员共享数据

---

## 8. 技术架构图

### 8.1 整体架构

```mermaid
graph TB
    subgraph "客户端 (Client)"
        Browser["浏览器\nNext.js SSR + CSR"]
    end

    subgraph "Next.js 全栈应用"
        direction TB
        Pages["页面路由\n(App Router)"]
        API["API Routes\n/ api /*"]
        Middleware["Middleware\nAuth + RLS"]
        Pages --> API
        Middleware --> API
    end

    subgraph "AI 服务层"
        DeepSeekChat["DeepSeek Chat API\n(内容生成/对话/分析)"]
        DeepSeekEmbed["DeepSeek Embedding API\n(向量化)"]
        RAGEngine["RAG 引擎\n文档解析 → 分块 → 检索 → 生成"]
    end

    subgraph "数据层 (Supabase)"
        PG[(PostgreSQL\n业务数据)]
        PGV[(pgvector\n向量存储)]
        Storage[(Storage\n文件存储)]
        Auth[Auth\n用户认证]
    end

    subgraph "外部服务"
        Export["PDF 导出服务\n(Puppeteer/React-PDF)"]
    end

    Browser --> Pages
    API --> DeepSeekChat
    API --> DeepSeekEmbed
    API --> RAGEngine
    API --> Auth
    API --> PG
    API --> Storage
    RAGEngine --> PGV
    RAGEngine --> DeepSeekEmbed
    RAGEngine --> DeepSeekChat
    RAGEngine --> Storage
    API --> Export
```

### 8.2 技术选型理由

| 技术 | 版本 | 选择理由 |
|------|------|---------|
| **Next.js** | 15.x (App Router) | SSR 首屏快、API Routes 统一全栈、Server Components 减少客户端 JS |
| **TypeScript** | 5.x | 类型安全、更好的 IDE 体验 |
| **Tailwind CSS** | 3.x | 原子化 CSS、与 Shadcn 深度集成 |
| **Shadcn UI** | latest | 无包依赖、源码可控、与 Tailwind 完美配合 |
| **Supabase** | latest | 一站式：PostgreSQL + Auth + Storage + pgvector，减少基础设施成本 |
| **DeepSeek API** | latest | 性价比最优（1/10 GPT-4 价格）、中文能力 SOTA |
| **pgvector** | 0.7.x | 向量相似度搜索、与业务数据同一数据库、零运维 |
| **LangChain.js** | 0.3.x | 文档加载器、Text Splitting、RAG Chain 抽象，加速开发 |
| **Recharts** | 2.x | React 原生图表库、轻量、与 Shadcn/Tailwind 风格统一 |

### 8.3 RAG 流水线（知识库核心链路）

```mermaid
flowchart LR
    Upload["📄 文档上传"] --> Parse["🔍 文档解析\n(LangChain Document Loaders)"]
    Parse --> Chunk["✂️ 文本分块\n(RecursiveCharacterTextSplitter)\nchunk_size=500, overlap=50"]
    Chunk --> Embed["🧮 向量化\n(DeepSeek Embedding → 1536d)"]
    Embed --> Store[("🗄️ pgvector\n存储向量 + 原文")]
    
    Query["❓ 用户提问"] --> QueryEmbed["🧮 问题向量化"]
    QueryEmbed --> Search["🔎 相似度检索\n(cosine_similarity, top_k=5)"]
    Search --> Store
    Search --> Rerank["📊 重排序\n(可选: Cross-encoder)"]
    Rerank --> Context["📋 拼接上下文"]
    Context --> Generate["🤖 DeepSeek Chat\n(带上下文生成答案)"]
    Generate --> Answer["✅ 答案 + 引用来源"]
```

### 8.4 项目目录结构

```text
enterprise-ai-ops-hub/
├── docs/
│   └── PRD.md                          # 本文件
├── src/
│   ├── app/                            # Next.js App Router
│   │   ├── layout.tsx                  # 根布局（Sidebar + Header）
│   │   ├── page.tsx                    # / → redirect /dashboard
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   └── forgot-password/page.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── chat/page.tsx
│   │   ├── content-generator/page.tsx
│   │   ├── campaign-planner/page.tsx
│   │   ├── knowledge-base/
│   │   │   ├── page.tsx
│   │   │   └── [docId]/page.tsx
│   │   ├── analytics/page.tsx
│   │   ├── weekly-report/
│   │   │   ├── page.tsx
│   │   │   └── [reportId]/page.tsx
│   │   └── settings/page.tsx
│   ├── components/
│   │   ├── ui/                         # Shadcn UI 组件
│   │   ├── layout/
│   │   │   ├── sidebar.tsx
│   │   │   ├── header.tsx
│   │   │   └── app-shell.tsx
│   │   ├── chat/
│   │   │   ├── chat-input.tsx
│   │   │   ├── chat-message.tsx
│   │   │   ├── chat-history-list.tsx
│   │   │   └── streaming-text.tsx
│   │   ├── content-gen/
│   │   │   ├── platform-selector.tsx
│   │   │   ├── content-preview.tsx
│   │   │   └── tone-panel.tsx
│   │   ├── knowledge-base/
│   │   │   ├── doc-uploader.tsx
│   │   │   ├── doc-list.tsx
│   │   │   ├── qa-input.tsx
│   │   │   └── source-reference.tsx
│   │   ├── analytics/
│   │   │   ├── metric-card.tsx
│   │   │   ├── trend-chart.tsx
│   │   │   └── anomaly-alert.tsx
│   │   └── weekly-report/
│   │       ├── report-template-selector.tsx
│   │       ├── data-input-form.tsx
│   │       └── report-preview.tsx
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts              # 浏览器端 Supabase 客户端
│   │   │   ├── server.ts              # 服务端 Supabase 客户端
│   │   │   └── middleware.ts          # Auth 中间件
│   │   ├── ai/
│   │   │   ├── deepseek-client.ts     # DeepSeek API 封装
│   │   │   ├── prompts/               # Prompt 模板
│   │   │   │   ├── content-gen.ts
│   │   │   │   ├── campaign.ts
│   │   │   │   ├── kb-qa.ts
│   │   │   │   └── weekly-report.ts
│   │   │   └── streaming.ts           # 流式响应处理
│   │   ├── rag/
│   │   │   ├── document-loader.ts     # 文档解析
│   │   │   ├── text-splitter.ts       # 文本分块
│   │   │   ├── embedding.ts           # 向量化
│   │   │   ├── vector-store.ts        # pgvector 操作
│   │   │   └── retrieval-chain.ts     # RAG 检索链
│   │   ├── export/
│   │   │   ├── pdf-export.ts
│   │   │   └── markdown-export.ts
│   │   └── utils/
│   │       ├── cn.ts                  # tailwind class merge
│   │       └── format.ts
│   ├── hooks/
│   │   ├── use-chat.ts
│   │   ├── use-streaming.ts
│   │   ├── use-knowledge-base.ts
│   │   └── use-analytics.ts
│   ├── types/
│   │   └── database.ts                # Supabase 生成的类型
│   └── styles/
│       └── globals.css
├── supabase/
│   ├── migrations/                    # 数据库迁移文件
│   └── seed.sql                       # 种子数据
├── public/
├── .env.local.example
├── tailwind.config.ts
├── tsconfig.json
├── next.config.ts
├── package.json
└── README.md
```

---

## 9. API 设计

### 9.1 API 路由总览

```text
Base URL: /api/v1

Auth (Supabase 托管，不经过 API Routes):
  POST   /api/auth/*              → Supabase Auth (自动处理)

AI 对话:
  POST   /api/v1/chat              → 发送消息（流式 SSE）
  GET    /api/v1/conversations     → 获取对话列表
  GET    /api/v1/conversations/:id → 获取对话历史
  DELETE /api/v1/conversations/:id → 删除对话

内容生成:
  POST   /api/v1/content/generate   → 生成内容（流式 SSE）
  POST   /api/v1/content/multi-platform → 多平台生成
  GET    /api/v1/content/history    → 内容历史列表
  DELETE /api/v1/content/:id        → 删除内容

知识库:
  POST   /api/v1/knowledge/upload   → 上传文档
  GET    /api/v1/knowledge/docs     → 文档列表
  DELETE /api/v1/knowledge/docs/:id → 删除文档
  POST   /api/v1/knowledge/qa       → 知识问答
  GET    /api/v1/knowledge/qa-logs  → 问答历史

活动策划:
  POST   /api/v1/campaign/generate  → 生成活动方案（流式 SSE）
  GET    /api/v1/campaign/list      → 方案列表
  GET    /api/v1/campaign/:id       → 方案详情
  PUT    /api/v1/campaign/:id       → 更新方案
  GET    /api/v1/campaign/templates → 模板列表

数据分析:
  GET    /api/v1/analytics/summary  → 数据概览
  GET    /api/v1/analytics/trends   → 趋势数据
  POST   /api/v1/analytics/ingest   → 手动录入数据

周报:
  POST   /api/v1/weekly-report/generate  → 生成周报（流式 SSE）
  GET    /api/v1/weekly-report/list      → 周报列表
  GET    /api/v1/weekly-report/:id       → 周报详情
  POST   /api/v1/weekly-report/:id/export → 导出周报

设置:
  GET    /api/v1/settings/brand     → 获取品牌设置
  PUT    /api/v1/settings/brand     → 更新品牌设置
  GET    /api/v1/usage              → API 用量统计
```

### 9.2 核心 API 详细定义

#### `POST /api/v1/chat` — AI 对话（流式）

```typescript
// Request
{
  conversation_id?: string;   // 可选，新对话则不传
  message: string;
  context_type?: 'chat' | 'content_gen' | 'campaign' | 'kb_qa';
}

// Response: Server-Sent Events (SSE)
// Content-Type: text/event-stream

// Event: token
data: {"token": "今天"}

// Event: token
data: {"token": "我们"}

// Event: done
data: {"conversation_id": "uuid", "message_id": "uuid", "tokens": 150}

// Event: error
data: {"error": "rate_limit_exceeded", "message": "请求过于频繁，请稍后重试"}
```

#### `POST /api/v1/content/generate` — 内容生成（流式）

```typescript
// Request
{
  topic: string;              // 主题/需求
  platform: 'wechat' | 'xiaohongshu' | 'weibo' | 'douyin' | 'friends_circle';
  tone_override?: string;     // 可覆盖品牌默认 tone
  reference_material?: string; // 参考素材（可选）
  word_count?: number;        // 目标字数
}

// Response: SSE (同上 chat 结构)
```

#### `POST /api/v1/knowledge/upload` — 文档上传

```typescript
// Request: multipart/form-data
//   file: File (PDF/MD/TXT)
//   tags?: string (逗号分隔)

// Response
{
  "doc_id": "uuid",
  "title": "运营SOP手册v3.pdf",
  "status": "processing",
  "file_size": 2048576,
  "created_at": "2026-06-01T10:00:00Z"
}
```

#### `POST /api/v1/knowledge/qa` — 知识问答

```typescript
// Request
{
  question: string;
  top_k?: number;             // 检索数量，默认 5
  doc_filter?: string[];      // 限定文档 ID 范围
}

// Response
{
  "question": "用户退款流程是什么？",
  "answer": "根据《售后处理SOP》，用户退款流程如下：\n1. 用户在订单页发起退款申请...",
  "sources": [
    {
      "doc_title": "售后处理SOP手册",
      "chunk_index": 12,
      "content_preview": "退款流程：1. 用户发起申请 → 2. 客服审核...",
      "similarity": 0.94
    }
  ],
  "tokens_used": 1200,
  "created_at": "2026-06-01T10:05:00Z"
}
```

#### `POST /api/v1/weekly-report/generate` — 生成周报（流式）

```typescript
// Request
{
  week_start: "2026-05-25";
  week_end: "2026-05-31";
  metrics: {
    wechat_followers_new: 1200,
    wechat_reads_avg: 3500,
    wechat_shares: 280,
    community_active_users: 8500,
    community_new_members: 450,
    campaign_count: 3,
    campaign_total_participants: 5200,
    // ... 用户自定义指标
  };
  highlights: string[];       // 本周亮点
  challenges: string[];       // 本周挑战
  template_id?: string;       // 模板标识
}

// Response: SSE
// 流式输出周报 Markdown，最终返回完整内容
```

#### `GET /api/v1/analytics/summary` — 数据概览

```typescript
// Query Params
{
  period: '7d' | '30d' | '90d' | 'custom';
  start?: string;   // custom 时必填
  end?: string;     // custom 时必填
}

// Response
{
  "period": { "start": "2026-05-25", "end": "2026-05-31" },
  "metrics": {
    "total_users": { "value": 125000, "change": 12.5, "trend": "up" },
    "active_users": { "value": 8500, "change": -3.2, "trend": "down" },
    "content_published": { "value": 28, "change": 15.0, "trend": "up" },
    "avg_engagement_rate": { "value": 4.8, "change": 0.3, "trend": "up" }
  },
  "ai_insight": "本周用户活跃度下降 3.2%，但内容发布量增长 15%，建议关注内容质量而非数量。公众号打开率环比提升 8%，「产品更新」类内容表现最佳。"
}
```

### 9.3 错误响应格式

```typescript
// 统一错误格式
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "topic 字段不能为空",
    "details": { "field": "topic", "reason": "required" }
  }
}

// 错误码枚举
type ErrorCode =
  | "UNAUTHORIZED"          // 未登录
  | "FORBIDDEN"             // 无权限
  | "INVALID_INPUT"         // 参数校验失败
  | "NOT_FOUND"             // 资源不存在
  | "RATE_LIMITED"          // 频率限制
  | "AI_SERVICE_ERROR"      // DeepSeek 调用失败
  | "EMBEDDING_ERROR"       // 向量化失败
  | "DOC_PARSE_ERROR"       // 文档解析失败
  | "INTERNAL_ERROR";       // 服务器内部错误
```

### 9.4 Next.js Route Handler 模式

```typescript
// 统一封装模式（每个 Route Handler 遵循此结构）
// src/app/api/v1/chat/route.ts

import { NextRequest } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { validateAuth } from '@/lib/supabase/middleware';
import { deepseekStream } from '@/lib/ai/deepseek-client';
import { logApiUsage } from '@/lib/utils/api-logger';

export async function POST(req: NextRequest) {
  try {
    // 1. Auth
    const user = await validateAuth(req);
    if (!user) return errorResponse('UNAUTHORIZED', 401);

    // 2. Rate Limit
    const allowed = await checkRateLimit(user.id, 'chat', 30, 60); // 60s 内 30 次
    if (!allowed) return errorResponse('RATE_LIMITED', 429);

    // 3. Validate
    const body = await req.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) return errorResponse('INVALID_INPUT', 400, parsed.error.flatten());

    // 4. Execute + Stream
    const stream = await deepseekStream(parsed.data);

    // 5. Log
    await logApiUsage(user.id, 'chat', 'deepseek-chat', tokensIn, tokensOut);

    // 6. Return SSE
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('[Chat API Error]', error);
    return errorResponse('INTERNAL_ERROR', 500);
  }
}
```

---

## 10. 三周开发计划

### Week 1：基础设施 + 核心链路 (Day 1–7)

```text
目标：跑通"注册 → 对话 → 内容生成 → 知识库问答 → 周报生成"全链路

Day 1-2: 项目脚手架 + 基础设施
├── [D1] Next.js 项目初始化 + Tailwind + Shadcn UI 配置
├── [D1] Supabase 项目创建 + 数据库迁移（全部建表 SQL）
├── [D1] Supabase Auth 集成（login/signup/forgot-password 页面）
├── [D1] 全局布局（Sidebar + Header + AppShell）
├── [D2] DeepSeek API Key 配置 + 基础 Client 封装
├── [D2] SSE 流式响应工具函数
├── [D2] Dashboard 首页（快捷入口卡片 + 空状态）
├── [D2] 路由守卫 Middleware

Day 3-5: 核心功能模块
├── [D3] Chat 模块完整实现
│   ├── 对话列表 UI
│   ├── 消息流 + 流式输出
│   ├── 对话持久化（conversations + messages 表）
│   └── /api/v1/chat POST (SSE)
├── [D3] 内容生成模块
│   ├── 渠道选择器组件
│   ├── 单平台生成 /api/v1/content/generate
│   └── 生成结果展示 + 复制/重新生成
├── [D4] 知识库模块（RAG 核心）
│   ├── 文档上传组件（拖拽 + 进度条）
│   ├── 文档解析 Pipeline（PDF/MD/TXT → LangChain Loaders）
│   ├── 文本分块 + Embedding（DeepSeek Embedding API）
│   ├── pgvector 存储 + 索引
│   ├── 知识问答 API /api/v1/knowledge/qa
│   └── 答案 + 引用溯源展示
├── [D5] 周报生成模块
│   ├── 数据输入表单
│   ├── 周报生成 API /api/v1/weekly-report/generate
│   └── 周报预览 + 导出（Markdown / PDF）

Day 6-7: 集成联调 + Bug 修复
├── [D6] 全链路端到端测试
├── [D6] P0 功能验收
├── [D7] UI 细节打磨
├── [D7] 错误处理 + loading/empty/error 三态
└── [D7] Week 1 回顾 + Week 2 计划调整
```

### Week 2：体验增强 + 数据分析 (Day 8–14)

```text
目标：多平台生成、活动策划、数据分析、品牌配置

Day 8-10: 功能增强
├── [D8] 多平台内容适配
│   ├── 渠道 Prompt Template 编写
│   └── /api/v1/content/multi-platform API
├── [D9] 活动策划模块完整实现
│   ├── 活动方案生成 API
│   ├── 模板选择 + 结构化输出
│   └── 方案详情页
├── [D10] 品牌 Tone 配置
│   ├── Settings 页面品牌配置表单
│   ├── 全局 Tone 注入到 Prompt
│   └── 验证所有生成模块遵循 Tone

Day 11-13: 数据分析模块
├── [D11] 数据看板 UI（MetricCard + TrendChart）
├── [D12] 数据录入 API + 看板 API
├── [D12] AI 数据洞察（趋势分析 + 文字摘要）
├── [D13] 对话历史管理页
├── [D13] 内容历史管理页

Day 14: 联调 + 修复
├── [D14] P1 功能验收
└── [D14] Week 2 回顾 + Week 3 计划调整
```

### Week 3：打磨 + 上线准备 (Day 15–21)

```text
目标：P2 功能、性能优化、部署上线

Day 15-17: P2 功能
├── [D15] 周报模板自定义
├── [D16] 活动模板库 + 预设模板
├── [D16] 基础权限控制
├── [D17] 暗色模式
├── [D17] 移动端适配

Day 18-19: 质量保障
├── [D18] 性能优化
│   ├── Lighthouse 审计 → 目标 90+
│   ├── 图片懒加载
│   ├── API 响应缓存（SWR/React Query）
│   └── Bundle 分析 + 代码分割
├── [D19] 安全加固
│   ├── RLS 策略全量验证
│   ├── API Rate Limiting
│   ├── CSRF 保护
│   ├── CSP 头配置
│   └── 输入校验完整性
├── [D19] 错误边界 + 全局错误处理

Day 20-21: 上线
├── [D20] Vercel 部署配置
│   ├── 环境变量配置
│   ├── 自定义域名
│   └── 生产构建验证
├── [D20] 文档撰写
│   ├── README.md（项目说明 + 本地运行）
│   ├── 用户使用手册
│   └── API 文档（可选: Swagger）
├── [D21] 缓冲区（处理意外问题）
└── [D21] 🚀 正式上线
```

### 每日站会节奏

- **09:30** 站会（10 min）：昨天做了什么、今天要做什么、有没有阻塞
- **17:30** 代码 Review（30 min）：当天提交的 PR 交叉 Review
- **周五下午** 周回顾（30 min）：本周交付物演示 + 下周计划对齐

---

## 11. 风险评估

### 风险矩阵

| ID | 风险 | 概率 | 影响 | 等级 | 缓解措施 |
|----|------|------|------|------|---------|
| R1 | DeepSeek API 不稳定/限流 | 中 | 高 | 🔴 HIGH | 1. 实现重试机制（exponential backoff）<br>2. 本地缓存常见问题答案<br>3. 预设 fallback 模板内容<br>4. 准备备用 API Key |
| R2 | pgvector 搜索精度不足 | 中 | 中 | 🟡 MEDIUM | 1. 调优 chunk_size（500→300→800 测试）<br>2. 引入 reranker 模型提升精度<br>3. 允许用户反馈答案质量，持续优化 |
| R3 | 文档解析失败率高 | 高 | 中 | 🟡 MEDIUM | 1. 多种 Loader fallback（PyPDF → Unstructured → 纯文本）<br>2. 限制 MVP 支持格式（PDF/MD/TXT）<br>3. 超大文件分片处理 |
| R4 | DeepSeek Embedding 维度与预期不符 | 低 | 高 | 🟡 MEDIUM | 1. 开发前用 curl 验证 API 返回<br>2. 数据库 vector 维度设置为变量而非硬编码<br>3. 迁移脚本支持维度变更 |
| R5 | SSE 流式输出在部署环境被中断 | 中 | 中 | 🟡 MEDIUM | 1. Vercel Edge Functions 超时设置（60s max）<br>2. 长内容分段返回<br>3. 客户端断线重连机制 |
| R6 | 单周无法完成核心链路（Week 1 目标） | 中 | 高 | 🔴 HIGH | 1. 第一天就搭建好骨架，每天有可用产物<br>2. P0 范围严格控制，不做任何 P1 功能<br>3. Day 4-5 的 Chat 模块先做最简版 |
| R7 | DeepSeek 输出内容不可控/幻觉 | 中 | 中 | 🟡 MEDIUM | 1. Prompt Engineering 加入严格约束<br>2. 知识库问答强制引用来源<br>3. 关键场景（周报数据）用模板约束结构 |
| R8 | Token 消耗远超预算 | 高 | 低 | 🟢 LOW | 1. 实现 token 计数与用量上限<br>2. 知识库问答限制检索 top_k<br>3. 对话历史限制上下文窗口（最近 10 轮） |

### 风险应对决策树

```text
API 调用失败
├── 重试 3 次（backoff 1s, 2s, 4s）
│   ├── 成功 → 返回结果
│   └── 失败 → 降级策略
│       ├── 内容生成 → 返回友好错误 + 建议稍后重试
│       ├── 知识库问答 → 返回"暂时无法回答，请查看以下相关文档" + 检索到的原文片段
│       └── 周报生成 → 返回基础模板 + 已输入的数据，提示 AI 分析暂时不可用
```

### 技术债清单（已知且接受）

| 技术债 | 原因 | 计划偿还时间 |
|--------|------|-------------|
| 无 E2E 测试 | MVP 阶段优先功能交付 | Week 3 Day 18-19 补核心流程 |
| 无 CI/CD Pipeline | 单人开发，Vercel 自动部署已足够 | v1.1 |
| 知识库无增量更新 | 全文重新处理简单可靠 | v1.1 引入增量 indexing |
| 用户反馈闭环未闭环 | 需要数据积累后才能调优 | v1.1 加入 👍👎 反馈 |
| 国际化硬编码中文 | 目标用户是国内运营 | v1.2（如有出海需求） |

---

## 附录

### A. 关键依赖版本锁定

```json
{
  "next": "^15.0.0",
  "react": "^19.0.0",
  "typescript": "^5.6.0",
  "tailwindcss": "^3.4.0",
  "@supabase/supabase-js": "^2.45.0",
  "@supabase/ssr": "^0.5.0",
  "langchain": "^0.3.0",
  "@langchain/community": "^0.3.0",
  "recharts": "^2.13.0",
  "react-markdown": "^9.0.0",
  "zod": "^3.23.0",
  "lucide-react": "^0.460.0",
  "@radix-ui/react-*": "latest (shadcn managed)"
}
```

### B. 竞品参考

| 产品 | 定位 | 差异化 |
|------|------|--------|
| Jasper.ai | 营销内容生成 | 我们更侧重运营全流程 + 中文场景 |
| Notion AI | 知识管理 + AI | 我们提供垂直运营模板 + 周报自动化 |
| 通义千问 | 通用 AI 助手 | 我们带企业知识库 + 多平台适配 |
| 百度如流 | 企业协作 | 我们专注运营场景而非通用办公 |

### C. 成功指标（MVP 上线后追踪）

| 指标 | 目标值 | 衡量方式 |
|------|--------|---------|
| 周活跃用户数 | >50 | Supabase 统计 |
| 内容生成使用次数/周 | >100 | api_usage_logs 统计 |
| 知识库文档上传数 | >20 | knowledge_docs 统计 |
| 周报生成次数/周 | >10 | weekly_reports 统计 |
| 用户次日留存 | >40% | 登录日志分析 |
| 生成内容一次性采纳率 | >60% | 复制按钮点击 / 生成次数 |

---

> **文档状态**: ✅ 待评审  
> **下一步**: 评审通过后启动 Week 1 Sprint，Day 1 搭建项目脚手架  
> **评审 Checklist**:
> - [ ] 产品定位是否清晰且与竞品有差异？
> - [ ] MVP 范围是否可以在 3 周内交付？
> - [ ] 技术选型是否合理？
> - [ ] 数据库设计是否覆盖所有业务场景？
> - [ ] 风险缓解措施是否充分？
