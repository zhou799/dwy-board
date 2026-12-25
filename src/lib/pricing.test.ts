import { describe, expect, it } from "vitest";
import {
  calculateBill,
  PricingCalculationError,
  formatCents,
} from "./pricing";

describe("pricing engine (fail-closed + BigInt + cross-check)", () => {
  it("eliminates classic IEEE-754 floating-point traps", () => {
    const result = calculateBill({
      items: [
        { id: "1", name: "生态板", unitPrice: "0.1", quantity: "1" },
        { id: "2", name: "生态板", unitPrice: "0.2", quantity: "1" },
        { id: "3", name: "多层板", unitPrice: "19.99", quantity: "3" },
      ],
    });

    expect(result.lines[0].subtotalFormatted).toBe("0.10");
    expect(result.lines[1].subtotalFormatted).toBe("0.20");
    expect(result.lines[2].subtotalFormatted).toBe("59.97");
    expect(result.subtotalFormatted).toBe("60.27");
    expect(result.totalFormatted).toBe("60.27");
  });

  it("handles fractional quantities and half-up rounding accurately", () => {
    const result = calculateBill({
      items: [
        // 128.55 * 1.5 = 192.825 -> half-up to 192.83
        { id: "1", name: "森芯健康板", unitPrice: "128.55", quantity: "1.5" },
        // 235.00 * 12 = 2820.00
        { id: "2", name: "细木工板", unitPrice: "235", quantity: "12" },
      ],
      discount: "12.83",
      shipping: "50",
    });

    expect(result.lines[0].subtotalFormatted).toBe("192.83");
    expect(result.lines[1].subtotalFormatted).toBe("2820.00");
    expect(result.subtotalFormatted).toBe("3012.83");
    expect(result.totalQuantityFormatted).toBe("13.5");
    expect(result.totalFormatted).toBe("3050.00");
  });

  it("handles large board orders without precision loss", () => {
    const result = calculateBill({
      items: [
        { id: "1", name: "大宗工程板", unitPrice: "9999.99", quantity: "10000" },
      ],
    });
    expect(result.totalFormatted).toBe("99999900.00");
    expect(formatCents(result.totalCents)).toBe("99999900.00");
  });

  it("throws EMPTY_VALUE instead of silently defaulting blank price/qty to 0", () => {
    expect(() =>
      calculateBill({
        items: [{ id: "1", name: "生态板", unitPrice: "", quantity: "10" }],
      })
    ).toThrowError(PricingCalculationError);

    try {
      calculateBill({
        items: [{ id: "1", name: "生态板", unitPrice: "180", quantity: "  " }],
      });
    } catch (err) {
      expect(err).toBeInstanceOf(PricingCalculationError);
      expect((err as PricingCalculationError).code).toBe("EMPTY_VALUE");
      expect((err as PricingCalculationError).lineIndex).toBe(0);
      expect((err as PricingCalculationError).field).toBe("quantity");
    }
  });

  it("rejects NaN, Infinity, malformed strings, negative numbers, and excess decimals", () => {
    const invalidCases = [
      { unitPrice: Number.NaN, quantity: 1, code: "INVALID_NUMBER" },
      { unitPrice: Number.POSITIVE_INFINITY, quantity: 1, code: "INVALID_NUMBER" },
      { unitPrice: "12abc", quantity: "2", code: "INVALID_NUMBER" },
      { unitPrice: "-50", quantity: "2", code: "NEGATIVE_VALUE" },
      { unitPrice: "100", quantity: "-1", code: "NEGATIVE_VALUE" },
      { unitPrice: "100.12345", quantity: "1", code: "TOO_MANY_DECIMALS" },
      { unitPrice: "100", quantity: "1.1234", code: "TOO_MANY_DECIMALS" },
      { unitPrice: "999999999", quantity: "1", code: "VALUE_OUT_OF_RANGE" },
    ] as const;

    for (const c of invalidCases) {
      let caught: unknown;
      try {
        calculateBill({
          items: [
            { id: "1", name: "测试板材", unitPrice: c.unitPrice, quantity: c.quantity },
          ],
        });
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(PricingCalculationError);
      expect((caught as PricingCalculationError).code).toBe(c.code);
    }
  });

  it("throws DISCOUNT_EXCEEDS_TOTAL when discount exceeds subtotal + shipping", () => {
    let caught: unknown;
    try {
      calculateBill({
        items: [{ id: "1", name: "生态板", unitPrice: "100", quantity: "2" }],
        discount: "250",
        shipping: "20",
      });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(PricingCalculationError);
    expect((caught as PricingCalculationError).code).toBe("DISCOUNT_EXCEEDS_TOTAL");
  });

  it("throws EMPTY_BILL when no line items are provided", () => {
    expect(() => calculateBill({ items: [] })).toThrowError(
      PricingCalculationError
    );
  });
});
