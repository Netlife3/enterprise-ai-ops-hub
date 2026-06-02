"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, FileText, X, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ============================================================================
// DocUploader — 拖拽上传文档区域
// ============================================================================

const ALLOWED_EXTENSIONS = [".pdf", ".md", ".txt", ".docx"];
const ALLOWED_MIME = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

type UploadState = {
  file: File;
  progress: number;
  status: "uploading" | "processing" | "done" | "error";
  message?: string;
};

type DocUploaderProps = {
  onUploaded: () => void;
};

export function DocUploader({ onUploaded }: DocUploaderProps) {
  const [uploads, setUploads] = useState<UploadState[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function validateFile(file: File): string | null {
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return `不支持的文件格式: ${ext}。支持 PDF/MD/TXT/DOCX`;
    }
    if (file.size > 50 * 1024 * 1024) {
      return "文件大小不能超过 50MB";
    }
    if (!ALLOWED_MIME.includes(file.type) && file.type !== "") {
      // Don't block on empty mime type (some systems)
    }
    return null;
  }

  async function uploadFile(file: File) {
    const uploadState: UploadState = { file, progress: 0, status: "uploading" };
    setUploads((prev) => [...prev, uploadState]);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/v1/knowledge/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error || "上传失败");
      }

      const data = await res.json();
      setUploads((prev) =>
        prev.map((u) =>
          u.file === file
            ? { ...u, status: "done" as const, progress: 100, message: `${data.chunk_count} 个分块` }
            : u
        )
      );

      toast.success(`${file.name} 上传成功`);
      onUploaded();
    } catch (error) {
      setUploads((prev) =>
        prev.map((u) =>
          u.file === file
            ? { ...u, status: "error" as const, message: error instanceof Error ? error.message : "上传失败" }
            : u
        )
      );
      toast.error(error instanceof Error ? error.message : "上传失败");
    }
  }

  function handleFiles(files: FileList | File[]) {
    const fileArr = Array.from(files);
    for (const file of fileArr) {
      const error = validateFile(file);
      if (error) {
        toast.error(error);
        continue;
      }
      uploadFile(file);
    }
  }

  return (
    <div className="space-y-4">
      {/* 拖拽区 */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors",
          isDragging
            ? "border-zinc-400 bg-zinc-100 dark:border-zinc-500 dark:bg-zinc-800"
            : "border-zinc-300 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/50"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={ALLOWED_EXTENSIONS.join(",")}
          multiple
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <div className="flex flex-col items-center gap-2">
          <div className="flex size-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
            <Upload className="size-6 text-zinc-400" />
          </div>
          <p className="text-sm font-medium">
            拖拽文件到此处或<span className="text-primary">点击上传</span>
          </p>
          <p className="text-xs text-muted-foreground">
            支持 PDF / Markdown / TXT / DOCX，最大 50MB
          </p>
        </div>
      </div>

      {/* 上传列表 */}
      {uploads.map((u, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
        >
          <FileText className="size-5 shrink-0 text-zinc-400" />
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium">{u.file.name}</p>
            {u.message && (
              <p className="text-xs text-muted-foreground">{u.message}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {u.status === "uploading" && (
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            )}
            {u.status === "processing" && (
              <Badge variant="outline" className="text-[10px]">处理中</Badge>
            )}
            {u.status === "done" && (
              <CheckCircle className="size-4 text-emerald-500" />
            )}
            {u.status === "error" && (
              <AlertCircle className="size-4 text-destructive" />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
