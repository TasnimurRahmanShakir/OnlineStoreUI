import { Suspense } from "react";
import { Header } from "@/components/main/layout/header";
import { BottomNav } from "@/components/main/layout/bottom-nav";
import { getAllCategoriesAction } from "@/app/actions/categories";
import { getAllBrandsAction } from "@/app/actions/brands";
import { buildCategoryTree } from "@/lib/utils";
import { Footer } from "@/components/main/layout/footer";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categoriesData, brandsData] = await Promise.all([
    getAllCategoriesAction(),
    getAllBrandsAction(),
  ]);

  const categoryTree = buildCategoryTree(categoriesData);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <Suspense fallback={<div className="h-16 md:h-20 border-b bg-background/95" />}>
        <Header categories={categoryTree} brands={brandsData} />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
      <BottomNav />
    </div>
  );
}
