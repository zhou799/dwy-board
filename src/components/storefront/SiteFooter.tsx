import Link from "next/link";
import { Layers, ShieldCheck } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[#E7E5E4] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-[#0F172A]">
              <Layers className="h-5 w-5 text-[#78716C]" aria-hidden="true" />
              <span className="text-base font-bold">大王椰板材 · 产品展厅</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
              聚焦绿色环保家居板材展示，覆盖生态免漆板、森芯健康板、多层实木板、细木工板、饰面板及石膏板辅材体系。
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">快速入口</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#57534E]">
              <li>
                <Link
                  href="/products"
                  className="cursor-pointer transition-colors hover:text-[#D97706]"
                >
                  全部板材产品
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=eco-board"
                  className="cursor-pointer transition-colors hover:text-[#D97706]"
                >
                  生态板 / 免漆板
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="cursor-pointer transition-colors hover:text-[#D97706]"
                >
                  管理员快捷计价与账单导出
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">环保与品质标准</h3>
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#E7E5E4] bg-[#FAF5F2] p-3.5 text-xs leading-relaxed text-[#57534E]">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                aria-hidden="true"
              />
              <span>
                支持 ENF / E0 环保等级展示与规格检索。页面参考单价仅供展示，实际成交价以管理员计价账单为准。
              </span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[#E7E5E4] pt-6 text-xs text-[#78716C] sm:flex-row">
          <p>© {new Date().getFullYear()} 大王椰板材展示与计价系统</p>
          <p>Next.js · Neon Postgres · Vercel Blob · PWA</p>
        </div>
      </div>
    </footer>
  );
}
