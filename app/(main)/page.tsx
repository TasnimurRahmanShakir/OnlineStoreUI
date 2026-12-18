import { HeroSection } from "@/components/main/hero-section";
import { ProductShowcaseSection } from "@/components/main/product-showcase-section";
import { TrustStrip } from "@/components/main/trust-strip";
import { CategoryGrid } from "@/components/main/category-grid";
import { PromotionalBanner } from "@/components/main/promotional-banner";
import { SeoFooterText } from "@/components/main/seo-footer-text";
import { getAllCategoriesAction } from "@/app/actions/categories";
import { getNewArrivalsAction } from "@/app/actions/product";

export const revalidate = 60;

export default async function MainPage() {
  const [newArrivals, categories] = await Promise.all([
    getNewArrivalsAction(),
    getAllCategoriesAction(),
  ]);

  return (
    <div className="flex flex-col gap-0 pb-0">
      <HeroSection />
      <TrustStrip />
      <CategoryGrid categories={categories} />
      <ProductShowcaseSection
        title="New Arrivals"
        products={newArrivals}
        viewAllLink="/store?sort=newest"
        className="bg-gray-50/50"
      />
      <PromotionalBanner />
      <SeoFooterText />
    </div>
  );
}
