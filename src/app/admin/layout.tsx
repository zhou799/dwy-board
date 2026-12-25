import type { Metadata } from "next";
import { PwaRegistrar } from "@/components/admin/PwaRegistrar";

export const metadata: Metadata = {
  title: {
    default: "板材计价器 · 管理端",
    template: "%s | 大王椰管理端",
  },
  manifest: "/admin-manifest.webmanifest",
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <PwaRegistrar />
      {children}
    </>
  );
}
