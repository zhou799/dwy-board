import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Layers,
  Leaf,
  Palette,
  ShieldCheck,
} from "lucide-react";
import { SiteHeader } from "@/components/storefront/SiteHeader";
import { SiteFooter } from "@/components/storefront/SiteFooter";
import { ProductCard } from "@/components/storefront/ProductCard";
import { listCategories, listProducts } from "@/lib/data/catalog";

export const revalidate = 60;

const BRAND_PILLARS = [
  {
    icon: Leaf,
    title: "ENF 级绿色环保",
    desc: "聚焦无醛添加与净醛抗菌工艺，顺应现代高标准绿色家居要求，让全屋板材更安心。",
  },
  {
    icon: Palette,
    title: "饰面美学矩阵",
    desc: "涵盖浅胡桃木、奶油白橡、缅甸柚木等多风格花色，适配现代简约、原木与轻奢空间。",
  },
  {
    icon: ShieldCheck,
    title: "科学稳定结构",
    desc: "从十一层实木多层防潮基材到森芯门墙柜一体大板，兼顾抗变形、防潮与高握钉力。",
  },
  {
    icon: Award,
    title: "全品类一站配齐",
    desc: "生态免漆板、多层板、细木工板、饰面板与石膏板辅材完整覆盖家装各环节。",
  },
];

export default async function HomePage() {
  const [categoriesRes, productsRes] = await Promise.all([
    listCategories(),
    listProducts(),
  ]);

  const categories = categoriesRes.data;
  const featuredProducts = productsRes.data.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#FAF5F2]">
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[#E7E5E4] bg-gradient-to-b from-white via-[#FAF5F2] to-[#FAF5F2]">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E5E4] bg-white px-3.5 py-1 text-xs font-semibold text-[#78716C] shadow-2xs">
                <Leaf className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                <span>大王椰板材 · 始于 2000 年的绿色家居建材</span>
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl sm:leading-[1.15]">
                自然木韵与
                <span className="text-[#D97706]">环保工艺</span>
                <br />
                构筑安心全屋空间
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#57534E]">
                精选生态免漆板、森芯健康板、多层实木板与细木工板全系列产品。清晰呈现规格参数、环保等级与参考单价，让选材更透明高效。
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/products"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#D97706] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-[#B45309]"
                >
                  <span>浏览全部板材</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/admin"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D6D3D1] bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] transition-colors duration-200 hover:border-[#78716C] hover:bg-[#F5F0EC]"
                >
                  <span>进入管理员计价端</span>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[#57534E]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                  ENF / E0 环保标准
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                  多规格标准尺码
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                  实时同步后台产品库
                </span>
              </div>
            </div>

            {/* Right architectural showroom card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-[#E7E5E4] bg-white p-6 shadow-sm sm:p-8">
                <div className="flex items-center justify-between border-b border-[#F5F0EC] pb-4">
                  <div>
                    <div className="text-xs font-semibold tracking-wider text-[#78716C] uppercase">
                      CORE PRODUCT MATRIX
                    </div>
                    <div className="mt-1 text-lg font-bold text-[#0F172A]">
                      核心板材分类
                    </div>
                  </div>
                  <Layers className="h-6 w-6 text-[#D97706]" aria-hidden="true" />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/products?category=${cat.slug}`}
                      className="group cursor-pointer rounded-xl border border-[#E7E5E4] bg-[#FAF5F2] p-3.5 transition-all duration-200 hover:border-[#D97706] hover:bg-white"
                    >
                      <div className="text-sm font-semibold text-[#0F172A] group-hover:text-[#D97706]">
                        {cat.name}
                      </div>
                      <div className="mt-1 text-xs text-[#78716C] tabular-nums">
                        {cat.productCount ?? 0} 款展示产品
                      </div>
                    </Link>
                  ))}
                </div>

                {productsRes.source === "sample" ? (
                  <p className="mt-5 rounded-lg bg-[#FEF3C7]/60 px-3 py-2 text-xs text-[#92400E]">
                    当前展示内置示例板材库；在 Vercel 绑定 Neon Postgres 后将自动切换为云端实时数据。
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* Brand Pillars */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-widest text-[#D97706] uppercase">
              WHY DWYWOOD
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              从环保基材到饰面美学，专注每一张好板
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BRAND_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E7E5E4] bg-white p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF5F2] text-[#D97706]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#0F172A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Featured Products */}
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-widest text-[#D97706] uppercase">
                FEATURED CATALOG
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                精选板材产品
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#78716C] transition-colors hover:text-[#D97706]"
            >
              <span>查看全部产品</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
