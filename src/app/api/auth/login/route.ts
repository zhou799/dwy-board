import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAdminSessionToken,
  getSessionCookieOptions,
  verifyAdminCredentials,
} from "@/lib/auth";

const loginSchema = z.object({
  username: z.string().trim().min(1, "请输入管理员账号"),
  password: z.string().min(1, "请输入管理员密码"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "参数无效" },
        { status: 400 }
      );
    }

    const ok = verifyAdminCredentials(
      parsed.data.username,
      parsed.data.password
    );
    if (!ok) {
      return NextResponse.json(
        { error: "账号或密码不正确" },
        { status: 401 }
      );
    }

    const token = await createAdminSessionToken(parsed.data.username);
    const response = NextResponse.json({ ok: true, username: parsed.data.username });
    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "登录失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
