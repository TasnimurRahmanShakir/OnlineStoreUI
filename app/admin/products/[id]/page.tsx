import { api } from "@/lib/api-client";
import { getCategoriesForProductAction } from "@/app/actions/categories";
import ProductForm from "../new/_components/product-form";
import { notFound } from "next/navigation";

async function getProduct(id: string) {
  const result = await api.get(`/Product/${id}`, { cache: "no-store" });
  if (result.success && result.data) {
    return result.data;
  }
  return null;
}

export default async function EditProductPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = await props.params;
  const [categories, product] = await Promise.all([
    getCategoriesForProductAction(),
    getProduct(params.id),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Edit Product</h2>
      </div>
      <ProductForm categories={categories.items} initialData={product} />
    </div>
  );
}
