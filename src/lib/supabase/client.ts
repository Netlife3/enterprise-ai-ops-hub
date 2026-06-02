import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// ============================================================================
// Browser Client — 用于客户端组件 (Client Components)
//
// 注意：Database 泛型使用 any 因为手动编写的 Database 类型与 Supabase JS v2
// 的 GenericSchema 类型不完全兼容。待执行 supabase gen types 后替换。
// ============================================================================

let browserClient: SupabaseClient | null = null;

export function createBrowserClient(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export function getBrowserClient(): SupabaseClient {
  if (!browserClient) {
    browserClient = createBrowserClient();
  }
  return browserClient;
}
