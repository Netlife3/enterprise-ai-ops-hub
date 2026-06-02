import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// ============================================================================
// Admin Client — 用于服务端特权操作（绕过 RLS）
// ⚠️ 仅在服务端使用，绝不暴露给客户端
// ============================================================================

let adminClient: SupabaseClient | null = null;

export function createAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL === "your_project_url_here" ||
      !process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith("http")) {
    throw new Error(
      "Supabase 尚未配置。请在 .env.local 中填入 NEXT_PUBLIC_SUPABASE_URL"
    );
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY === "your_service_role_key_here") {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY 尚未配置。请在 .env.local 中填入真实密钥。"
    );
  }

  adminClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  return adminClient;
}
