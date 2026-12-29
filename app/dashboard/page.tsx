import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { CustomerOrdersTable } from "@/components/dashboard/CustomerOrdersTable";
import type { OrderSummary } from "@/types/store";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const ordersRes = await pool.query<OrderSummary>(
    `
    SELECT id, order_number, customer_name, phone, email, city, address,
           subtotal_pkr, shipping_pkr, total_pkr, payment_method, status, created_at
    FROM orders
    WHERE user_id = $1
    ORDER BY created_at DESC
    `,
    [user.id]
  );

  return (
    <div className="container-store py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e5e5e0] pb-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#5b6168]">Customer Dashboard</p>
          <h1 className="text-3xl font-bold tracking-tight mt-1">{user.name}</h1>
          <p className="text-xs text-[#5b6168] mt-0.5">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {user.role === "admin" && (
            <Link href="/admin" className="btn-secondary">
              Admin Console
            </Link>
          )}
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="btn-primary">
              Sign Out
            </button>
          </form>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Your Orders ({ordersRes.rows.length})</h2>
        <CustomerOrdersTable orders={ordersRes.rows} />
      </section>
    </div>
  );
}