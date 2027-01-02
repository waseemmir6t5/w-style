import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { CustomerPortalWorkspace } from "@/components/dashboard/CustomerPortalWorkspace";
import type { OrderSummary } from "@/types/store";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const ordersRes = await pool.query<OrderSummary>(
    `
    SELECT id, order_number, customer_name, phone, email, city, address,
           subtotal_pkr, shipping_pkr, total_pkr, payment_method, payment_status,
           payment_reference, payment_account_title_snapshot,
           payment_account_identifier_snapshot, payment_instructions_snapshot,
           status, created_at
    FROM orders
    WHERE user_id = $1
    ORDER BY created_at DESC
    `,
    [user.id]
  );

  return <CustomerPortalWorkspace user={user} orders={ordersRes.rows} />;
}