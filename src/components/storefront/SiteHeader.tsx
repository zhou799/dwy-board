import Link from "next/link";
import { Layers, Calculator, ArrowUpRight } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E5E4] bg-[#FAF5F2]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex cursor-pointer items-center gap-2.5 text-[#0F172A] transition-opacity duration-200 hover:opacity-85"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#78716C] text-white shadow-xs">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight">大王椰板材</div>
            <div className="text-[11px] tracking-wider text-[#78716C] uppercase">
              DWYWOOD · 环保家居建材
            </div>
          </div>
        </Link>

        <nav
          aria-label="主导航"
          className="flex items-center gap-2 text-sm font-medium sm:gap-5"
        >
          <Link
            href="/"
            className="cursor-pointer rounded-md px-2.5 py-1.5 text-[#57534E] transition-colors duration-200 hover:bg-[#F5F0EC] hover:text-[#0F172A]"
          >
            首页
          </Link>
          <Link
            href="/products"
            className="cursor-pointer rounded-md px-2.5 py-1.5 text-[#57534E] transition-colors duration-200 hover:bg-[#F5F0EC] hover:text-[#0F172A]"
          >
            产品中心
          </Link>
          <a
            href="https://www.dwywood.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-[#57534E] transition-colors duration-200 hover:bg-[#F5F0EC] hover:text-[#0F172A] md:inline-flex"
          >
            品牌参考
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <Link
            href="/admin"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors duration-200 hover:bg-[#78716C] sm:text-sm"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>管理计价端</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
