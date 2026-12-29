import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-store py-24 text-center space-y-4">
      <p className="text-xs uppercase tracking-widest text-[#5b6168]">404</p>
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="text-sm text-[#5b6168]">The collection, product, or order route could not be located.</p>
      <Link href="/" className="btn-primary">
        Return to Storefront
      </Link>
    </div>
  );
}