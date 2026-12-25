import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { listCategories, listProducts } from "@/lib/data/catalog";
import { isDatabaseConfigured } from "@/lib/prisma";
import { isBlobStorageConfigured } from "@/lib/storage";
import { AdminNav } from "@/components/admin/AdminNav";
import { ProductManager } from "@/components/admin/ProductManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "产品与图片管理",
};

export default async function AdminProductsPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [categoriesRes, productsRes] = await Promise.all([
    listCategories(),
    listProducts({ includeUnpublished: true }),
  ]);

  return (
    <div className="min-h-screen bg-[#FAF5F2]">
      <AdminNav username={session.username} />
      <ProductManager
        initialCategories={categoriesRes.data}
        initialProducts={productsRes.data}
        dbConfigured={isDatabaseConfigured()}
        blobConfigured={isBlobStorageConfigured()}
      />
    </div>
  );
}
