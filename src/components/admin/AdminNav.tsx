"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Calculator,
  Package,
  ExternalLink,
  LogOut,
  Download,
  Layers,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function AdminNav({ username }: { username: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installTip, setInstallTip] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return;
    }
    setInstallTip(
      "请点击浏览器地址栏右侧的「安装」图标（Edge/Chrome），或 Safari 菜单「添加到程序坞」生成桌面快捷方式。"
    );
    window.setTimeout(() => setInstallTip(null), 6000);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navItems = [
    { href: "/admin", label: "板材计价器", icon: Calculator },
    { href: "/admin/products", label: "产品与图片管理", icon: Package },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E5E4] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="flex cursor-pointer items-center gap-2 text-[#0F172A]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#78716C] text-white">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="hidden text-sm font-bold sm:inline">
              大王椰 · 管理端
            </span>
          </Link>

          <nav aria-label="后台导航" className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "bg-[#FAF5F2] text-[#D97706] ring-1 ring-[#D97706]/30"
                      : "text-[#57534E] hover:bg-[#F5F0EC] hover:text-[#0F172A]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D6D3D1] bg-[#FAF5F2] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#D97706] hover:text-[#D97706]"
            title="安装为桌面快捷方式"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">安装到桌面</span>
          </button>

          <Link
            href="/"
            className="hidden cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:bg-[#F5F0EC] hover:text-[#0F172A] sm:inline-flex"
          >
            <span>前台展厅</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <span className="hidden text-xs text-[#A8A29E] lg:inline">
            {username}
          </span>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626] disabled:opacity-50"
            title="退出登录"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">退出</span>
          </button>
        </div>
      </div>

      {installTip ? (
        <div className="border-t border-[#FDE68A] bg-[#FEF3C7] px-4 py-2 text-center text-xs text-[#92400E]">
          {installTip}
        </div>
      ) : null}
    </header>
  );
}
