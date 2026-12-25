import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { deleteProductImage } from "@/lib/storage";

const updateSchema = z.object({
  name: z.string().trim().min(1, "产品名称不能为空").max(120).optional(),
  categoryId: z.string().trim().min(1).optional(),
  spec: z.string().trim().min(1).max(80).optional(),
  ecoGrade: z.string().trim().min(1).max(40).optional(),
  unit: z.string().trim().min(1).max(20).optional(),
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
  isPublished: z.boolean().optional(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "未登录或会话已过期" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "表单数据有误" },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "产品不存在" }, { status: 404 });
    }

    const data = parsed.data;
    const nextImageUrl =
      data.imageUrl !== undefined ? data.imageUrl || null : existing.imageUrl;
    const nextImagePath =
      data.imagePath !== undefined ? data.imagePath || null : existing.imagePath;

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.spec !== undefined ? { spec: data.spec } : {}),
        ...(data.ecoGrade !== undefined ? { ecoGrade: data.ecoGrade } : {}),
        ...(data.unit !== undefined ? { unit: data.unit } : {}),
        ...(body.price !== undefined ? { price: data.price } : {}),
        ...(data.description !== undefined
          ? { description: data.description || null }
          : {}),
        imageUrl: nextImageUrl,
        imagePath: nextImagePath,
        ...(data.isPublished !== undefined
          ? { isPublished: data.isPublished }
          : {}),
      },
      include: { category: true },
    });

    // Clean up replaced blob image so free storage is not wasted
    if (existing.imageUrl && existing.imageUrl !== nextImageUrl) {
      await deleteProductImage(existing.imageUrl);
    }

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);

    return NextResponse.json({
      data: {
        id: updated.id,
        name: updated.name,
        categoryId: updated.categoryId,
        categoryName: updated.category.name,
        categorySlug: updated.category.slug,
        spec: updated.spec,
        ecoGrade: updated.ecoGrade,
        unit: updated.unit,
        price: updated.price ? updated.price.toFixed(2) : null,
        description: updated.description,
        imageUrl: updated.imageUrl,
        imagePath: updated.imagePath,
        isPublished: updated.isPublished,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "更新产品失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "未登录或会话已过期" }, { status: 401 });
    }

    const { id } = await context.params;
    const prisma = getPrisma();
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "产品不存在" }, { status: 404 });
    }

    await prisma.product.delete({ where: { id } });

    if (existing.imageUrl) {
      await deleteProductImage(existing.imageUrl);
    }

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "删除产品失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
