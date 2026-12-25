import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { uploadProductImage } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "未登录或会话已过期" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "请选择要上传的图片文件" }, { status: 400 });
    }

    const stored = await uploadProductImage(file);
    return NextResponse.json(stored, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "图片上传失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
