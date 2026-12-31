
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import {
  AdminInventoryTable,
  type AdminOrderRow,
  type AdminVariantRow,
} from "@/components/dashboard/AdminInventoryTable";
import { PromotionShippingManager } from "@/components/dashboard/PromotionShippingManager";
import { AdminProductManager } from "@/components/dashboard/AdminProductManager";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/dashboard");

  const [ordersRes, variantsRes] = await Promise.all([
    pool.query<AdminOrderRow>(
      `
      SELECT id, order_number, customer_name, phone, city, address, total_pkr, status, created_at
      FROM orders
      ORDER BY created_at DESC
      LIMIT 200
      `
    ),
    pool.query<AdminVariantRow>(
      `
      SELECT pv.id AS variant_id, pv.sku, pv.size, pv.color, pv.stock_qty,
             p.id AS product_id, p.slug, p.title, p.price_pkr, p.is_active,
             c.name AS category_name
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      LEFT JOIN categories c ON c.id = p.category_id
      ORDER BY p.title ASC, pv.sku ASC
      `
    ),
  ]);

  return (
    <div className="container-store py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e5e5e0] pb-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#5b6168]">
            Operations
          </p>
          <h1 className="text-3xl font-bold tracking-tight mt-1">
            Admin Control Panel
          </h1>
          <p className="text-xs text-[#5b6168] mt-0.5">
            Signed in as {user.email}
          </p>
        </div>

        <Link href="/dashboard" className="btn-secondary">
          Customer View
        </Link>
      </div>

      <PromotionShippingManager />

      <AdminProductManager />

      <AdminInventoryTable
        initialOrders={ordersRes.rows}
        initialVariants={variantsRes.rows}
      />
    </div>
  );
}


