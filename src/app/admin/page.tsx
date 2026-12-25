import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { BoardCalculator } from "@/components/admin/BoardCalculator";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "板材计价器",
};

export default async function AdminCalculatorPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-[#FAF5F2]">
      <AdminNav username={session.username} />
      <BoardCalculator />
    </div>
  );
}
