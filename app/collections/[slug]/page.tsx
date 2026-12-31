import { ProductListing, type Search } from "@/components/ProductListing";

export default async function CollectionPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Search> }) {
  const { slug } = await params;
  return <ProductListing slug={slug} search={await searchParams} />;
}
