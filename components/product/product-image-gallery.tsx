"use client";

import * as React from "react";
import Image from "next/image";
import Autoplay from "embla-carousel-autoplay";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { cn, constructImageUrl } from "@/lib/utils";
import { Product, Variant } from "@/lib/types";

interface ProductImageGalleryProps {
  product: Product;
  selectedVariant: Variant | null;
}

export function ProductImageGallery({
  product,
  selectedVariant,
}: ProductImageGalleryProps) {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const plugin = React.useRef(
    Autoplay({ delay: 5000, stopOnInteraction: true, stopOnMouseEnter: true }),
  );

  // 3-Tier Resolved Gallery: prioritize selected variant's resolved images, followed by remaining product images
  const images = React.useMemo(() => {
    const baseList =
      product.images && product.images.length > 0
        ? product.images
        : product.baseImage
          ? [product.baseImage]
          : [];

    const variantImgs = selectedVariant?.images || [];
    const ordered =
      variantImgs.length > 0
        ? [...variantImgs, ...baseList.filter((u) => !variantImgs.includes(u))]
        : baseList;

    return ordered.map((src, index) => ({
      id: `${index}-${src}`,
      src,
      alt: `${product.name} - View ${index + 1}`,
    }));
  }, [product.images, product.baseImage, product.name, selectedVariant?.images]);

  React.useEffect(() => {
    if (api && selectedVariant?.images?.length) {
      api.scrollTo(0);
    }
  }, [selectedVariant?.id, selectedVariant?.images?.length, api]);

  React.useEffect(() => {
    if (!api) return;
    const onSelect = () => setCurrent(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  return (
    <div className="flex flex-col gap-4 w-full">
      <Carousel
        setApi={setApi}
        plugins={[plugin.current]}
        className="w-full bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100"
        opts={{ loop: images.length > 1 }}
        onMouseEnter={plugin.current.stop}
        onMouseLeave={plugin.current.reset}
      >
        <CarouselContent className="-ml-0">
          {images.map((image, index) => (
            <CarouselItem key={image.id} className="pl-0">
              <div className="relative aspect-square w-full overflow-hidden flex items-center justify-center bg-white">
                <Image
                  src={constructImageUrl(image.src)}
                  alt={image.alt}
                  fill
                  className="object-contain p-2"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority={index === 0}
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        {images.length > 1 && (
          <>
            <CarouselPrevious className="left-2 bg-white/80 hover:bg-white border-gray-200 h-8 w-8 sm:h-10 sm:w-10" />
            <CarouselNext className="right-2 bg-white/80 hover:bg-white border-gray-200 h-8 w-8 sm:h-10 sm:w-10" />
          </>
        )}
      </Carousel>

      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2 px-1 scrollbar-hide w-full justify-start md:justify-center">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => api?.scrollTo(index)}
              className={cn(
                "relative shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-md overflow-hidden border-2 transition-all",
                current === index
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image
                src={constructImageUrl(image.src)}
                alt={`Thumbnail ${index + 1}`}
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
