"use client";

import { useState, useEffect } from "react";
import { Save, Settings, Palette, BarChart3, Shield, CheckCircle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

export default function SettingsPage() {
  const [brandName, setBrandName] = useState("");
  const [tone, setTone] = useState("professional");
  const [customTone, setCustomTone] = useState("");
  const [bannedWords, setBannedWords] = useState("");
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [usage, setUsage] = useState({ conversations: 0, contents: 0, campaigns: 0, reports: 0, tokens: 0 });

  useEffect(() => {
    async function load() {
      try {
        const [brandRes, usageRes] = await Promise.all([
          fetch("/api/v1/settings/brand"),
          fetch("/api/v1/analytics"),
        ]);
        if (brandRes.ok) {
          const { data } = await brandRes.json();
          if (data) { setBrandName(data.brand_name || ""); setTone(data.tone || "professional"); setCustomTone(data.custom_tone || ""); setBannedWords((data.banned_words || []).join(", ")); }
        }
        if (usageRes.ok) {
          const { data } = await usageRes.json();
          if (data) setUsage({ conversations: data.total_conversations, contents: data.total_contents, campaigns: data.total_campaigns, reports: data.total_reports, tokens: data.total_tokens });
        }
      } catch {} finally { setLoaded(true); }
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/v1/settings/brand", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand_name: brandName,
          tone,
          custom_tone: customTone || null,
          banned_words: bannedWords.split(",").map((w) => w.trim()).filter(Boolean),
        }),
      });
      if (res.ok) toast.success("保存成功");
      else toast.error("保存失败");
    } catch { toast.error("保存失败"); }
    finally { setSaving(false); }
  }

  const tones = [
    { value: "professional", label: "正式专业", desc: "适合B2B和企业正式场合" },
    { value: "friendly", label: "亲切友好", desc: "温暖、平易近人的口吻" },
    { value: "humorous", label: "幽默风趣", desc: "轻松活泼，适合社交媒体" },
    { value: "authoritative", label: "权威可信", desc: "专业、有深度的专家口吻" },
    { value: "casual", label: "轻松随意", desc: "日常对话风格" },
  ];

  if (!loaded) return <div className="flex items-center justify-center h-full"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1"><h2 className="text-2xl font-bold tracking-tight">设置</h2><p className="text-sm text-muted-foreground">管理品牌配置和账户信息</p></div>

      {/* Brand */}
      <Card className="border-zinc-200/60 dark:border-zinc-800/60">
        <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><Palette className="size-4" />品牌配置</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5"><Label>品牌名称</Label><Input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="输入品牌名称" className="max-w-sm" /></div>
          <div className="space-y-2">
            <Label>品牌调性</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {tones.map((t) => (
                <button key={t.value} type="button" onClick={() => setTone(t.value)}
                  className={`rounded-lg border px-4 py-3 text-left transition-colors ${tone === t.value ? "border-zinc-400 bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800" : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"}`}>
                  <p className="text-sm font-medium">{t.label}</p><p className="text-[11px] text-muted-foreground">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5"><Label>自定义 TONE 指令</Label><Input value={customTone} onChange={(e) => setCustomTone(e.target.value)} placeholder="如：始终使用敬语" className="max-w-sm" /></div>
          <div className="space-y-1.5"><Label>禁用词列表（逗号分隔）</Label><Input value={bannedWords} onChange={(e) => setBannedWords(e.target.value)} placeholder="如：便宜, 白菜价" className="max-w-sm" /></div>
          <Button onClick={handleSave} disabled={saving} className="rounded-xl">{saving ? <><Loader2 className="size-4 animate-spin" />保存中...</> : <><Save className="size-4" />保存配置</>}</Button>
        </CardContent>
      </Card>

      {/* Usage */}
      <Card className="border-zinc-200/60 dark:border-zinc-800/60">
        <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><BarChart3 className="size-4" />API 用量统计</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[{ label: "对话", value: usage.conversations }, { label: "内容", value: usage.contents }, { label: "活动", value: usage.campaigns }, { label: "周报", value: usage.reports }, { label: "Tokens", value: `${(usage.tokens / 1000).toFixed(0)}K` }].map((s) => (
              <div key={s.label} className="rounded-xl border border-zinc-200 px-4 py-4 text-center dark:border-zinc-800">
                <p className="text-2xl font-bold tabular-nums">{s.value}</p>
                <p className="text-[11px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Account */}
      <Card className="border-zinc-200/60 dark:border-zinc-800/60">
        <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><Shield className="size-4" />账户安全</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>密码管理由 Supabase Auth 托管</p>
          <p className="text-xs">修改密码请通过登录页面的「忘记密码」功能进行操作</p>
        </CardContent>
      </Card>
    </div>
  );
}
