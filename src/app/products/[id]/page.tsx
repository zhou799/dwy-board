import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Layers,
  Ruler,
  ShieldCheck,
  Tag,
  Package,
} from "lucide-react";
import { SiteHeader } from "@/components/storefront/SiteHeader";
import { SiteFooter } from "@/components/storefront/SiteFooter";
import { getProductById, listProducts } from "@/lib/data/catalog";
import { ProductCard } from "@/components/storefront/ProductCard";

export const revalidate = 60;

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { id } = await params;
  const { data: product } = await getProductById(id);

  if (!product) {
    notFound();
  }

  const relatedRes = await listProducts({ categorySlug: product.categorySlug });
  const related = relatedRes.data
    .filter((p) => p.id !== product.id)
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-[#FAF5F2]">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link
          href="/products"
          className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#78716C] transition-colors hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回产品中心
        </Link>

        <div className="mt-6 grid gap-8 rounded-3xl border border-[#E7E5E4] bg-white p-6 shadow-xs lg:grid-cols-12 lg:p-10">
          {/* Image */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F5F0EC]">
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F5F0EC] via-[#EDE6DF] to-[#E5DDD5] p-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/90 text-[#78716C] shadow-xs">
                    <Layers className="h-8 w-8" aria-hidden="true" />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#57534E]">
                    {product.categoryName}
                  </p>
                  <p className="mt-1 text-xs text-[#78716C]">
                    管理员可在后台上传高清板材实拍图
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FAF5F2] px-3 py-1 text-xs font-semibold text-[#78716C]">
                {product.categoryName}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {product.ecoGrade}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-5 rounded-2xl bg-[#FAF5F2] p-5">
              {product.price ? (
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-xs font-medium text-[#78716C]">
                    展示参考价
                  </span>
                  <span className="text-3xl font-extrabold text-[#D97706]">
                    ¥{product.price}
                  </span>
                  <span className="text-sm text-[#78716C]">/ {product.unit}</span>
                </div>
              ) : (
                <div className="text-base font-semibold text-[#57534E]">
                  参考单价请详询门店实时报价
                </div>
              )}
              <p className="mt-1.5 text-xs text-[#78716C]">
                实际批发/工程成交价由管理员按当期行情现场核算。
              </p>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-[#E7E5E4] p-3.5">
                <dt className="flex items-center gap-1.5 text-xs text-[#78716C]">
                  <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                  标准规格
                </dt>
                <dd className="mt-1 font-semibold text-[#0F172A] tabular-nums">
                  {product.spec}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E7E5E4] p-3.5">
                <dt className="flex items-center gap-1.5 text-xs text-[#78716C]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  环保等级
                </dt>
                <dd className="mt-1 font-semibold text-[#0F172A]">
                  {product.ecoGrade}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E7E5E4] p-3.5">
                <dt className="flex items-center gap-1.5 text-xs text-[#78716C]">
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  所属分类
                </dt>
                <dd className="mt-1 font-semibold text-[#0F172A]">
                  {product.categoryName}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E7E5E4] p-3.5">
                <dt className="flex items-center gap-1.5 text-xs text-[#78716C]">
                  <Package className="h-3.5 w-3.5" aria-hidden="true" />
                  计价单位
                </dt>
                <dd className="mt-1 font-semibold text-[#0F172A]">
                  {product.unit}
                </dd>
              </div>
            </dl>

            {product.description ? (
              <div className="mt-6 border-t border-[#E7E5E4] pt-5">
                <h2 className="text-sm font-bold text-[#0F172A]">产品特点与适用场景</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                  {product.description}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {related.length > 0 ? (
          <section className="mt-14">
            <h2 className="text-xl font-bold text-[#0F172A]">同类推荐板材</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
