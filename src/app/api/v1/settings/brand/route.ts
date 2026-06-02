import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// GET /api/v1/settings/brand — 获取品牌设置
export async function GET() {
  try {
    const supabase = await createServerSupabase();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const { data } = await supabase
      .from("brand_settings")
      .select("*")
      .eq("user_id", authData.user.id)
      .single();

    if (!data) {
      return NextResponse.json({
        data: { brand_name: "", tone: "professional", custom_tone: null, banned_words: [] },
      });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}

// PUT /api/v1/settings/brand — 更新品牌设置
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const body = await request.json();
    const admin = createAdminClient();

    const { data: existing } = await supabase
      .from("brand_settings")
      .select("id")
      .eq("user_id", authData.user.id)
      .single();

    let result;
    if (existing) {
      result = await admin
        .from("brand_settings")
        .update({
          brand_name: body.brand_name,
          tone: body.tone,
          custom_tone: body.custom_tone || null,
          banned_words: body.banned_words || [],
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", authData.user.id)
        .select("*")
        .single();
    } else {
      result = await admin
        .from("brand_settings")
        .insert({
          user_id: authData.user.id,
          brand_name: body.brand_name || "",
          tone: body.tone || "professional",
          custom_tone: body.custom_tone || null,
          banned_words: body.banned_words || [],
        })
        .select("*")
        .single();
    }

    if (result.error) return NextResponse.json({ error: "保存失败" }, { status: 500 });
    return NextResponse.json({ data: result.data, success: true });
  } catch {
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
