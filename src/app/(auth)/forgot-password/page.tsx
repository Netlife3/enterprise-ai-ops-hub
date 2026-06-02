"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react";

import { resetPassword } from "@/lib/supabase/auth";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type FormState = {
  error?: string;
  success?: boolean;
  message?: string;
};

// ============================================================================
// 忘记密码页面
// ============================================================================

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    async (_prev, formData) => {
      const result = forgotPasswordSchema.safeParse({
        email: formData.get("email"),
      });

      if (!result.success) {
        const issue = result.error.issues[0];
        return { error: issue.message };
      }

      const response = await resetPassword(formData);
      return response;
    },
    {}
  );

  // 发送成功
  if (state?.success) {
    return (
      <div className="space-y-8">
        <Card className="border-emerald-200/60 bg-emerald-50/50 shadow-sm dark:border-emerald-800/60 dark:bg-emerald-950/20">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 ring-4 ring-emerald-50 dark:bg-emerald-900/50 dark:ring-emerald-950/50">
              <CheckCircle className="size-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold tracking-tight">
                重置链接已发送
              </h2>
              <p className="text-sm text-muted-foreground">
                {state.message}
              </p>
            </div>
            <Button variant="outline" onClick={() => router.push("/login")}>
              返回登录
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Card className="border-zinc-200/60 shadow-sm dark:border-zinc-800/60">
        <CardHeader className="space-y-1.5 pb-6">
          <h1 className="text-xl font-semibold tracking-tight">忘记密码</h1>
          <p className="text-sm text-muted-foreground">
            输入您的注册邮箱，我们将发送密码重置链接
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
              <Label htmlFor="email">邮箱</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="name@company.com"
                  className="pl-10"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  发送中...
                </span>
              ) : (
                "发送重置链接"
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex-col gap-4 pt-0">
          <Separator className="bg-zinc-200/60 dark:bg-zinc-800/60" />
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            返回登录
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
