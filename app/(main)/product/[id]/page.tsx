import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetails } from "@/components/product/product-details";
import {
  getProductByIdAction,
  getNewArrivalsAction,
} from "@/app/actions/product";
import { getSession } from "@/lib/session";
import { constructImageUrl } from "@/lib/utils";
import { extractTiptapPlainText } from "@/components/ui/rich-text-viewer";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const res = await getProductByIdAction(id);
  if (!res.success || !res.data) {
    return { title: "Product Not Found" };
  }
  const p = res.data;
  const ogImage = p.images?.[0] ? constructImageUrl(p.images[0]) : undefined;
  return {
    title: `${p.name} | KimZone`,
    description: extractTiptapPlainText(p.description).slice(0, 160) || p.name,
    openGraph: ogImage ? { images: [{ url: ogImage }] } : undefined,
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params;

  const [productResult, similarProducts, session] = await Promise.all([
    getProductByIdAction(id),
    getNewArrivalsAction(),
    getSession(),
  ]);

  if (!productResult.success || !productResult.data) {
    notFound();
  }

  return (
    <div className="bg-white min-h-screen pb-20">
      <ProductDetails
        product={productResult.data}
        similarProducts={similarProducts}
        userId={session?.id}
      />
    </div>
  );
}
