import { getPrisma, isDatabaseConfigured } from "../prisma";
import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from "./sample-catalog";
import type { CatalogResult, CategoryDTO, ProductDTO } from "./types";

function mapSampleProduct(p: (typeof SAMPLE_PRODUCTS)[number]): ProductDTO {
  const cat = SAMPLE_CATEGORIES.find((c) => c.id === p.categoryId);
  return {
    id: p.id,
    name: p.name,
    categoryId: p.categoryId,
    categoryName: cat?.name ?? "未分类",
    categorySlug: cat?.slug ?? "uncategorized",
    spec: p.spec,
    ecoGrade: p.ecoGrade,
    unit: p.unit,
    price: p.price,
    description: p.description,
    imageUrl: p.imageUrl,
    imagePath: p.imagePath,
    isPublished: p.isPublished,
    updatedAt: "2026-12-25T00:00:00.000Z",
  };
}

export async function listCategories(): Promise<CatalogResult<CategoryDTO[]>> {
  if (!isDatabaseConfigured()) {
    const data: CategoryDTO[] = SAMPLE_CATEGORIES.map((c) => ({
      ...c,
      productCount: SAMPLE_PRODUCTS.filter(
        (p) => p.categoryId === c.id && p.isPublished
      ).length,
    }));
    return { data, source: "sample" };
  }

  const prisma = getPrisma();
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: {
        select: { products: { where: { isPublished: true } } },
      },
    },
  });

  return {
    source: "database",
    data: rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      sortOrder: r.sortOrder,
      productCount: r._count.products,
    })),
  };
}

export async function listProducts(options?: {
  categorySlug?: string;
  query?: string;
  includeUnpublished?: boolean;
}): Promise<CatalogResult<ProductDTO[]>> {
  const { categorySlug, query, includeUnpublished = false } = options ?? {};
  const q = query?.trim().toLowerCase() ?? "";

  if (!isDatabaseConfigured()) {
    const filtered = SAMPLE_PRODUCTS.map(mapSampleProduct).filter((p) => {
      if (!includeUnpublished && !p.isPublished) return false;
      if (categorySlug && p.categorySlug !== categorySlug) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.spec.toLowerCase().includes(q) &&
        !p.ecoGrade.toLowerCase().includes(q) &&
        !(p.description ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return { data: filtered, source: "sample" };
  }

  const prisma = getPrisma();
  const rows = await prisma.product.findMany({
    where: {
      ...(includeUnpublished ? {} : { isPublished: true }),
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { spec: { contains: q, mode: "insensitive" } },
              { ecoGrade: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { category: true },
    orderBy: [{ updatedAt: "desc" }],
  });

  return {
    source: "database",
    data: rows.map((r) => ({
      id: r.id,
      name: r.name,
      categoryId: r.categoryId,
      categoryName: r.category.name,
      categorySlug: r.category.slug,
      spec: r.spec,
      ecoGrade: r.ecoGrade,
      unit: r.unit,
      price: r.price ? r.price.toFixed(2) : null,
      description: r.description,
      imageUrl: r.imageUrl,
      imagePath: r.imagePath,
      isPublished: r.isPublished,
      updatedAt: r.updatedAt.toISOString(),
    })),
  };
}

export async function getProductById(
  id: string,
  options?: { includeUnpublished?: boolean }
): Promise<CatalogResult<ProductDTO | null>> {
  const { includeUnpublished = false } = options ?? {};

  if (!isDatabaseConfigured()) {
    const found = SAMPLE_PRODUCTS.find((p) => p.id === id);
    if (!found || (!includeUnpublished && !found.isPublished)) {
      return { data: null, source: "sample" };
    }
    return { data: mapSampleProduct(found), source: "sample" };
  }

  const prisma = getPrisma();
  const row = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
  });

  if (!row || (!includeUnpublished && !row.isPublished)) {
    return { data: null, source: "database" };
  }

  return {
    source: "database",
    data: {
      id: row.id,
      name: row.name,
      categoryId: row.categoryId,
      categoryName: row.category.name,
      categorySlug: row.category.slug,
      spec: row.spec,
      ecoGrade: row.ecoGrade,
      unit: row.unit,
      price: row.price ? row.price.toFixed(2) : null,
      description: row.description,
      imageUrl: row.imageUrl,
      imagePath: row.imagePath,
      isPublished: row.isPublished,
      updatedAt: row.updatedAt.toISOString(),
    },
  };
}
