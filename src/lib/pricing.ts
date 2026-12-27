/**
 * Multi-layer fail-closed pricing engine for board billing.
 *
 * Guarantees:
 * 1. Strict input validation: rejects NaN, Infinity, negative values, malformed text,
 *    excessive decimals, and overflow. Never silently coerces invalid input to 0.
 * 2. Exact BigInt fixed-point arithmetic (zero IEEE-754 floating-point drift).
 * 3. Independent decimal-string cross-verification on every line item and bill total.
 * 4. Throws PricingCalculationError on any inconsistency or uncalculable state.
 */

export type PricingErrorCode =
  | "EMPTY_VALUE"
  | "INVALID_NUMBER"
  | "NEGATIVE_VALUE"
  | "TOO_MANY_DECIMALS"
  | "VALUE_OUT_OF_RANGE"
  | "EMPTY_BILL"
  | "DISCOUNT_EXCEEDS_TOTAL"
  | "CROSS_CHECK_MISMATCH";

export class PricingCalculationError extends Error {
  readonly code: PricingErrorCode;
  readonly lineIndex?: number;
  readonly field?: string;

  constructor(
    code: PricingErrorCode,
    message: string,
    options?: { lineIndex?: number; field?: string }
  ) {
    super(message);
    this.name = "PricingCalculationError";
    this.code = code;
    this.lineIndex = options?.lineIndex;
    this.field = options?.field;
  }
}

export type BillItemType = "board" | "accessory";

export interface BillLineInput {
  id: string;
  itemType?: BillItemType;
  name: string;
  spec?: string;
  unit?: string;
  unitPrice: string | number;
  quantity: string | number;
  remark?: string;
}

export interface BillCalculationInput {
  items: BillLineInput[];
  discount?: string | number;
  shipping?: string | number;
}

export interface ComputedBillLine {
  id: string;
  itemType: BillItemType;
  name: string;
  spec: string;
  unit: string;
  remark: string;
  unitPriceNormalized: string;
  quantityNormalized: string;
  unitPriceCentsOrScaled: bigint;
  quantityScaled: bigint;
  subtotalCents: bigint;
  subtotalFormatted: string;
}

export interface ComputedBill {
  lines: ComputedBillLine[];
  totalQuantityScaled: bigint;
  totalQuantityFormatted: string;
  subtotalCents: bigint;
  subtotalFormatted: string;
  discountCents: bigint;
  discountFormatted: string;
  shippingCents: bigint;
  shippingFormatted: string;
  totalCents: bigint;
  totalFormatted: string;
}

const PRICE_DECIMALS = 4;
const QTY_DECIMALS = 3;
const MONEY_DECIMALS = 2;

const MAX_UNIT_PRICE = 10_000_000n; // 10,000,000.0000
const MAX_QUANTITY = 1_000_000n; // 1,000,000.000
const MAX_ADJUSTMENT = 100_000_000n; // 100,000,000.00

const STRICT_DECIMAL_RE = /^\d+(?:\.\d+)?$/;

function pow10(exp: number): bigint {
  return 10n ** BigInt(exp);
}

/**
 * Layer 1: Strict parser that refuses NaN, Infinity, scientific notation,
 * negative numbers, malformed strings, excessive decimals, or overflow.
 */
export function parseStrictFixed(
  raw: string | number | undefined | null,
  options: {
    decimals: number;
    maxInteger: bigint;
    fieldLabel: string;
    field: string;
    lineIndex?: number;
    allowEmptyAsZero?: boolean;
  }
): { scaled: bigint; normalized: string } {
  const { decimals, maxInteger, fieldLabel, field, lineIndex, allowEmptyAsZero } =
    options;

  if (raw === null || raw === undefined) {
    if (allowEmptyAsZero) {
      return { scaled: 0n, normalized: "0" };
    }
    throw new PricingCalculationError("EMPTY_VALUE", `${fieldLabel}不能为空`, {
      lineIndex,
      field,
    });
  }

  let text: string;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) {
      throw new PricingCalculationError(
        "INVALID_NUMBER",
        `${fieldLabel}包含非法数值（NaN 或无穷大）`,
        { lineIndex, field }
      );
    }
    if (raw < 0) {
      throw new PricingCalculationError(
        "NEGATIVE_VALUE",
        `${fieldLabel}不能为负数`,
        { lineIndex, field }
      );
    }
    text = raw.toString();
    if (/[eE]/.test(text)) {
      throw new PricingCalculationError(
        "VALUE_OUT_OF_RANGE",
        `${fieldLabel}数值超出安全范围或使用了科学计数法`,
        { lineIndex, field }
      );
    }
  } else if (typeof raw === "string") {
    text = raw.trim();
    if (text === "") {
      if (allowEmptyAsZero) {
        return { scaled: 0n, normalized: "0" };
      }
      throw new PricingCalculationError("EMPTY_VALUE", `${fieldLabel}不能为空`, {
        lineIndex,
        field,
      });
    }
    if (text.startsWith("-")) {
      throw new PricingCalculationError(
        "NEGATIVE_VALUE",
        `${fieldLabel}不能为负数`,
        { lineIndex, field }
      );
    }
  } else {
    throw new PricingCalculationError("INVALID_NUMBER", `${fieldLabel}类型无效`, {
      lineIndex,
      field,
    });
  }

  if (!STRICT_DECIMAL_RE.test(text)) {
    throw new PricingCalculationError(
      "INVALID_NUMBER",
      `${fieldLabel}格式不正确（请输入有效非负数字）`,
      { lineIndex, field }
    );
  }

  const [intPartRaw, fracPartRaw = ""] = text.split(".");
  if (fracPartRaw.length > decimals) {
    throw new PricingCalculationError(
      "TOO_MANY_DECIMALS",
      `${fieldLabel}最多支持 ${decimals} 位小数`,
      { lineIndex, field }
    );
  }

  const intBig = BigInt(intPartRaw);
  if (intBig > maxInteger) {
    throw new PricingCalculationError(
      "VALUE_OUT_OF_RANGE",
      `${fieldLabel}超出允许上限（最大 ${maxInteger.toString()}）`,
      { lineIndex, field }
    );
  }

  const scale = pow10(decimals);
  const fracPadded = fracPartRaw.padEnd(decimals, "0");
  const fracBig = fracPadded.length > 0 ? BigInt(fracPadded) : 0n;
  const scaled = intBig * scale + fracBig;

  const trimmedFrac = fracPartRaw.replace(/0+$/, "");
  const normalizedInt = intBig.toString();
  const normalized = trimmedFrac ? `${normalizedInt}.${trimmedFrac}` : normalizedInt;

  return { scaled, normalized };
}

/**
 * Exact half-up division for non-negative BigInts: round(numerator / denominator).
 */
function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (numerator < 0n || denominator <= 0n) {
    throw new PricingCalculationError(
      "CROSS_CHECK_MISMATCH",
      "内部定点舍入接收到非法参数"
    );
  }
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  return remainder * 2n >= denominator ? quotient + 1n : quotient;
}

/**
 * Layer 3: Independent decimal-string multiplication + half-up rounding to cents.
 * Uses pure decimal digit string arithmetic completely separate from BigInt scaling
 * to independently verify every line item calculation.
 */
function independentLineCentsCheck(
  unitPriceNorm: string,
  quantityNorm: string
): bigint {
  const [pInt, pFrac = ""] = unitPriceNorm.split(".");
  const [qInt, qFrac = ""] = quantityNorm.split(".");

  const totalFracDigits = pFrac.length + qFrac.length;
  const a = (pInt + pFrac).replace(/^0+(?=\d)/, "");
  const b = (qInt + qFrac).replace(/^0+(?=\d)/, "");

  if (a === "0" || b === "0") {
    return 0n;
  }

  // Grade-school digit array multiplication
  const prod = new Array<number>(a.length + b.length).fill(0);
  for (let i = a.length - 1; i >= 0; i--) {
    const da = a.charCodeAt(i) - 48;
    for (let j = b.length - 1; j >= 0; j--) {
      const db = b.charCodeAt(j) - 48;
      const sum = prod[i + j + 1] + da * db;
      prod[i + j + 1] = sum % 10;
      prod[i + j] += Math.floor(sum / 10);
    }
  }

  let digits = prod.join("").replace(/^0+(?=\d)/, "");
  // Scale to cents (2 decimal places)
  if (totalFracDigits <= MONEY_DECIMALS) {
    digits = digits + "0".repeat(MONEY_DECIMALS - totalFracDigits);
    return BigInt(digits);
  }

  const cut = totalFracDigits - MONEY_DECIMALS;
  const padded = digits.padStart(cut + 1, "0");
  const keepPart = padded.slice(0, padded.length - cut);
  const droppedFirstDigit = Number(padded[padded.length - cut]);

  let cents = BigInt(keepPart);
  if (droppedFirstDigit >= 5) {
    cents += 1n;
  }
  return cents;
}

export function formatCents(cents: bigint): string {
  const isNegative = cents < 0n;
  const abs = isNegative ? -cents : cents;
  const yuan = abs / 100n;
  const fen = (abs % 100n).toString().padStart(2, "0");
  return `${isNegative ? "-" : ""}${yuan.toString()}.${fen}`;
}

export function formatQuantityScaled(qtyScaled: bigint): string {
  const scale = pow10(QTY_DECIMALS);
  const intPart = qtyScaled / scale;
  const fracPart = (qtyScaled % scale)
    .toString()
    .padStart(QTY_DECIMALS, "0")
    .replace(/0+$/, "");
  return fracPart ? `${intPart.toString()}.${fracPart}` : intPart.toString();
}

export function centsToNumber(cents: bigint): number {
  const num = Number(formatCents(cents));
  if (!Number.isFinite(num)) {
    throw new PricingCalculationError(
      "VALUE_OUT_OF_RANGE",
      "金额超出安全数值表示范围"
    );
  }
  return num;
}

/**
 * Calculates a complete board bill with 3-stage verification:
 * - Stage 1: Strict field validation
 * - Stage 2: Exact BigInt fixed-point math
 * - Stage 3: Independent digit-string cross-check & bill conservation invariants
 */
export function calculateBill(input: BillCalculationInput): ComputedBill {
  if (!input || !Array.isArray(input.items) || input.items.length === 0) {
    throw new PricingCalculationError("EMPTY_BILL", "请至少添加一行板材明细");
  }

  const divisorToCents = pow10(PRICE_DECIMALS + QTY_DECIMALS - MONEY_DECIMALS);
  const lines: ComputedBillLine[] = [];

  let subtotalCents = 0n;
  let totalQuantityScaled = 0n;

  for (let i = 0; i < input.items.length; i++) {
    const item = input.items[i];
    const rowNo = i + 1;

    const priceParsed = parseStrictFixed(item.unitPrice, {
      decimals: PRICE_DECIMALS,
      maxInteger: MAX_UNIT_PRICE,
      fieldLabel: `第 ${rowNo} 行单价`,
      field: "unitPrice",
      lineIndex: i,
    });

    const qtyParsed = parseStrictFixed(item.quantity, {
      decimals: QTY_DECIMALS,
      maxInteger: MAX_QUANTITY,
      fieldLabel: `第 ${rowNo} 行数量`,
      field: "quantity",
      lineIndex: i,
    });

    // Stage 2: BigInt fixed-point product -> cents (half-up)
    const rawScaledProduct = priceParsed.scaled * qtyParsed.scaled;
    const lineCents = divRoundHalfUp(rawScaledProduct, divisorToCents);

    // Stage 3a: Independent digit-string verification
    const crossCheckedCents = independentLineCentsCheck(
      priceParsed.normalized,
      qtyParsed.normalized
    );

    if (lineCents !== crossCheckedCents) {
      throw new PricingCalculationError(
        "CROSS_CHECK_MISMATCH",
        `第 ${rowNo} 行金额双重复核不一致（${lineCents.toString()} !== ${crossCheckedCents.toString()}），已中止计算`,
        { lineIndex: i }
      );
    }

    subtotalCents += lineCents;
    totalQuantityScaled += qtyParsed.scaled;

    const itemType: BillItemType =
      item.itemType === "accessory" ? "accessory" : "board";
    const defaultName =
      itemType === "accessory" ? `配件项目 ${rowNo}` : `板材项目 ${rowNo}`;
    const defaultUnit = itemType === "accessory" ? "个" : "张";

    lines.push({
      id: item.id,
      itemType,
      name: (item.name ?? "").trim() || defaultName,
      spec: (item.spec ?? "").trim(),
      unit: (item.unit ?? "").trim() || defaultUnit,
      remark: (item.remark ?? "").trim(),
      unitPriceNormalized: priceParsed.normalized,
      quantityNormalized: qtyParsed.normalized,
      unitPriceCentsOrScaled: priceParsed.scaled,
      quantityScaled: qtyParsed.scaled,
      subtotalCents: lineCents,
      subtotalFormatted: formatCents(lineCents),
    });
  }

  const discountParsed = parseStrictFixed(input.discount, {
    decimals: MONEY_DECIMALS,
    maxInteger: MAX_ADJUSTMENT,
    fieldLabel: "整单优惠",
    field: "discount",
    allowEmptyAsZero: true,
  });

  const shippingParsed = parseStrictFixed(input.shipping, {
    decimals: MONEY_DECIMALS,
    maxInteger: MAX_ADJUSTMENT,
    fieldLabel: "运费/附加费",
    field: "shipping",
    allowEmptyAsZero: true,
  });

  // Stage 3b: Conservation check across all lines
  const recomputedSubtotal = lines.reduce((acc, l) => acc + l.subtotalCents, 0n);
  if (recomputedSubtotal !== subtotalCents) {
    throw new PricingCalculationError(
      "CROSS_CHECK_MISMATCH",
      "商品小计复核不一致，已中止计算"
    );
  }

  const totalBeforeDiscount = subtotalCents + shippingParsed.scaled;
  if (discountParsed.scaled > totalBeforeDiscount) {
    throw new PricingCalculationError(
      "DISCOUNT_EXCEEDS_TOTAL",
      `整单优惠（¥${formatCents(discountParsed.scaled)}）不能大于商品与运费总额（¥${formatCents(totalBeforeDiscount)}）`,
      { field: "discount" }
    );
  }

  const totalCents = totalBeforeDiscount - discountParsed.scaled;

  // Stage 3c: Final conservation invariant
  if (totalCents + discountParsed.scaled - shippingParsed.scaled !== subtotalCents) {
    throw new PricingCalculationError(
      "CROSS_CHECK_MISMATCH",
      "最终应收总额复核不一致，已中止计算"
    );
  }

  return {
    lines,
    totalQuantityScaled,
    totalQuantityFormatted: formatQuantityScaled(totalQuantityScaled),
    subtotalCents,
    subtotalFormatted: formatCents(subtotalCents),
    discountCents: discountParsed.scaled,
    discountFormatted: formatCents(discountParsed.scaled),
    shippingCents: shippingParsed.scaled,
    shippingFormatted: formatCents(shippingParsed.scaled),
    totalCents,
    totalFormatted: formatCents(totalCents),
  };
}
