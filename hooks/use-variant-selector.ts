import { useState, useMemo, useCallback } from "react";
import { Product, ProductOption, ProductOptionValue, Variant } from "@/lib/types";

export type OptionValueState =
  | "available"
  | "low_stock"
  | "out_of_stock"
  | "non_existent";

interface UseVariantSelectorProps {
  product: Product;
}

export function useVariantSelector({ product }: UseVariantSelectorProps) {
  const options: ProductOption[] = useMemo(
    () => [...(product.options || [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [product.options],
  );

  const activeVariants: Variant[] = useMemo(
    () => (product.variants || []).filter((v) => v.isActive),
    [product.variants],
  );

  // Pick initial selection from first in-stock variant (fallback to first variant)
  const initialSelections = useMemo(() => {
    const firstInStock =
      activeVariants.find((v) => v.availableQuantity > 0) || activeVariants[0];
    const map: Record<string, string> = {};
    if (firstInStock) {
      for (const opt of options) {
        const val = firstInStock.options[opt.name];
        if (val) map[opt.name] = val;
      }
    }
    return map;
  }, [activeVariants, options]);

  const [selectedOptions, setSelectedOptions] =
    useState<Record<string, string>>(initialSelections);

  const matchesSelections = useCallback(
    (variant: Variant, selections: Record<string, string>) => {
      for (const [optName, optVal] of Object.entries(selections)) {
        if (optVal && variant.options[optName] !== optVal) return false;
      }
      return true;
    },
    [],
  );

  // O(1) / fast current variant match
  const currentVariant = useMemo(() => {
    if (!product.hasVariants || activeVariants.length === 0) return null;
    return (
      activeVariants.find((v) =>
        options.every((opt) => v.options[opt.name] === selectedOptions[opt.name]),
      ) || null
    );
  }, [product.hasVariants, activeVariants, options, selectedOptions]);

  // Primary Axis Auto-Snap: visual driver never locks; if new selection has no match with other axes, snap to first in-stock match
  const selectOption = useCallback(
    (optionName: string, value: string) => {
      setSelectedOptions((prev) => {
        const next = { ...prev, [optionName]: value };
        const exactExists = activeVariants.some((v) => matchesSelections(v, next));
        if (exactExists) return next;

        // Auto-snap remaining axes to best matching variant (preferring in-stock)
        const candidates = activeVariants.filter(
          (v) => v.options[optionName] === value,
        );
        const best =
          candidates.find((v) => v.availableQuantity > 0) || candidates[0];
        if (!best) return next;

        const snapped: Record<string, string> = {};
        for (const opt of options) {
          if (best.options[opt.name]) {
            snapped[opt.name] = best.options[opt.name];
          }
        }
        return snapped;
      });
    },
    [activeVariants, matchesSelections, options],
  );

  // Zero Dead-End Cross-Filtering state for each option value
  const getOptionValueState = useCallback(
    (option: ProductOption, val: ProductOptionValue): OptionValueState => {
      // Visual driver axis never shows as non-existent unless it has zero variants at all
      if (option.isVisualDriver) {
        const matching = activeVariants.filter(
          (v) => v.options[option.name] === val.value,
        );
        if (matching.length === 0) return "non_existent";
        const totalAvail = matching.reduce((s, v) => s + v.availableQuantity, 0);
        if (totalAvail <= 0) return "out_of_stock";
        const minThresh = Math.min(...matching.map((v) => v.lowStockThreshold || 5));
        return totalAvail <= minThresh ? "low_stock" : "available";
      }

      // Secondary axes: check against currently selected other options
      const otherSelections: Record<string, string> = {};
      for (const opt of options) {
        if (opt.name !== option.name && selectedOptions[opt.name]) {
          // Only constrain by axes before/higher priority (or visual driver)
          if (opt.isVisualDriver || opt.sortOrder <= option.sortOrder) {
            otherSelections[opt.name] = selectedOptions[opt.name];
          }
        }
      }

      const matching = activeVariants.filter(
        (v) =>
          v.options[option.name] === val.value &&
          matchesSelections(v, otherSelections),
      );

      if (matching.length === 0) return "non_existent";
      const totalAvail = matching.reduce((s, v) => s + v.availableQuantity, 0);
      if (totalAvail <= 0) return "out_of_stock";
      const minThresh = Math.min(...matching.map((v) => v.lowStockThreshold || 5));
      return totalAvail <= minThresh ? "low_stock" : "available";
    },
    [activeVariants, matchesSelections, options, selectedOptions],
  );

  const currentPrice = useMemo(() => {
    if (currentVariant) return currentVariant.effectivePrice;
    return product.salePrice && product.isOnSale
      ? product.salePrice
      : product.originalPrice;
  }, [currentVariant, product.salePrice, product.isOnSale, product.originalPrice]);

  const availableQuantity = useMemo(() => {
    if (!product.hasVariants) return product.totalStock;
    return currentVariant ? currentVariant.availableQuantity : 0;
  }, [product.hasVariants, product.totalStock, currentVariant]);

  const isOutOfStock = availableQuantity <= 0;

  const discountPercentage = useMemo(() => {
    const original = product.originalPrice || 0;
    if (original > currentPrice && original > 0) {
      return Math.round(((original - currentPrice) / original) * 100);
    }
    return 0;
  }, [product.originalPrice, currentPrice]);

  return {
    options,
    selectedOptions,
    selectOption,
    getOptionValueState,
    currentVariant,
    currentPrice,
    availableQuantity,
    isOutOfStock,
    discountPercentage,
  };
}
