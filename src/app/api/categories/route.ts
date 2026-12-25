import { NextResponse } from "next/server";
import { listCategories } from "@/lib/data/catalog";

export async function GET() {
  try {
    const result = await listCategories();
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "加载分类失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
