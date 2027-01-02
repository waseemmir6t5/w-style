
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { AdminPortalWorkspace } from "@/components/dashboard/AdminPortalWorkspace";
import type {
  AdminOrderRow,
  AdminVariantRow,
} from "@/components/dashboard/AdminInventoryTable";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/dashboard");

  const [ordersRes, variantsRes] = await Promise.all([
    pool.query<AdminOrderRow>(
      `
      SELECT id, order_number, customer_name, phone, city, address, total_pkr,
             payment_method, payment_status, payment_reference,
             payment_account_title_snapshot, payment_account_identifier_snapshot,
             status, created_at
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
    <AdminPortalWorkspace
      adminUserId={user.id}
      adminEmail={user.email}
      orders={ordersRes.rows}
      variants={variantsRes.rows}
    />
  );
}


