import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { listProducts } from "@/lib/data/catalog";
import { getPrisma } from "@/lib/prisma";

const productPayloadSchema = z.object({
  name: z.string().trim().min(1, "产品名称不能为空").max(120),
  categoryId: z.string().trim().min(1, "请选择板材分类"),
  spec: z.string().trim().min(1, "请填写规格，如 1220×2440×18mm").max(80),
  ecoGrade: z.string().trim().min(1, "请填写环保等级，如 ENF级").max(40),
  unit: z.string().trim().min(1).max(20).default("张"),
  price: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^\d+(?:\.\d{1,2})?$/.test(v),
      "参考单价需为非负数字，最多保留 2 位小数"
    ),
  description: z.string().trim().max(1000).optional().nullable(),
  imageUrl: z.string().url().optional().nullable().or(z.literal("")),
  imagePath: z.string().optional().nullable(),
  isPublished: z.boolean().optional().default(true),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeUnpublished = searchParams.get("all") === "1";

    if (includeUnpublished) {
      const session = await getAdminSession();
      if (!session) {
        return NextResponse.json({ error: "请先登录管理员账号" }, { status: 401 });
      }
    }

    const result = await listProducts({
      categorySlug: searchParams.get("category") ?? undefined,
      query: searchParams.get("q") ?? undefined,
      includeUnpublished,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "查询产品失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "未登录或会话已过期" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = productPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "表单数据有误" },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const data = parsed.data;

    const created = await prisma.product.create({
      data: {
        name: data.name,
        categoryId: data.categoryId,
        spec: data.spec,
        ecoGrade: data.ecoGrade,
        unit: data.unit,
        price: data.price,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
        imagePath: data.imagePath || null,
        isPublished: data.isPublished,
      },
      include: { category: true },
    });

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json(
      {
        data: {
          id: created.id,
          name: created.name,
          categoryId: created.categoryId,
          categoryName: created.category.name,
          categorySlug: created.category.slug,
          spec: created.spec,
          ecoGrade: created.ecoGrade,
          unit: created.unit,
          price: created.price ? created.price.toFixed(2) : null,
          description: created.description,
          imageUrl: created.imageUrl,
          imagePath: created.imagePath,
          isPublished: created.isPublished,
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "新增产品失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
