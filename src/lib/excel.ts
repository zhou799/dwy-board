import ExcelJS from "exceljs";
import {
  calculateBill,
  centsToNumber,
  type BillCalculationInput,
} from "./pricing";

export interface ExcelExportMeta {
  customerName?: string;
  billDate: string;
  note?: string;
}

/**
 * Generates and downloads a formatted .xlsx board bill purely in the browser.
 * Fail-closed: always runs full multi-layer calculateBill() first; any calculation
 * error throws immediately and aborts export.
 */
export async function exportBillToExcel(
  billInput: BillCalculationInput,
  meta: ExcelExportMeta
): Promise<string> {
  // Mandatory fail-closed verification before creating any file
  const computed = calculateBill(billInput);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "大王椰板材计价系统";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("板材账单", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  sheet.columns = [
    { key: "index", width: 8 },
    { key: "itemType", width: 10 },
    { key: "name", width: 26 },
    { key: "spec", width: 22 },
    { key: "unit", width: 9 },
    { key: "unitPrice", width: 14 },
    { key: "quantity", width: 12 },
    { key: "subtotal", width: 16 },
    { key: "remark", width: 24 },
  ];

  // Row 1: Title
  sheet.mergeCells("A1:I1");
  const titleCell = sheet.getCell("A1");
  titleCell.value = "大王椰板材 · 销售计价账单";
  titleCell.font = { name: "Microsoft YaHei", size: 16, bold: true, color: { argb: "FF0F172A" } };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  sheet.getRow(1).height = 32;

  // Row 2: Metadata
  const customerText = (meta.customerName ?? "").trim() || "散客/未填写";
  sheet.mergeCells("A2:E2");
  sheet.getCell("A2").value = `客户名称：${customerText}`;
  sheet.getCell("A2").font = { name: "Microsoft YaHei", size: 10, color: { argb: "FF57534E" } };

  sheet.mergeCells("F2:I2");
  sheet.getCell("F2").value = `开单日期：${meta.billDate}`;
  sheet.getCell("F2").font = { name: "Microsoft YaHei", size: 10, color: { argb: "FF57534E" } };
  sheet.getCell("F2").alignment = { horizontal: "right", vertical: "middle" };
  sheet.getRow(2).height = 22;

  // Row 3: Bill Note (optional)
  sheet.mergeCells("A3:I3");
  sheet.getCell("A3").value = (meta.note ?? "").trim()
    ? `整单备注：${meta.note?.trim()}`
    : "整单备注：无";
  sheet.getCell("A3").font = { name: "Microsoft YaHei", size: 10, color: { argb: "FF57534E" } };
  sheet.getRow(3).height = 20;

  // Row 4: Table header
  const headerValues = [
    "序号",
    "类型",
    "产品名称",
    "规格",
    "单位",
    "单价 (元)",
    "数量",
    "金额 (元)",
    "备注",
  ];
  const headerRow = sheet.getRow(4);
  headerRow.values = headerValues;
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Microsoft YaHei", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF78716C" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = {
      top: { style: "thin", color: { argb: "FFD6D3D1" } },
      left: { style: "thin", color: { argb: "FFD6D3D1" } },
      bottom: { style: "thin", color: { argb: "FFD6D3D1" } },
      right: { style: "thin", color: { argb: "FFD6D3D1" } },
    };
  });

  // Data rows start at row 5
  const startRow = 5;
  computed.lines.forEach((line, idx) => {
    const rowNum = startRow + idx;
    const row = sheet.getRow(rowNum);
    row.height = 22;

    row.getCell(1).value = idx + 1;
    row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

    row.getCell(2).value = line.itemType === "accessory" ? "配件" : "板材";
    row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };

    row.getCell(3).value = line.name;
    row.getCell(4).value = line.spec;
    row.getCell(5).value = line.unit;
    row.getCell(5).alignment = { horizontal: "center", vertical: "middle" };

    row.getCell(6).value = Number(line.unitPriceNormalized);
    row.getCell(6).numFmt = "#,##0.00##";
    row.getCell(6).alignment = { horizontal: "right", vertical: "middle" };

    row.getCell(7).value = Number(line.quantityNormalized);
    row.getCell(7).numFmt = "#,##0.###";
    row.getCell(7).alignment = { horizontal: "right", vertical: "middle" };

    // Excel formula + pre-verified result from BigInt engine
    row.getCell(8).value = {
      formula: `ROUND(F${rowNum}*G${rowNum},2)`,
      result: centsToNumber(line.subtotalCents),
    };
    row.getCell(8).numFmt = "¥#,##0.00";
    row.getCell(8).alignment = { horizontal: "right", vertical: "middle" };

    row.getCell(9).value = line.remark;

    row.eachCell((cell) => {
      cell.font = { name: "Microsoft YaHei", size: 10, color: { argb: "FF0F172A" } };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE7E5E4" } },
        left: { style: "thin", color: { argb: "FFE7E5E4" } },
        bottom: { style: "thin", color: { argb: "FFE7E5E4" } },
        right: { style: "thin", color: { argb: "FFE7E5E4" } },
      };
    });
  });

  const lastDataRow = startRow + computed.lines.length - 1;
  let currentRow = lastDataRow + 1;

  // Subtotal row
  const subtotalRowNum = currentRow;
  const subtotalRow = sheet.getRow(subtotalRowNum);
  subtotalRow.height = 24;
  sheet.mergeCells(`A${subtotalRowNum}:F${subtotalRowNum}`);
  subtotalRow.getCell(1).value = "商品小计";
  subtotalRow.getCell(1).alignment = { horizontal: "right", vertical: "middle" };
  subtotalRow.getCell(1).font = { name: "Microsoft YaHei", size: 10, bold: true };

  subtotalRow.getCell(7).value = {
    formula: `SUM(G${startRow}:G${lastDataRow})`,
    result: Number(computed.totalQuantityFormatted),
  };
  subtotalRow.getCell(7).numFmt = "#,##0.###";
  subtotalRow.getCell(7).alignment = { horizontal: "right", vertical: "middle" };
  subtotalRow.getCell(7).font = { name: "Microsoft YaHei", size: 10, bold: true };

  subtotalRow.getCell(8).value = {
    formula: `SUM(H${startRow}:H${lastDataRow})`,
    result: centsToNumber(computed.subtotalCents),
  };
  subtotalRow.getCell(8).numFmt = "¥#,##0.00";
  subtotalRow.getCell(8).alignment = { horizontal: "right", vertical: "middle" };
  subtotalRow.getCell(8).font = { name: "Microsoft YaHei", size: 10, bold: true };
  currentRow++;

  // Optional shipping row
  let shippingRowNum: number | null = null;
  if (computed.shippingCents > 0n) {
    shippingRowNum = currentRow;
    const row = sheet.getRow(shippingRowNum);
    row.height = 22;
    sheet.mergeCells(`A${shippingRowNum}:G${shippingRowNum}`);
    row.getCell(1).value = "运费 / 附加费 (+)";
    row.getCell(1).alignment = { horizontal: "right", vertical: "middle" };
    row.getCell(8).value = centsToNumber(computed.shippingCents);
    row.getCell(8).numFmt = "¥#,##0.00";
    row.getCell(8).alignment = { horizontal: "right", vertical: "middle" };
    currentRow++;
  }

  // Optional discount row
  let discountRowNum: number | null = null;
  if (computed.discountCents > 0n) {
    discountRowNum = currentRow;
    const row = sheet.getRow(discountRowNum);
    row.height = 22;
    sheet.mergeCells(`A${discountRowNum}:G${discountRowNum}`);
    row.getCell(1).value = "整单优惠 (-)";
    row.getCell(1).alignment = { horizontal: "right", vertical: "middle" };
    row.getCell(8).value = centsToNumber(computed.discountCents);
    row.getCell(8).numFmt = "¥#,##0.00";
    row.getCell(8).alignment = { horizontal: "right", vertical: "middle" };
    currentRow++;
  }

  // Final total row
  const totalRowNum = currentRow;
  const totalRow = sheet.getRow(totalRowNum);
  totalRow.height = 28;
  sheet.mergeCells(`A${totalRowNum}:G${totalRowNum}`);
  totalRow.getCell(1).value = "应收总金额";
  totalRow.getCell(1).alignment = { horizontal: "right", vertical: "middle" };
  totalRow.getCell(1).font = {
    name: "Microsoft YaHei",
    size: 12,
    bold: true,
    color: { argb: "FF0F172A" },
  };

  let totalFormula = `H${subtotalRowNum}`;
  if (shippingRowNum) totalFormula += `+H${shippingRowNum}`;
  if (discountRowNum) totalFormula += `-H${discountRowNum}`;

  totalRow.getCell(8).value = {
    formula: totalFormula,
    result: centsToNumber(computed.totalCents),
  };
  totalRow.getCell(8).numFmt = "¥#,##0.00";
  totalRow.getCell(8).alignment = { horizontal: "right", vertical: "middle" };
  totalRow.getCell(8).font = {
    name: "Microsoft YaHei",
    size: 12,
    bold: true,
    color: { argb: "FFD97706" },
  };

  totalRow.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFAF5F2" },
    };
    cell.border = {
      top: { style: "medium", color: { argb: "FF78716C" } },
      bottom: { style: "medium", color: { argb: "FF78716C" } },
    };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const safeCustomer = (meta.customerName ?? "")
    .trim()
    .replace(/[\\/:*?"<>|]/g, "")
    .slice(0, 20);
  const fileName = safeCustomer
    ? `大王椰板材账单_${meta.billDate}_${safeCustomer}.xlsx`
    : `大王椰板材账单_${meta.billDate}.xlsx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return fileName;
}
