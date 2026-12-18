"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { ShoppingCart, Minus, Plus, Ruler } from "lucide-react";
import { useCartStore } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Product, ProductOption, ProductOptionValue, Variant } from "@/lib/types";
import { OptionValueState } from "@/hooks/use-variant-selector";
import { cn, constructImageUrl } from "@/lib/utils";
import { resolveColorHex, isLightColor } from "@/lib/color-utils";
import { trackAddToCart } from "@/lib/pixel";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface ProductInfoProps {
  product: Product;
  options: ProductOption[];
  selectedOptions: Record<string, string>;
  selectOption: (optionName: string, value: string) => void;
  getOptionValueState: (
    option: ProductOption,
    val: ProductOptionValue,
  ) => OptionValueState;
  currentVariant: Variant | null;
  currentPrice: number;
  availableQuantity: number;
  isOutOfStock: boolean;
  discountPercentage: number;
  userId?: string;
}

export function ProductInfo({
  product,
  options,
  selectedOptions,
  selectOption,
  getOptionValueState,
  currentVariant,
  currentPrice,
  availableQuantity,
  isOutOfStock,
  discountPercentage,
  userId,
}: ProductInfoProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity((prev) =>
      availableQuantity > 0 ? Math.min(prev, availableQuantity) : 1,
    );
  }, [availableQuantity, currentVariant?.id]);

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (availableQuantity > 0 && next > availableQuantity) return availableQuantity;
      return next;
    });
  };

  const buildCartPayload = () => {
    const optionSummary = options
      .map((o) => selectedOptions[o.name])
      .filter(Boolean)
      .join(" / ");

    return {
      productId: product.id,
      variantId: currentVariant?.id,
      name: product.name,
      price: currentPrice,
      quantity,
      image:
        currentVariant?.image ||
        product.images?.[0] ||
        product.baseImage ||
        "",
      optionLabel: optionSummary || undefined,
      color: selectedOptions["Color"] || selectedOptions["Colour"],
      size:
        selectedOptions["Size"] ||
        selectedOptions["EU Size"] ||
        selectedOptions["UK Size"],
      productSlug: product.slug || product.id,
      deliveryChargeInsideDhaka: product.deliveryChargeInsideDhaka,
      deliveryChargeOutsideDhaka: product.deliveryChargeOutsideDhaka,
    };
  };

  const handleAddToCart = async (redirectToCheckout: boolean) => {
    if (product.hasVariants && !currentVariant) {
      toast.error("Please select all product options");
      return;
    }

    const payload = buildCartPayload();
    const ok = await useCartStore.getState().addItem(payload, userId);
    if (!ok) return;

    trackAddToCart({
      id: product.id,
      name: product.name,
      price: currentPrice,
      quantity,
    });

    if (redirectToCheckout) {
      router.push("/checkout");
    } else {
      toast.success("Added to cart");
    }
  };

  return (
    <div className="flex flex-col gap-5 md:gap-6 w-full">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            {product.brand}
          </p>
          <div className="flex flex-wrap gap-2">
            {product.isOnSale && discountPercentage > 0 && (
              <Badge variant="destructive" className="px-2 py-0.5 text-xs font-semibold">
                {discountPercentage}% OFF
              </Badge>
            )}
            {product.categoryName && (
              <Badge variant="secondary" className="px-2 py-0.5 text-xs font-semibold">
                {product.categoryName}
              </Badge>
            )}
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight leading-tight">
          {product.name}
        </h1>
      </div>

      {/* Pricing & Stock Status */}
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-2xl sm:text-3xl font-bold text-primary">
          ৳{currentPrice.toFixed(0)}
        </span>
        {product.isOnSale && product.originalPrice > currentPrice && (
          <span className="text-base sm:text-lg text-muted-foreground line-through">
            ৳{product.originalPrice.toFixed(0)}
          </span>
        )}
        {isOutOfStock ? (
          <Badge variant="destructive" className="ml-auto">
            Out of Stock
          </Badge>
        ) : availableQuantity <= (currentVariant?.lowStockThreshold ?? 5) ? (
          <Badge variant="outline" className="ml-auto border-orange-500 text-orange-600">
            Only {availableQuantity} left!
          </Badge>
        ) : (
          <Badge variant="outline" className="ml-auto border-green-600 text-green-700">
            In Stock
          </Badge>
        )}
      </div>

      <Separator />

      {/* Dynamic Option-Value Selectors */}
      {options.length > 0 && (
        <div className="space-y-5">
          {options.map((option) => {
            const selectedVal = selectedOptions[option.name];

            return (
              <div key={option.id} className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-900">
                    {option.name}:{" "}
                    <span className="text-muted-foreground font-normal">
                      {selectedVal || "Select"}
                    </span>
                  </span>

                  {!option.isVisualDriver && product.sizeGuideHtml && (
                    <Dialog>
                      <DialogTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-xs text-primary underline hover:opacity-80"
                        >
                          <Ruler className="h-3.5 w-3.5" />
                          Size Guide
                        </button>
                      </DialogTrigger>
                      <DialogContent className="max-w-lg">
                        <DialogHeader>
                          <DialogTitle>Size Guide</DialogTitle>
                        </DialogHeader>
                        <div
                          className="prose prose-sm max-w-none"
                          dangerouslySetInnerHTML={{ __html: product.sizeGuideHtml }}
                        />
                      </DialogContent>
                    </Dialog>
                  )}
                </div>

                {option.displayType === "swatch" ? (
                  <div className="flex flex-wrap gap-2.5">
                    {option.values.map((val) => {
                      const state = getOptionValueState(option, val);
                      if (state === "non_existent") return null;

                      const isSelected = selectedVal === val.value;
                      const hex = resolveColorHex(val.value, val.metaJson);
                      const thumbImg = val.images?.[0];
                      const light = hex ? isLightColor(hex) : false;

                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() => selectOption(option.name, val.value)}
                          title={`${val.value}${state === "out_of_stock" ? " (Out of stock)" : ""}`}
                          className={cn(
                            "relative flex items-center justify-center rounded-full p-0.5 ring-2 ring-offset-2 transition-all",
                            isSelected
                              ? "ring-primary scale-105"
                              : "ring-transparent hover:ring-gray-300",
                            state === "out_of_stock" && "opacity-55",
                          )}
                        >
                          {hex ? (
                            <span
                              className={cn(
                                "h-8 w-8 sm:h-9 sm:w-9 rounded-full shadow-sm",
                                light ? "border border-gray-300" : "border border-black/15",
                              )}
                              style={{ backgroundColor: hex }}
                            />
                          ) : thumbImg ? (
                            <span className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full overflow-hidden border border-gray-300">
                              <Image
                                src={constructImageUrl(thumbImg)}
                                alt={val.value}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            </span>
                          ) : (
                            <span className="h-8 px-3 rounded-full border bg-gray-100 text-xs font-medium flex items-center">
                              {val.value}
                            </span>
                          )}

                          {state === "out_of_stock" && (
                            <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                              <span className="h-0.5 w-full bg-red-500 rotate-45" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {option.values.map((val) => {
                      const state = getOptionValueState(option, val);
                      if (state === "non_existent") return null;

                      const isSelected = selectedVal === val.value;
                      const isOos = state === "out_of_stock";

                      return (
                        <Button
                          key={val.id}
                          type="button"
                          variant={isSelected ? "default" : "outline"}
                          onClick={() => selectOption(option.name, val.value)}
                          disabled={isOos}
                          className={cn(
                            "min-w-12 h-10 px-3",
                            isSelected && "ring-2 ring-offset-2 ring-primary border-primary",
                            isOos && "opacity-45 line-through cursor-not-allowed",
                          )}
                        >
                          {val.value}
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Separator />

      {/* Quantity & Actions */}
      <div className="flex flex-col gap-3">
        <div className="flex gap-3 w-full items-center">
          <div className="flex items-center border rounded-md h-12 w-36">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-full w-11 rounded-none px-0 hover:bg-gray-100"
              onClick={() => handleQuantityChange(-1)}
              disabled={quantity <= 1 || isOutOfStock}
            >
              <Minus className="h-4 w-4" />
            </Button>
            <div className="flex-1 text-center font-medium flex items-center justify-center border-x h-full">
              {quantity}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-full w-11 rounded-none px-0 hover:bg-gray-100"
              onClick={() => handleQuantityChange(1)}
              disabled={isOutOfStock || quantity >= availableQuantity}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1 h-12 text-base font-medium"
            disabled={isOutOfStock}
            onClick={() => handleAddToCart(false)}
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            Add to Cart
          </Button>
        </div>

        <Button
          type="button"
          className="w-full h-12 text-base font-medium shadow-md transition-transform active:scale-[0.98] bg-orange-600 hover:bg-orange-700 text-white"
          size="lg"
          disabled={isOutOfStock}
          onClick={() => handleAddToCart(true)}
        >
          {isOutOfStock ? "Out of Stock" : "Order Now (Cash on Delivery)"}
        </Button>
      </div>
    </div>
  );
}
