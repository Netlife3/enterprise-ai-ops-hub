"use server";

import { createServerSupabase } from "./server";
import { createAdminClient } from "./admin";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

// ============================================================================
// Server Actions — 在 Server Components / Client Components 中调用
// ============================================================================

async function getSupabaseOrError() {
  try {
    return { supabase: await createServerSupabase(), error: null };
  } catch (e) {
    return { supabase: null, error: (e as Error).message };
  }
}

export async function signIn(formData: FormData) {
  const { supabase, error: configError } = await getSupabaseOrError();
  if (configError || !supabase) return { error: configError || "服务未配置" };

  const headerList = await headers();
  const origin = headerList.get("origin") || "http://localhost:3000";

  const { data, error } = await supabase.auth.signInWithPassword({
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  if (data?.user) {
    // 确保 profile 存在
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id")
      .eq("id", data.user.id)
      .single();

    if (!profile) {
      await admin.from("profiles").insert({
        id: data.user.id,
        display_name:
          data.user.user_metadata?.display_name ||
          data.user.email?.split("@")[0] ||
          "",
        avatar_url: data.user.user_metadata?.avatar_url || null,
      });
    }
  }

  return { success: true };
}

export async function signUp(formData: FormData) {
  const { supabase, error: configError } = await getSupabaseOrError();
  if (configError || !supabase) return { error: configError || "服务未配置" };

  const headerList = await headers();
  const origin = headerList.get("origin") || "http://localhost:3000";

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const displayName = formData.get("displayName") as string;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  if (data?.user && !data?.session) {
    return { success: true, message: "请检查邮箱并点击确认链接完成注册" };
  }

  return { success: true };
}

export async function signOut() {
  try {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  } catch {}
  redirect("/login");
}

export async function resetPassword(formData: FormData) {
  const { supabase, error: configError } = await getSupabaseOrError();
  if (configError || !supabase) return { error: configError || "服务未配置" };

  const headerList = await headers();
  const origin = headerList.get("origin") || "http://localhost:3000";

  const email = formData.get("email") as string;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/reset-password`,
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  return { success: true, message: "密码重置链接已发送到您的邮箱" };
}

export async function updatePassword(formData: FormData) {
  const { supabase, error: configError } = await getSupabaseOrError();
  if (configError || !supabase) return { error: configError || "服务未配置" };

  const password = formData.get("password") as string;

  const { error } = await supabase.auth.updateUser({
    password,
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  return { success: true, message: "密码已更新，请重新登录" };
}

export async function getSession() {
  try {
    const supabase = await createServerSupabase();
    const { data } = await supabase.auth.getSession();
    return data.session;
  } catch {
    return null;
  }
}

export async function getUser() {
  try {
    const supabase = await createServerSupabase();
    const { data } = await supabase.auth.getUser();
    return data.user;
  } catch {
    return null;
  }
}

// ============================================================================
// Helpers
// ============================================================================

function translateAuthError(message: string): string {
  const errorMap: Record<string, string> = {
    "Invalid login credentials": "邮箱或密码错误",
    "Email not confirmed": "邮箱尚未验证，请检查收件箱",
    "User already registered": "该邮箱已注册",
    "Password should be at least 6 characters": "密码至少 6 位",
    "For security purposes, you can only request this once every 60 seconds":
      "请 60 秒后再试",
    "New password should be different from the old password":
      "新密码不能与旧密码相同",
  };

  for (const [key, value] of Object.entries(errorMap)) {
    if (message.includes(key)) return value;
  }

  return message;
}
