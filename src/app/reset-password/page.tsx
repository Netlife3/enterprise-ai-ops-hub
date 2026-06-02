"use client";

import { useState, useActionState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, CheckCircle } from "lucide-react";

import { updatePassword } from "@/lib/supabase/auth";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardContent } from "@/components/ui/card";

type FormState = {
  error?: string;
  success?: boolean;
  message?: string;
};

// ============================================================================
// 重置密码页面（从邮箱链接跳转过来，URL 中携带 token）
// ============================================================================

function ResetPasswordForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    async (_prev, formData) => {
      const result = resetPasswordSchema.safeParse({
        password: formData.get("password"),
        confirmPassword: formData.get("confirmPassword"),
      });

      if (!result.success) {
        const issue = result.error.issues[0];
        return { error: issue.message };
      }

      const response = await updatePassword(formData);

      if (response.error) return { error: response.error };
      return response;
    },
    {}
  );

  // 重置成功
  if (state?.success) {
    return (
      <Card className="border-emerald-200/60 bg-emerald-50/50 shadow-sm dark:border-emerald-800/60 dark:bg-emerald-950/20">
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 ring-4 ring-emerald-50 dark:bg-emerald-900/50 dark:ring-emerald-950/50">
            <CheckCircle className="size-8 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight">
              密码已更新
            </h2>
            <p className="text-sm text-muted-foreground">
              请使用新密码重新登录
            </p>
          </div>
          <Button onClick={() => router.push("/login")}>去登录</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-zinc-200/60 shadow-sm dark:border-zinc-800/60">
      <CardHeader className="space-y-1.5 pb-6">
        <h1 className="text-xl font-semibold tracking-tight">设置新密码</h1>
        <p className="text-sm text-muted-foreground">
          请输入您的新密码
        </p>
      </CardHeader>

      <CardContent>
        <form action={formAction} className="space-y-5">
          {state?.error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {state.error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">新密码</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="至少 8 位，包含大小写字母和数字"
                className="pr-10"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">确认密码</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                placeholder="再次输入密码"
                className="pr-10"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
              >
                {showConfirm ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <span className="flex items-center gap-2">
                <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                更新中...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <KeyRound className="size-4" />
                更新密码
              </span>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Page wrapper with Suspense boundary
// ============================================================================

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-6 dark:bg-zinc-950">
      <div className="w-full max-w-sm">
        <Suspense fallback={null}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
