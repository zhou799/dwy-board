import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "大王椰板材 · 环保家居建材展厅",
    template: "%s | 大王椰板材",
  },
  description:
    "大王椰环保板材产品展示中心，涵盖生态板、多层板、细木工板、森芯健康板、饰面板及石膏板辅材，并提供管理员快捷计价与账单导出工具。",
};

export const viewport: Viewport = {
  themeColor: "#78716C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
