"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  X,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
} from "lucide-react";
import type { CategoryDTO, ProductDTO } from "@/lib/data/types";
import { compressImageToWebp } from "@/lib/image-compress";

interface ProductManagerProps {
  initialCategories: CategoryDTO[];
  initialProducts: ProductDTO[];
  dbConfigured: boolean;
  blobConfigured: boolean;
}

interface FormState {
  id?: string;
  name: string;
  categoryId: string;
  spec: string;
  ecoGrade: string;
  unit: string;
  price: string;
  description: string;
  imageUrl: string;
  imagePath: string;
  isPublished: boolean;
}

function emptyForm(defaultCategoryId: string): FormState {
  return {
    name: "",
    categoryId: defaultCategoryId,
    spec: "1220×2440×18mm",
    ecoGrade: "ENF级",
    unit: "张",
    price: "",
    description: "",
    imageUrl: "",
    imagePath: "",
    isPublished: true,
  };
}

export function ProductManager({
  initialCategories,
  initialProducts,
  dbConfigured,
  blobConfigured,
}: ProductManagerProps) {
  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(() =>
    emptyForm(initialCategories[0]?.id ?? "")
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  function openCreate() {
    setMessage(null);
    setForm(emptyForm(initialCategories[0]?.id ?? ""));
    setModalOpen(true);
  }

  function openEdit(p: ProductDTO) {
    setMessage(null);
    setForm({
      id: p.id,
      name: p.name,
      categoryId: p.categoryId,
      spec: p.spec,
      ecoGrade: p.ecoGrade,
      unit: p.unit,
      price: p.price ?? "",
      description: p.description ?? "",
      imageUrl: p.imageUrl ?? "",
      imagePath: p.imagePath ?? "",
      isPublished: p.isPublished,
    });
    setModalOpen(true);
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    if (!rawFile) return;

    setUploading(true);
    setMessage(null);

    try {
      const compressed = await compressImageToWebp(rawFile, {
        maxWidth: 1600,
        quality: 0.82,
      });

      const fd = new FormData();
      fd.append("file", compressed);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "图片上传失败");
      }

      setForm((prev) => ({
        ...prev,
        imageUrl: json.url,
        imagePath: json.pathname,
      }));
      setMessage({
        type: "success",
        text: `图片已自动压缩为 WebP（${Math.round(compressed.size / 1024)} KB）并上传成功`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "图片上传失败",
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const isEdit = Boolean(form.id);
      const url = isEdit ? `/api/products/${form.id}` : "/api/products";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          categoryId: form.categoryId,
          spec: form.spec,
          ecoGrade: form.ecoGrade,
          unit: form.unit,
          price: form.price,
          description: form.description,
          imageUrl: form.imageUrl || null,
          imagePath: form.imagePath || null,
          isPublished: form.isPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "保存失败");
      }

      const saved: ProductDTO = json.data;
      setProducts((prev) =>
        isEdit
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev]
      );
      setModalOpen(false);
      setMessage({
        type: "success",
        text: isEdit ? "产品已更新并同步至前台" : "新产品已发布并同步至前台",
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "保存失败",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(product: ProductDTO) {
    setMessage(null);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !product.isPublished }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "切换状态失败");
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? json.data : p))
      );
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "切换状态失败",
      });
    }
  }

  async function handleDelete(product: ProductDTO) {
    if (!window.confirm(`确定要删除「${product.name}」吗？关联的云端图片也会一并清理。`)) {
      return;
    }
    setMessage(null);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "删除失败");
      }
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setMessage({ type: "success", text: `已删除「${product.name}」` });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "删除失败",
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            板材产品与图片管理
          </h1>
          <p className="mt-1 text-xs text-[#78716C]">
            此处维护的数据写入 Neon Postgres 并实时同步前台展厅；与「板材计价器」相互独立。
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#B45309]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>新增板材产品</span>
        </button>
      </div>

      {/* Environment status alerts */}
      {!dbConfigured || !blobConfigured ? (
        <div className="mt-5 space-y-2">
          {!dbConfigured ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-4 py-3 text-xs text-[#92400E]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                <strong>未检测到 DATABASE_URL：</strong>
                当前列表显示的是内置示例数据（只读预览）。在 Vercel 开通 Neon Postgres 并配置环境变量后即可真实增删改。
              </span>
            </div>
          ) : null}
          {!blobConfigured ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E7E5E4] bg-white px-4 py-3 text-xs text-[#57534E]">
              <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#78716C]" aria-hidden="true" />
              <span>
                <strong>未检测到 BLOB_READ_WRITE_TOKEN：</strong>
                上传图片需先在 Vercel 控制台启用 Vercel Blob 并将令牌写入环境变量。
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      {message ? (
        <div
          role="status"
          className={`mt-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            message.type === "error"
              ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
              : "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]"
          }`}
        >
          {message.type === "error" ? (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{message.text}</span>
        </div>
      ) : null}

      {/* Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E7E5E4] bg-[#FAF5F2] text-xs font-semibold text-[#57534E]">
              <tr>
                <th className="px-4 py-3">图片</th>
                <th className="px-4 py-3">产品名称 / 分类</th>
                <th className="px-4 py-3">规格与环保</th>
                <th className="px-4 py-3 text-right">前台参考价</th>
                <th className="px-4 py-3 text-center">状态</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F0EC]">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF5F2]/60">
                  <td className="px-4 py-3">
                    <div className="h-12 w-16 overflow-hidden rounded-lg border border-[#E7E5E4] bg-[#F5F0EC]">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#A8A29E]">
                          <ImageIcon className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0F172A]">{p.name}</div>
                    <div className="text-xs text-[#78716C]">{p.categoryName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-medium text-[#0F172A] tabular-nums">
                      {p.spec}
                    </div>
                    <div className="text-xs text-[#78716C]">{p.ecoGrade}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#D97706] tabular-nums">
                    {p.price ? `¥${p.price}/${p.unit}` : "详询报价"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(p)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                        p.isPublished
                          ? "bg-[#DCFCE7] text-[#166534] hover:bg-[#BBF7D0]"
                          : "bg-[#F5F5F4] text-[#78716C] hover:bg-[#E7E5E4]"
                      }`}
                    >
                      {p.isPublished ? (
                        <>
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          展示中
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" aria-hidden="true" />
                          已下架
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="cursor-pointer rounded-lg p-1.5 text-[#57534E] transition-colors hover:bg-[#F5F0EC] hover:text-[#0F172A]"
                        aria-label={`编辑 ${p.name}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="cursor-pointer rounded-lg p-1.5 text-[#57534E] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                        aria-label={`删除 ${p.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? "编辑产品" : "新增产品"}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F5F0EC] pb-4">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {form.id ? "编辑板材产品" : "新增板材产品"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-[#78716C] hover:bg-[#F5F0EC] hover:text-[#0F172A]"
                aria-label="关闭弹窗"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#57534E]">
                  产品名称 *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="如：大王椰 ENF 级无醛生态免漆板 · 浅胡桃木"
                  className="mt-1 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm focus:border-[#78716C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    板材分类 *
                  </label>
                  <select
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm({ ...form, categoryId: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#D6D3D1] bg-white px-3 py-2 text-sm focus:border-[#78716C] focus:outline-none"
                  >
                    {initialCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    规格 *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.spec}
                    onChange={(e) => setForm({ ...form, spec: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm focus:border-[#78716C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    环保等级 *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.ecoGrade}
                    onChange={(e) =>
                      setForm({ ...form, ecoGrade: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm focus:border-[#78716C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    展示参考价（可选）
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="留空则显示详询"
                    className="mt-1 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm tabular-nums focus:border-[#78716C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    单位
                  </label>
                  <input
                    type="text"
                    required
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm focus:border-[#78716C] focus:outline-none"
                  />
                </div>
              </div>

              {/* Image upload */}
              <div>
                <label className="block text-xs font-semibold text-[#57534E]">
                  板材图片（上传前自动压缩为 WebP，最大宽 1600px）
                </label>
                <div className="mt-1.5 flex items-center gap-4">
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-[#E7E5E4] bg-[#F5F0EC]">
                    {form.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.imageUrl}
                        alt="预览"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#A8A29E]">
                        <ImageIcon className="h-6 w-6" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D6D3D1] bg-[#FAF5F2] px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#78716C]">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{uploading ? "压缩上传中..." : "选择并上传图片"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageUpload}
                        disabled={uploading}
                        className="sr-only"
                      />
                    </label>
                    {form.imageUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, imageUrl: "", imagePath: "" })
                        }
                        className="cursor-pointer text-left text-xs text-[#DC2626] hover:underline"
                      >
                        移除当前图片
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534E]">
                  产品描述与适用场景
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm focus:border-[#78716C] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) =>
                    setForm({ ...form, isPublished: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-[#D6D3D1] accent-[#D97706]"
                />
                立即在前台产品展示页公开显示
              </label>

              <div className="flex justify-end gap-2.5 border-t border-[#F5F0EC] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-[#D6D3D1] px-4 py-2 text-sm font-semibold text-[#57534E] hover:bg-[#F5F0EC]"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="cursor-pointer rounded-xl bg-[#D97706] px-5 py-2 text-sm font-semibold text-white hover:bg-[#B45309] disabled:opacity-60"
                >
                  {saving ? "保存中..." : "保存产品"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
