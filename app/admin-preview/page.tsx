import { AdminPortalWorkspace } from "@/components/dashboard/AdminPortalWorkspace";
import type {
  AdminOrderRow,
  AdminVariantRow,
} from "@/components/dashboard/AdminInventoryTable";

const demoOrders: AdminOrderRow[] = [
  {
    id: 101,
    order_number: "WS-DEMO-101",
    customer_name: "Ayaan Demo",
    phone: "0300-0000101",
    city: "Lahore",
    address: "Demo address",
    total_pkr: 12400,
    payment_method: "COD",
    payment_status: "due_on_delivery",
    payment_reference: null,
    payment_account_title_snapshot: null,
    payment_account_identifier_snapshot: null,
    status: "pending",
    created_at: "2026-12-28T10:00:00.000Z",
  },
  {
    id: 102,
    order_number: "WS-DEMO-102",
    customer_name: "Hamza Sample",
    phone: "0300-0000102",
    city: "Karachi",
    address: "Demo address",
    total_pkr: 8900,
    payment_method: "easypaisa",
    payment_status: "awaiting_verification",
    payment_reference: "DEMO-REF-2026",
    payment_account_title_snapshot: "W-Style Demo Store",
    payment_account_identifier_snapshot: "03XX-XXXXXXX",
    status: "pending",
    created_at: "2026-12-27T10:00:00.000Z",
  },
  {
    id: 103,
    order_number: "WS-DEMO-103",
    customer_name: "Bilal Preview",
    phone: "0300-0000103",
    city: "Islamabad",
    address: "Demo address",
    total_pkr: 15600,
    payment_method: "COD",
    payment_status: "due_on_delivery",
    payment_reference: null,
    payment_account_title_snapshot: null,
    payment_account_identifier_snapshot: null,
    status: "delivered",
    created_at: "2026-12-26T10:00:00.000Z",
  },
];

const demoVariants: AdminVariantRow[] = [
  {
    variant_id: 201,
    sku: "DEMO-SHIRT-01-M",
    size: "M",
    color: "Ivory",
    stock_qty: 2,
    product_id: 301,
    slug: "oxford-shirt-demo",
    title: "Oxford Shirt (Demo)",
    price_pkr: 4500,
    is_active: true,
    category_name: "Shirts",
  },
  {
    variant_id: 202,
    sku: "DEMO-TROUSER-01-L",
    size: "L",
    color: "Charcoal",
    stock_qty: 0,
    product_id: 302,
    slug: "everyday-trouser-demo",
    title: "Everyday Trouser (Demo)",
    price_pkr: 5200,
    is_active: true,
    category_name: "Trousers",
  },
  {
    variant_id: 203,
    sku: "DEMO-KURTA-01-M",
    size: "M",
    color: "Sand",
    stock_qty: 12,
    product_id: 303,
    slug: "classic-kurta-demo",
    title: "Classic Kurta (Demo)",
    price_pkr: 6800,
    is_active: true,
    category_name: "Shalwar Kameez",
  },
];

export default function AdminPreviewPage() {
  return (
    <AdminPortalWorkspace
      adminUserId={0}
      adminEmail="Local demo · no account or backend required"
      orders={demoOrders}
      variants={demoVariants}
      demoMode
    />
  );
}
