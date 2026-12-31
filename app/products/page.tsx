import { ProductListing, type Search } from "@/components/ProductListing";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return <ProductListing search={await searchParams} />;
}
