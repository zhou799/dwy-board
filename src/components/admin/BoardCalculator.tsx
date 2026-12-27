"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Copy,
  FileSpreadsheet,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import {
  calculateBill,
  PricingCalculationError,
  type BillItemType,
  type BillLineInput,
  type ComputedBill,
} from "@/lib/pricing";
import { exportBillToExcel } from "@/lib/excel";

const DRAFT_STORAGE_KEY = "dwy_board_bill_draft_v1";

interface DraftState {
  customerName: string;
  billDate: string;
  note: string;
  discount: string;
  shipping: string;
  items: BillLineInput[];
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function createEmptyLine(itemType: BillItemType = "board"): BillLineInput {
  return {
    id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    itemType,
    name: "",
    spec: "",
    unit: itemType === "accessory" ? "个" : "张",
    unitPrice: "",
    quantity: "",
    remark: "",
  };
}

function createInitialDraft(): DraftState {
  return {
    customerName: "",
    billDate: getTodayDateString(),
    note: "",
    discount: "",
    shipping: "",
    items: [createEmptyLine()],
  };
}

export function BoardCalculator() {
  const [draft, setDraft] = useState<DraftState>(createInitialDraft);
  const [hydrated, setHydrated] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Restore local draft on mount (never touches database)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DraftState>;
        if (Array.isArray(parsed.items) && parsed.items.length > 0) {
          setDraft({
            customerName: parsed.customerName ?? "",
            billDate: parsed.billDate || getTodayDateString(),
            note: parsed.note ?? "",
            discount: parsed.discount ?? "",
            shipping: parsed.shipping ?? "",
            items: parsed.items.map((item) => ({
              ...item,
              itemType: item.itemType === "accessory" ? "accessory" : "board",
            })),
          });
        }
      }
    } catch {
      // Ignore corrupt local draft
    } finally {
      setHydrated(true);
    }
  }, []);

  // Auto-save draft locally so accidental close never loses work
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore quota issues
    }
  }, [draft, hydrated]);

  // Multi-layer fail-closed calculation
  const calcResult = useMemo<{
    computed: ComputedBill | null;
    error: PricingCalculationError | null;
  }>(() => {
    try {
      const computed = calculateBill({
        items: draft.items,
        discount: draft.discount,
        shipping: draft.shipping,
      });
      return { computed, error: null };
    } catch (err) {
      if (err instanceof PricingCalculationError) {
        return { computed: null, error: err };
      }
      return {
        computed: null,
        error: new PricingCalculationError(
          "CROSS_CHECK_MISMATCH",
          err instanceof Error ? err.message : "发生未知计算异常，已中止汇总"
        ),
      };
    }
  }, [draft.items, draft.discount, draft.shipping]);

  function updateLine(index: number, patch: Partial<BillLineInput>) {
    setExportStatus(null);
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      ),
    }));
  }

  function addLine(itemType: BillItemType = "board") {
    setExportStatus(null);
    setDraft((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyLine(itemType)],
    }));
  }

  function duplicateLine(index: number) {
    setExportStatus(null);
    setDraft((prev) => {
      const source = prev.items[index];
      const copy: BillLineInput = {
        ...source,
        id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      };
      const next = [...prev.items];
      next.splice(index + 1, 0, copy);
      return { ...prev, items: next };
    });
  }

  function removeLine(index: number) {
    setExportStatus(null);
    setDraft((prev) => {
      if (prev.items.length <= 1) {
        return { ...prev, items: [createEmptyLine()] };
      }
      return {
        ...prev,
        items: prev.items.filter((_, i) => i !== index),
      };
    });
  }

  function resetBill() {
    if (!window.confirm("确定清空当前所有计价明细并新建空白账单吗？")) {
      return;
    }
    setExportStatus(null);
    const fresh = createInitialDraft();
    setDraft(fresh);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  async function handleExportExcel() {
    setExportStatus(null);
    if (calcResult.error || !calcResult.computed) {
      setExportStatus({
        type: "error",
        text: `无法导出：${calcResult.error?.message ?? "存在未通过校验的计价项"}`,
      });
      return;
    }

    setExporting(true);
    try {
      const fileName = await exportBillToExcel(
        {
          items: draft.items,
          discount: draft.discount,
          shipping: draft.shipping,
        },
        {
          customerName: draft.customerName,
          billDate: draft.billDate,
          note: draft.note,
        }
      );
      setExportStatus({
        type: "success",
        text: `账单已通过双重复核并导出：${fileName}`,
      });
    } catch (err) {
      setExportStatus({
        type: "error",
        text:
          err instanceof Error
            ? `导出已中止：${err.message}`
            : "导出过程中发生异常，已中止导出",
      });
    } finally {
      setExporting(false);
    }
  }

  const hasError = Boolean(calcResult.error);

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
      {/* Header & actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            板材快捷计价器
          </h1>
          <p className="mt-1 text-xs text-[#78716C]">
            纯本地计算 · 不入库 · BigInt 定点运算 + 独立双重复核，任意异常自动拦截导出。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={resetBill}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D6D3D1] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#57534E] transition-colors hover:bg-[#F5F0EC] hover:text-[#0F172A] sm:text-sm"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>清空新建</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={hasError || exporting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#B45309] disabled:cursor-not-allowed disabled:bg-[#D6D3D1] disabled:text-[#78716C] sm:text-sm"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>{exporting ? "正在生成 Excel..." : "导出 Excel 账单"}</span>
          </button>
        </div>
      </div>

      {/* Bill metadata */}
      <div className="mt-6 grid gap-4 rounded-2xl border border-[#E7E5E4] bg-white p-5 sm:grid-cols-3">
        <div>
          <label
            htmlFor="bill-customer"
            className="block text-xs font-semibold text-[#57534E]"
          >
            客户名称（可选）
          </label>
          <input
            id="bill-customer"
            type="text"
            value={draft.customerName}
            onChange={(e) =>
              setDraft({ ...draft, customerName: e.target.value })
            }
            placeholder="如：张先生 / 某某装饰公司"
            className="mt-1.5 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#78716C] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="bill-date"
            className="block text-xs font-semibold text-[#57534E]"
          >
            开单日期
          </label>
          <input
            id="bill-date"
            type="date"
            value={draft.billDate}
            onChange={(e) => setDraft({ ...draft, billDate: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#78716C] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="bill-note"
            className="block text-xs font-semibold text-[#57534E]"
          >
            整单备注（可选）
          </label>
          <input
            id="bill-note"
            type="text"
            value={draft.note}
            onChange={(e) => setDraft({ ...draft, note: e.target.value })}
            placeholder="如：送货上门、含裁切说明"
            className="mt-1.5 w-full rounded-xl border border-[#D6D3D1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#78716C] focus:outline-none"
          />
        </div>
      </div>

      {/* Verification banner (Fail-Closed error vs Verified badge) */}
      {calcResult.error ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3.5 text-sm text-[#B91C1C]"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <div className="font-bold">
              计算校验未通过（错误码：{calcResult.error.code}）
            </div>
            <p className="mt-0.5 text-xs">{calcResult.error.message}</p>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-xs font-medium text-[#166534]">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            已通过严格输入校验、BigInt 定点运算与独立字符串双重复核，可放心导出 Excel。
          </span>
        </div>
      )}

      {exportStatus ? (
        <div
          role="status"
          className={`mt-3 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            exportStatus.type === "error"
              ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
              : "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]"
          }`}
        >
          {exportStatus.type === "error" ? (
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{exportStatus.text}</span>
        </div>
      ) : null}

      {/* Line items table */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] text-left text-sm">
            <thead className="border-b border-[#E7E5E4] bg-[#FAF5F2] text-xs font-semibold text-[#57534E]">
              <tr>
                <th className="w-10 px-2.5 py-3 text-center">#</th>
                <th className="w-24 px-2.5 py-3">类型</th>
                <th className="px-3 py-3">产品 / 配件名称</th>
                <th className="w-40 px-3 py-3">规格（手填）</th>
                <th className="w-20 px-3 py-3">单位</th>
                <th className="w-32 px-3 py-3 text-right">临时单价 (元) *</th>
                <th className="w-28 px-3 py-3 text-right">数量 *</th>
                <th className="w-32 px-3 py-3 text-right">行小计 (元)</th>
                <th className="w-32 px-3 py-3">备注</th>
                <th className="w-20 px-3 py-3 text-center">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F0EC]">
              {draft.items.map((item, idx) => {
                const isRowError = calcResult.error?.lineIndex === idx;
                const priceErr =
                  isRowError && calcResult.error?.field === "unitPrice";
                const qtyErr =
                  isRowError && calcResult.error?.field === "quantity";
                const computedLine = calcResult.computed?.lines[idx];
                const isAccessory = item.itemType === "accessory";

                return (
                  <tr
                    key={item.id}
                    className={
                      isRowError ? "bg-[#FEF2F2]/70" : "hover:bg-[#FAF5F2]/50"
                    }
                  >
                    <td className="px-2.5 py-2.5 text-center text-xs font-semibold text-[#78716C] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-2.5 py-2.5">
                      <select
                        aria-label={`第 ${idx + 1} 行类型`}
                        value={isAccessory ? "accessory" : "board"}
                        onChange={(e) => {
                          const nextType = e.target.value as BillItemType;
                          updateLine(idx, {
                            itemType: nextType,
                            unit:
                              item.unit === "张" || item.unit === "个"
                                ? nextType === "accessory"
                                  ? "个"
                                  : "张"
                                : item.unit,
                          });
                        }}
                        className={`w-full cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-semibold focus:outline-none ${
                          isAccessory
                            ? "border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]"
                            : "border-[#D6D3D1] bg-[#FAF5F2] text-[#44403C]"
                        }`}
                      >
                        <option value="board">板材</option>
                        <option value="accessory">配件</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          updateLine(idx, { name: e.target.value })
                        }
                        placeholder={
                          isAccessory ? "如：铰链 / 封边条 / 胶水" : "如：ENF生态板 浅胡桃"
                        }
                        className="w-full rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-sm focus:border-[#78716C] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={item.spec ?? ""}
                        onChange={(e) =>
                          updateLine(idx, { spec: e.target.value })
                        }
                        placeholder={
                          isAccessory ? "填写规格/型号" : "如：1220×2440×18mm"
                        }
                        className="w-full rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-[#78716C] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={item.unit ?? (isAccessory ? "个" : "张")}
                        onChange={(e) =>
                          updateLine(idx, { unit: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E7E5E4] bg-white px-2 py-1.5 text-center text-xs focus:border-[#78716C] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={String(item.unitPrice)}
                        onChange={(e) =>
                          updateLine(idx, { unitPrice: e.target.value })
                        }
                        placeholder="0.00"
                        aria-invalid={priceErr}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-right text-sm font-medium tabular-nums focus:outline-none ${
                          priceErr
                            ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]"
                            : "border-[#D6D3D1] bg-white text-[#0F172A] focus:border-[#D97706]"
                        }`}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={String(item.quantity)}
                        onChange={(e) =>
                          updateLine(idx, { quantity: e.target.value })
                        }
                        placeholder="0"
                        aria-invalid={qtyErr}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-right text-sm font-medium tabular-nums focus:outline-none ${
                          qtyErr
                            ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]"
                            : "border-[#D6D3D1] bg-white text-[#0F172A] focus:border-[#D97706]"
                        }`}
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                      {computedLine ? (
                        <span className="text-[#0F172A]">
                          ¥{computedLine.subtotalFormatted}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-[#DC2626]">
                          待校验
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={item.remark ?? ""}
                        onChange={(e) =>
                          updateLine(idx, { remark: e.target.value })
                        }
                        placeholder="可选"
                        className="w-full rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs focus:border-[#78716C] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => duplicateLine(idx)}
                          className="cursor-pointer rounded-md p-1.5 text-[#78716C] transition-colors hover:bg-[#F5F0EC] hover:text-[#0F172A]"
                          title="复制本行"
                          aria-label={`复制第 ${idx + 1} 行`}
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          className="cursor-pointer rounded-md p-1.5 text-[#78716C] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                          title="删除本行"
                          aria-label={`删除第 ${idx + 1} 行`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-[#E7E5E4] bg-[#FAF5F2]/60 px-4 py-3">
          <button
            type="button"
            onClick={() => addLine("board")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-[#A8A29E] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#D97706] hover:text-[#D97706]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>添加板材明细</span>
          </button>
          <button
            type="button"
            onClick={() => addLine("accessory")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-[#D97706]/60 bg-[#FFFBEB] px-3.5 py-2 text-xs font-semibold text-[#92400E] transition-colors hover:border-[#D97706] hover:bg-[#FEF3C7]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>添加配件明细</span>
          </button>
        </div>
      </div>

      {/* Bottom adjustments & verified summary */}
      <div className="mt-6 grid gap-5 lg:grid-cols-12">
        <div className="grid gap-4 rounded-2xl border border-[#E7E5E4] bg-white p-5 sm:grid-cols-2 lg:col-span-6">
          <div>
            <label
              htmlFor="bill-shipping"
              className="block text-xs font-semibold text-[#57534E]"
            >
              运费 / 附加费 (+ 元，可选)
            </label>
            <input
              id="bill-shipping"
              type="text"
              inputMode="decimal"
              value={draft.shipping}
              onChange={(e) => {
                setExportStatus(null);
                setDraft({ ...draft, shipping: e.target.value });
              }}
              placeholder="0.00"
              className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-right text-sm font-medium tabular-nums focus:outline-none ${
                calcResult.error?.field === "shipping"
                  ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]"
                  : "border-[#D6D3D1] focus:border-[#78716C]"
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="bill-discount"
              className="block text-xs font-semibold text-[#57534E]"
            >
              整单优惠 (- 元，可选)
            </label>
            <input
              id="bill-discount"
              type="text"
              inputMode="decimal"
              value={draft.discount}
              onChange={(e) => {
                setExportStatus(null);
                setDraft({ ...draft, discount: e.target.value });
              }}
              placeholder="0.00"
              className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-right text-sm font-medium tabular-nums focus:outline-none ${
                calcResult.error?.field === "discount"
                  ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]"
                  : "border-[#D6D3D1] focus:border-[#78716C]"
              }`}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E7E5E4] bg-white p-5 lg:col-span-6">
          {calcResult.computed ? (
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-[#57534E]">
                <span>合计数量（共 {calcResult.computed.lines.length} 项）</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {calcResult.computed.totalQuantityFormatted}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#57534E]">
                <span>商品小计</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  ¥{calcResult.computed.subtotalFormatted}
                </span>
              </div>
              {calcResult.computed.shippingCents > 0n ? (
                <div className="flex items-center justify-between text-[#57534E]">
                  <span>运费 / 附加费</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    + ¥{calcResult.computed.shippingFormatted}
                  </span>
                </div>
              ) : null}
              {calcResult.computed.discountCents > 0n ? (
                <div className="flex items-center justify-between text-[#57534E]">
                  <span>整单优惠</span>
                  <span className="font-semibold text-[#15803D] tabular-nums">
                    - ¥{calcResult.computed.discountFormatted}
                  </span>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between border-t border-[#E7E5E4] pt-3">
                <span className="text-base font-bold text-[#0F172A]">
                  应收总金额
                </span>
                <span className="text-3xl font-extrabold text-[#D97706] tabular-nums">
                  ¥{calcResult.computed.totalFormatted}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-4 text-center">
              <ShieldAlert className="h-7 w-7 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-[#B91C1C]">
                存在异常输入，已暂停汇总与导出
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                请先修正上方标红项，系统将在双重复核通过后显示准确总金额。
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
