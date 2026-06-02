import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { processDocument } from "@/lib/ai/rag";

// ============================================================================
// POST /api/v1/knowledge/upload — 上传文档并触发 RAG Pipeline
// ============================================================================

const ALLOWED_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

function getFileType(mimeType: string, fileName: string): string {
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType.includes("markdown") || fileName.endsWith(".md")) return "markdown";
  if (mimeType === "text/plain" || fileName.endsWith(".txt")) return "txt";
  if (mimeType.includes("wordprocessing") || fileName.endsWith(".docx")) return "docx";
  throw new Error(`不支持的文件格式: ${mimeType}`);
}

export async function POST(request: NextRequest) {
  try {
    // 1. 认证
    const supabase = await createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const userId = authData.user.id;

    // 2. 解析 multipart
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const tagsStr = formData.get("tags") as string | null;

    if (!file) {
      return NextResponse.json({ error: "请选择文件" }, { status: 400 });
    }

    // 3. 验证
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `不支持的文件格式: ${file.type}。支持 PDF/Markdown/TXT/DOCX` },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "文件大小不能超过 50MB" }, { status: 400 });
    }

    // 4. 读取文件
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const fileType = getFileType(file.type, file.name);
    const tags = tagsStr
      ? tagsStr.split(",").map((t) => t.trim()).filter(Boolean)
      : [];

    // 5. 上传到 Supabase Storage
    const admin = createAdminClient();
    const storagePath = `${userId}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await admin.storage
      .from("knowledge-docs")
      .upload(storagePath, fileBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("[knowledge/upload] Storage error:", uploadError);
      return NextResponse.json({ error: "文件上传失败" }, { status: 500 });
    }

    // 获取公开 URL
    const { data: urlData } = admin.storage
      .from("knowledge-docs")
      .getPublicUrl(storagePath);

    const fileUrl = urlData?.publicUrl || storagePath;

    // 6. 处理文档（解析→分块→向量化→存储）
    //    Note: 文件内容已经在 fileBuffer 中，直接处理而无需从 Storage 下载
    const result = await processDocument(fileBuffer, file.name, fileType, userId);

    // 7. 更新文档 URL 和标签
    if (tags.length > 0) {
      await admin
        .from("knowledge_docs")
        .update({ file_url: fileUrl, tags })
        .eq("id", result.docId);
    } else {
      await admin
        .from("knowledge_docs")
        .update({ file_url: fileUrl })
        .eq("id", result.docId);
    }

    return NextResponse.json({
      success: true,
      doc_id: result.docId,
      title: result.title,
      status: "ready",
      chunk_count: result.chunkCount,
      file_url: fileUrl,
    });
  } catch (error) {
    console.error("[knowledge/upload] Error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "上传处理失败",
      },
      { status: 500 }
    );
  }
}
