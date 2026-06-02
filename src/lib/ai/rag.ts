import { createEmbeddings, chatCompletion } from "./deepseek";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DeepSeekMessage } from "@/types/ai";

// ============================================================================
// RAG Pipeline — 文档解析 → 分块 → Embedding → 存储 → 检索 → 生成
// ============================================================================

// ---------------------------------------------------------------------------
// 文档解析
// ---------------------------------------------------------------------------

export interface ParsedDocument {
  title: string;
  content: string;
  metadata: {
    pages?: number;
    wordCount?: number;
    [key: string]: unknown;
  };
}

/**
 * 解析上传的文档文件内容
 */
export async function parseDocument(
  fileBuffer: Buffer,
  fileName: string,
  fileType: string
): Promise<ParsedDocument> {
  const title = fileName.replace(/\.[^.]+$/, "");

  switch (fileType) {
    case "txt":
    case "md":
    case "markdown":
      return {
        title,
        content: fileBuffer.toString("utf-8"),
        metadata: { wordCount: fileBuffer.toString("utf-8").length },
      };

    case "pdf":
      return parsePdf(fileBuffer, title);

    case "docx":
      return parseDocx(fileBuffer, title);

    default:
      throw new Error(`不支持的文件类型: ${fileType}`);
  }
}

async function parsePdf(
  buffer: Buffer,
  title: string
): Promise<ParsedDocument> {
  try {
    // Dynamic import to avoid issues when pdf-parse is not available
    const { PDFParse } = await import("pdf-parse");
    const pdfParser = new PDFParse(buffer);
    const [textResult, infoResult] = await Promise.all([
      pdfParser.getText(),
      pdfParser.getInfo(),
    ]);

    return {
      title,
      content: textResult.text,
      metadata: {
        pages: infoResult.total,
        wordCount: textResult.text.length,
      },
    };
  } catch {
    throw new Error("PDF 解析失败，请检查文件是否损坏或加密");
  }
}

async function parseDocx(
  buffer: Buffer,
  title: string
): Promise<ParsedDocument> {
  try {
    const mammoth = (await import("mammoth")).default;
    const result = await mammoth.extractRawText({ buffer });

    return {
      title,
      content: result.value,
      metadata: {
        wordCount: result.value.length,
        warnings: result.messages,
      },
    };
  } catch {
    throw new Error("DOCX 解析失败，请检查文件格式");
  }
}

// ---------------------------------------------------------------------------
// 文本分块
// ---------------------------------------------------------------------------

export interface TextChunk {
  content: string;
  index: number;
  metadata: Record<string, unknown>;
}

/**
 * 简单的递归分块策略（无需 LangChain dependency 也可工作）
 * 优先使用 LangChain RecursiveCharacterTextSplitter，fallback 到简单分块
 */
export async function chunkDocument(
  content: string,
  metadata: Record<string, unknown> = {},
  options?: { chunkSize?: number; chunkOverlap?: number }
): Promise<TextChunk[]> {
  const chunkSize = options?.chunkSize ?? 1000;
  const chunkOverlap = options?.chunkOverlap ?? 200;

  try {
    // Try LangChain splitter
    const { RecursiveCharacterTextSplitter } = await import(
      "@langchain/textsplitters"
    );
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize,
      chunkOverlap,
      separators: ["\n\n", "\n", "。", "！", "？", ".", "!", "?", " ", ""],
    });

    const docs = await splitter.createDocuments([content], [metadata]);
    return docs.map((doc, i) => ({
      content: doc.pageContent,
      index: i,
      metadata: { ...doc.metadata, chunkSize, chunkOverlap },
    }));
  } catch {
    // Fallback: simple paragraph-based splitting
    return simpleChunk(content, metadata, chunkSize, chunkOverlap);
  }
}

function simpleChunk(
  content: string,
  metadata: Record<string, unknown>,
  chunkSize: number,
  chunkOverlap: number
): TextChunk[] {
  const chunks: TextChunk[] = [];
  const paragraphs = content.split(/\n\n+/);
  let currentChunk = "";
  let index = 0;

  for (const para of paragraphs) {
    if (
      currentChunk.length + para.length > chunkSize &&
      currentChunk.length > 0
    ) {
      chunks.push({
        content: currentChunk.trim(),
        index: index++,
        metadata: { ...metadata, chunkSize, chunkOverlap },
      });
      // Overlap: keep last chunkOverlap chars
      currentChunk =
        currentChunk.slice(-chunkOverlap) + "\n\n" + para;
    } else {
      currentChunk += (currentChunk ? "\n\n" : "") + para;
    }
  }

  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      index,
      metadata: { ...metadata, chunkSize, chunkOverlap },
    });
  }

  return chunks;
}

// ---------------------------------------------------------------------------
// Embedding + 存储
// ---------------------------------------------------------------------------

/**
 * 将 chunks 向量化并存入 pgvector
 */
export async function embedAndStore(
  chunks: TextChunk[],
  docId: string,
  userId: string
): Promise<number> {
  if (chunks.length === 0) return 0;

  const admin = createAdminClient();

  // 批量向量化（每批 20 个避免 API 限流）
  const batchSize = 20;
  let stored = 0;

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const texts = batch.map((c) => c.content);
    const embeddings = await createEmbeddings(texts);

    const rows = batch.map((chunk, j) => ({
      doc_id: docId,
      user_id: userId,
      chunk_index: chunk.index,
      content: chunk.content,
      embedding: embeddings[j] || [],
      metadata: chunk.metadata,
    }));

    const { error } = await admin.from("knowledge_chunks").insert(rows);
    if (error) {
      console.error("[rag] Failed to store chunks:", error);
      throw new Error("存储向量数据失败");
    }

    stored += rows.length;
  }

  return stored;
}

// ---------------------------------------------------------------------------
// 向量检索
// ---------------------------------------------------------------------------

export interface SearchResult {
  chunkId: string;
  docId: string;
  content: string;
  similarity: number;
  metadata: Record<string, unknown>;
}

/**
 * 向量相似度搜索 + 返回 top-k 结果
 */
export async function vectorSearch(
  query: string,
  userId: string,
  topK: number = 5
): Promise<SearchResult[]> {
  // 1. 将查询向量化
  const embeddings = await createEmbeddings([query]);
  const queryEmbedding = embeddings[0];

  if (!queryEmbedding || queryEmbedding.length === 0) {
    return [];
  }

  // 2. pgvector 相似度搜索
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("match_knowledge_chunks", {
    query_embedding: queryEmbedding,
    match_threshold: 0.5,
    match_count: topK,
    p_user_id: userId,
  });

  if (error) {
    // Fallback: 使用简单的余弦相似度查询
    console.warn("[rag] RPC match_knowledge_chunks not available, using fallback");
    return fallbackSearch(queryEmbedding, userId, topK);
  }

  return (data ?? []).map((r: Record<string, unknown>) => ({
    chunkId: r.chunk_id as string,
    docId: r.doc_id as string,
    content: r.content as string,
    similarity: r.similarity as number,
    metadata: (r.metadata as Record<string, unknown>) || {},
  }));
}

/**
 * Fallback: 当 pgvector RPC 不可用时，用简单的关键词+向量搜索
 */
async function fallbackSearch(
  queryEmbedding: number[],
  userId: string,
  topK: number
): Promise<SearchResult[]> {
  const admin = createAdminClient();
  const { data: chunks } = await admin
    .from("knowledge_chunks")
    .select("id, doc_id, content, embedding, metadata")
    .eq("user_id", userId)
    .limit(50);

  if (!chunks?.length) return [];

  // 计算余弦相似度
  const results = (chunks as Record<string, unknown>[])
    .map((chunk) => ({
      chunkId: chunk.id as string,
      docId: chunk.doc_id as string,
      content: chunk.content as string,
      similarity: cosineSimilarity(
        queryEmbedding,
        (chunk.embedding as number[]) || []
      ),
      metadata: (chunk.metadata as Record<string, unknown>) || {},
    }))
    .filter((r) => r.similarity > 0.5)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);

  return results;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length) return 0;
  let dot = 0,
    normA = 0,
    normB = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// ---------------------------------------------------------------------------
// RAG 生成
// ---------------------------------------------------------------------------

/**
 * 基于检索结果的 RAG 问答
 */
export async function ragGenerate(
  question: string,
  searchResults: SearchResult[]
): Promise<{ answer: string; sources: SearchResult[] }> {
  if (searchResults.length === 0) {
    return {
      answer: "未找到相关知识库内容来回答这个问题。请尝试上传更多相关文档或换个问法。",
      sources: [],
    };
  }

  // 构建上下文
  const context = searchResults
    .map((r, i) => `[${i + 1}] ${r.content}`)
    .join("\n\n");

  const messages: DeepSeekMessage[] = [
    {
      role: "system",
      content: `你是一个知识库问答助手。请基于提供的文档内容回答问题。

规则：
1. 只使用提供的上下文回答问题，不要编造信息
2. 如果上下文没有相关信息，明确告知用户
3. 回答时引用来源编号，如 [1]、[2]
4. 使用简洁专业的中文

上下文：
${context}`,
    },
    { role: "user", content: question },
  ];

  const response = await chatCompletion(messages, { temperature: 0.3 });

  return {
    answer: response.choices?.[0]?.message?.content || "生成回答失败",
    sources: searchResults,
  };
}

// ---------------------------------------------------------------------------
// 完整 Pipeline
// ---------------------------------------------------------------------------

/**
 * 完整的文档处理流程：解析 → 分块 → 向量化 → 存储
 */
export async function processDocument(
  fileBuffer: Buffer,
  fileName: string,
  fileType: string,
  userId: string
): Promise<{ docId: string; chunkCount: number; title: string }> {
  const admin = createAdminClient();

  // 1. 创建文档记录
  const { data: doc, error: docError } = await admin
    .from("knowledge_docs")
    .insert({
      user_id: userId,
      title: fileName,
      file_type: fileType,
      file_url: "", // Will be updated after upload
      file_size: fileBuffer.length,
      status: "processing",
      chunk_count: 0,
      tags: [],
    })
    .select("id")
    .single();

  if (docError || !doc) {
    throw new Error("创建文档记录失败");
  }

  const docId = doc.id;

  try {
    // 2. 解析文档
    const parsed = await parseDocument(fileBuffer, fileName, fileType);

    // 3. 分块
    const chunks = await chunkDocument(parsed.content, {
      title: parsed.title,
      source: fileName,
    });

    // 4. 向量化 + 存储
    const chunkCount = await embedAndStore(chunks, docId, userId);

    // 5. 更新文档状态
    await admin
      .from("knowledge_docs")
      .update({
        title: parsed.title,
        status: "ready",
        chunk_count: chunkCount,
      })
      .eq("id", docId);

    return { docId, chunkCount, title: parsed.title };
  } catch (error) {
    // 标记失败
    await admin
      .from("knowledge_docs")
      .update({ status: "error" })
      .eq("id", docId);
    throw error;
  }
}
