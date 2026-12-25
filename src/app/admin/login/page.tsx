"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Layers, Lock, AlertCircle, ArrowLeft } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "登录失败，请检查账号密码");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("网络请求失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF5F2] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#E7E5E4] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#78716C] text-white">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-[#0F172A]">
              管理员登录
            </h1>
            <p className="text-xs text-[#78716C]">
              大王椰板材 · 计价账单与产品维护端
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="admin-username"
              className="block text-xs font-semibold text-[#57534E]"
            >
              管理员账号
            </label>
            <input
              id="admin-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D6D3D1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#78716C] focus:ring-2 focus:ring-[#78716C]/20 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-[#57534E]"
            >
              管理员密码
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入环境变量配置的管理员密码"
              className="mt-1.5 w-full rounded-xl border border-[#D6D3D1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#78716C] focus:ring-2 focus:ring-[#78716C]/20 focus:outline-none"
            />
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D97706] px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#B45309] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "正在验证..." : "登录管理端"}</span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#F5F0EC] pt-4 text-xs text-[#78716C]">
          <Link
            href="/"
            className="inline-flex cursor-pointer items-center gap-1 hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            返回前台展示
          </Link>
          <span>本地默认测试密码见 .env.example</span>
        </div>
      </div>
    </div>
  );
}
