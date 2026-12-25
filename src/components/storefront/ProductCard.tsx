import Link from "next/link";
import { Layers, ShieldCheck, ArrowRight } from "lucide-react";
import type { ProductDTO } from "@/lib/data/types";

export function ProductCard({ product }: { product: ProductDTO }) {
  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D6D3D1] hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F0EC]">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F5F0EC] via-[#EDE6DF] to-[#E5DDD5] p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/80 text-[#78716C] shadow-xs">
              <Layers className="h-6 w-6" aria-hidden="true" />
            </div>
            <span className="mt-3 text-xs font-medium text-[#78716C]">
              {product.categoryName}
            </span>
          </div>
        )}

        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#0F172A] shadow-xs backdrop-blur-xs">
          <ShieldCheck className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
          {product.ecoGrade}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="text-xs font-medium text-[#78716C]">
          {product.categoryName} · {product.spec}
        </div>
        <h3 className="mt-1.5 line-clamp-2 text-base font-bold text-[#0F172A] transition-colors group-hover:text-[#D97706]">
          {product.name}
        </h3>
        {product.description ? (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
            {product.description}
          </p>
        ) : null}

        <div className="mt-auto flex items-end justify-between border-t border-[#F5F0EC] pt-4">
          <div>
            {product.price ? (
              <div className="tabular-nums">
                <span className="text-xs text-[#78716C]">参考价 </span>
                <span className="text-lg font-bold text-[#D97706]">
                  ¥{product.price}
                </span>
                <span className="text-xs text-[#78716C]">/{product.unit}</span>
              </div>
            ) : (
              <span className="text-sm font-medium text-[#78716C]">详询门店报价</span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#78716C] transition-colors group-hover:text-[#0F172A]">
            查看详情
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
