import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { SiteHeader } from "@/components/storefront/SiteHeader";
import { SiteFooter } from "@/components/storefront/SiteFooter";
import { ProductCard } from "@/components/storefront/ProductCard";
import { listCategories, listProducts } from "@/lib/data/catalog";

export const revalidate = 60;

export const metadata = {
  title: "产品中心",
  description: "按板材分类与关键词浏览大王椰全系列环保板材产品。",
};

interface ProductsPageProps {
  searchParams: Promise<{ category?: string; q?: string }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const activeCategory = params.category?.trim() || "";
  const query = params.q?.trim() || "";

  const [categoriesRes, productsRes] = await Promise.all([
    listCategories(),
    listProducts({
      categorySlug: activeCategory || undefined,
      query: query || undefined,
    }),
  ]);

  const categories = categoriesRes.data;
  const products = productsRes.data;

  return (
    <div className="min-h-screen bg-[#FAF5F2]">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col justify-between gap-6 border-b border-[#E7E5E4] pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-widest text-[#D97706] uppercase">
              PRODUCT CATALOG
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
              大王椰板材产品中心
            </h1>
            <p className="mt-2 text-sm text-[#57534E]">
              共检索到 <span className="font-semibold text-[#0F172A] tabular-nums">{products.length}</span> 款符合条件的板材产品
            </p>
          </div>

          <form
            action="/products"
            method="GET"
            className="flex w-full max-w-md items-center gap-2"
          >
            {activeCategory ? (
              <input type="hidden" name="category" value={activeCategory} />
            ) : null}
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]"
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="搜索名称、规格（如 18mm）或环保等级..."
                className="w-full rounded-xl border border-[#D6D3D1] bg-white py-2.5 pr-3 pl-10 text-sm text-[#0F172A] placeholder:text-[#A8A29E] focus:border-[#78716C] focus:ring-2 focus:ring-[#78716C]/20 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#78716C]"
            >
              搜索
            </button>
          </form>
        </div>

        {/* Category filter pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[#78716C]">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            分类：
          </span>
          <Link
            href={query ? `/products?q=${encodeURIComponent(query)}` : "/products"}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              !activeCategory
                ? "bg-[#78716C] text-white"
                : "border border-[#E7E5E4] bg-white text-[#57534E] hover:border-[#78716C]"
            }`}
          >
            全部
          </Link>
          {categories.map((cat) => {
            const isActive = activeCategory === cat.slug;
            const href = query
              ? `/products?category=${cat.slug}&q=${encodeURIComponent(query)}`
              : `/products?category=${cat.slug}`;
            return (
              <Link
                key={cat.id}
                href={href}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-[#78716C] text-white"
                    : "border border-[#E7E5E4] bg-white text-[#57534E] hover:border-[#78716C]"
                }`}
              >
                {cat.name}
              </Link>
            );
          })}
        </div>

        {/* Product grid */}
        {products.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-2xl border border-[#E7E5E4] bg-white px-6 py-16 text-center">
            <p className="text-base font-semibold text-[#0F172A]">
              未找到匹配的板材产品
            </p>
            <p className="mt-2 text-sm text-[#78716C]">
              请尝试更换关键词或清除分类筛选条件。
            </p>
            <Link
              href="/products"
              className="mt-5 inline-flex cursor-pointer items-center rounded-xl bg-[#78716C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#57534E]"
            >
              重置筛选
            </Link>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
