"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  ImagePlus,
  PackagePlus,
  Palette,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import RichTextEditor from "@/components/ui/rich-text-editor";
import { CategoryOption } from "@/app/actions/categories";
import {
  createProductAction,
  updateProductAction,
  deleteProductAction,
  deleteVariantAction,
  adjustVariantStockAction,
} from "@/app/actions/product";
import { PRESET_COLORS, resolveColorHex } from "@/lib/color-utils";
import { constructImageUrl } from "@/lib/utils";

interface OptionValueDraft {
  id?: string;
  tempKey: string;
  value: string;
  hex?: string;
  sortOrder: number;
  existingImageUrl?: string | null;
  imageFile?: File | null;
}

interface OptionDraft {
  id?: string;
  name: string;
  displayType: "swatch" | "pill" | "dropdown";
  isVisualDriver: boolean;
  sortOrder: number;
  values: OptionValueDraft[];
}

interface VariantDraft {
  id?: string;
  tempKey: string;
  sku: string;
  priceOverride: string;
  stockQuantity: number;
  availableQuantity?: number;
  lowStockThreshold: number;
  isActive: boolean;
  optionValueKeys: string[];
  label: string;
  colorHex?: string;
  existingImageUrl?: string | null;
  imageFile?: File | null;
}

interface ProductFormProps {
  categories: CategoryOption[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialData?: any;
}

const uid = () => Math.random().toString(36).slice(2, 10);

function ThumbnailUpload({
  previewUrl,
  onSelect,
  size = "sm",
  title = "Upload image",
}: {
  previewUrl: string | null;
  onSelect: (file: File) => void;
  size?: "sm" | "lg";
  title?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const boxClass = size === "lg" ? "h-24 w-24" : "h-9 w-9";

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelect(f);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        title={title}
        onClick={() => inputRef.current?.click()}
        className={`relative shrink-0 ${boxClass} rounded-md border border-dashed border-gray-300 bg-background hover:border-primary hover:bg-accent/40 transition-colors flex items-center justify-center overflow-hidden`}
      >
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt={title}
            fill
            sizes={size === "lg" ? "96px" : "36px"}
            className="object-cover"
          />
        ) : (
          <ImagePlus
            className={
              size === "lg"
                ? "h-6 w-6 text-muted-foreground"
                : "h-4 w-4 text-muted-foreground"
            }
          />
        )}
      </button>
    </>
  );
}

export default function ProductForm({
  categories,
  initialData,
}: ProductFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState<string>(initialData?.name || "");
  const [brand, setBrand] = useState<string>(initialData?.brand || "");
  const [categoryId, setCategoryId] = useState<string>(
    initialData?.categoryId || "",
  );
  const [price, setPrice] = useState<number>(initialData?.price || 0);
  const [discount, setDiscount] = useState<string>(initialData?.discount || "");
  const [clearDiscount, setClearDiscount] = useState(false);
  const [deliveryInside, setDeliveryInside] = useState<number>(
    initialData?.deliveryChargeInsideDhaka || 0,
  );
  const [deliveryOutside, setDeliveryOutside] = useState<number>(
    initialData?.deliveryChargeOutsideDhaka || 0,
  );
  const [hasVariants, setHasVariants] = useState<boolean>(
    initialData?.hasVariants ?? true,
  );
  const [simpleStock, setSimpleStock] = useState<number>(
    initialData?.stockQuantity || 0,
  );
  const [isActive, setIsActive] = useState<boolean>(
    initialData?.isActive ?? true,
  );
  const [description, setDescription] = useState<string>(
    initialData?.description || "",
  );
  const [sizeGuideHtml, setSizeGuideHtml] = useState<string>(
    initialData?.sizeGuideHtml || "",
  );
  const [baseImageFile, setBaseImageFile] = useState<File | null>(null);
  const [baseImagePreview, setBaseImagePreview] = useState<string | null>(
    initialData?.baseImage ? constructImageUrl(initialData.baseImage) : null,
  );

  // Bulk apply states
  const [bulkStock, setBulkStock] = useState<string>("10");
  const [bulkPrice, setBulkPrice] = useState<string>("");

  const [options, setOptions] = useState<OptionDraft[]>(() => {
    if (!initialData?.options) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return initialData.options.map((o: any, oIdx: number) => ({
      id: o.id,
      name: o.name,
      displayType: o.displayType || "pill",
      isVisualDriver: !!o.isVisualDriver,
      sortOrder: o.sortOrder ?? oIdx,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      values: (o.values || []).map((v: any, vIdx: number) => ({
        id: v.id,
        tempKey: v.id || uid(),
        value: v.value,
        hex: resolveColorHex(v.value, v.metaJson) || undefined,
        sortOrder: v.sortOrder ?? vIdx,
        existingImageUrl: v.images?.[0] || null,
      })),
    }));
  });

  const [variants, setVariants] = useState<VariantDraft[]>(() => {
    if (!initialData?.variants) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return initialData.variants.map((v: any) => ({
      id: v.id,
      tempKey: v.id || uid(),
      sku: v.sku || "",
      priceOverride: v.priceOverride != null ? String(v.priceOverride) : "",
      stockQuantity: v.stockQuantity ?? 0,
      availableQuantity: v.availableQuantity ?? v.stockQuantity ?? 0,
      lowStockThreshold: v.lowStockThreshold ?? 5,
      isActive: v.isActive ?? true,
      optionValueKeys: v.optionValueIds || [],
      label: Object.values(v.options || {}).join(" / "),
      existingImageUrl: v.image || null,
    }));
  });

  // Inline Stock Adjust Modal
  const [stockModalVariant, setStockModalVariant] =
    useState<VariantDraft | null>(null);
  const [stockDelta, setStockDelta] = useState<number>(0);
  const [stockNote, setStockNote] = useState<string>("");
  const [adjustingStock, setAdjustingStock] = useState(false);

  // Sync matrix helper (preserves existing rows, adds missing combinations)
  const syncMatrixFromOptions = (
    nextOptions: OptionDraft[],
    replaceAll = false,
  ) => {
    const validOptions = nextOptions.filter(
      (o) => o.name.trim() && o.values.some((v) => v.value.trim()),
    );
    if (validOptions.length === 0) {
      if (replaceAll) setVariants([]);
      return;
    }

    const cartesian = (arrays: OptionValueDraft[][]): OptionValueDraft[][] =>
      arrays.reduce<OptionValueDraft[][]>(
        (acc, curr) => acc.flatMap((a) => curr.map((b) => [...a, b])),
        [[]],
      );

    const valueLists = validOptions.map((o) =>
      o.values.filter((v) => v.value.trim()),
    );
    const combos = cartesian(valueLists);

    setVariants((prev) => {
      const existingMap = new Map(
        prev.map((v) => [[...v.optionValueKeys].sort().join("|"), v]),
      );

      const synced: VariantDraft[] = combos.map((combo) => {
        const keys = combo.map((c) => c.tempKey);
        const sig = [...keys].sort().join("|");
        const label = combo.map((c) => c.value).join(" / ");
        const colorHex = combo.find((c) => c.hex)?.hex;

        if (!replaceAll && existingMap.has(sig)) {
          const existing = existingMap.get(sig)!;
          return { ...existing, label, colorHex };
        }

        return {
          tempKey: uid(),
          sku: "",
          priceOverride: "",
          stockQuantity: Number(bulkStock) || 10,
          lowStockThreshold: 5,
          isActive: true,
          optionValueKeys: keys,
          label,
          colorHex,
        };
      });

      return synced;
    });
  };

  const updateOptionsAndSync = (
    updater: (prev: OptionDraft[]) => OptionDraft[],
    autoSync = true,
  ) => {
    setOptions((prev) => {
      const next = updater(prev);
      if (autoSync && !initialData) {
        syncMatrixFromOptions(next, false);
      }
      return next;
    });
  };

  const applyPreset = (
    preset:
      | "clothing"
      | "womens_dress"
      | "footwear"
      | "bags"
      | "electronics"
      | "cosmetics"
      | "simple",
  ) => {
    if (preset === "simple") {
      setHasVariants(false);
      setOptions([]);
      setVariants([]);
      return;
    }

    setHasVariants(true);
    let nextOptions: OptionDraft[] = [];

    if (preset === "clothing") {
      nextOptions = [
        {
          name: "Color",
          displayType: "swatch",
          isVisualDriver: true,
          sortOrder: 0,
          values: [
            { tempKey: uid(), value: "Black", hex: "#111827", sortOrder: 0 },
            { tempKey: uid(), value: "Navy Blue", hex: "#1E3A8A", sortOrder: 1 },
          ],
        },
        {
          name: "Size",
          displayType: "pill",
          isVisualDriver: false,
          sortOrder: 1,
          values: ["S", "M", "L", "XL"].map((s, idx) => ({
            tempKey: uid(),
            value: s,
            sortOrder: idx,
          })),
        },
      ];
    } else if (preset === "womens_dress") {
      nextOptions = [
        {
          name: "Color",
          displayType: "swatch",
          isVisualDriver: true,
          sortOrder: 0,
          values: [
            { tempKey: uid(), value: "Maroon", hex: "#7F1D1D", sortOrder: 0 },
            { tempKey: uid(), value: "Off White", hex: "#F5F5F0", sortOrder: 1 },
          ],
        },
        {
          name: "Body Size",
          displayType: "pill",
          isVisualDriver: false,
          sortOrder: 1,
          values: ["36", "38", "40", "42", "44"].map((s, idx) => ({
            tempKey: uid(),
            value: s,
            sortOrder: idx,
          })),
        },
      ];
    } else if (preset === "footwear") {
      nextOptions = [
        {
          name: "Color",
          displayType: "swatch",
          isVisualDriver: true,
          sortOrder: 0,
          values: [
            { tempKey: uid(), value: "Black", hex: "#111827", sortOrder: 0 },
          ],
        },
        {
          name: "EU Size",
          displayType: "pill",
          isVisualDriver: false,
          sortOrder: 1,
          values: ["39", "40", "41", "42", "43", "44"].map((s, idx) => ({
            tempKey: uid(),
            value: s,
            sortOrder: idx,
          })),
        },
      ];
    } else if (preset === "bags") {
      nextOptions = [
        {
          name: "Color",
          displayType: "swatch",
          isVisualDriver: true,
          sortOrder: 0,
          values: [
            { tempKey: uid(), value: "Black", hex: "#111827", sortOrder: 0 },
            { tempKey: uid(), value: "Coffee", hex: "#6F4E37", sortOrder: 1 },
            { tempKey: uid(), value: "Beige", hex: "#D6C7B2", sortOrder: 2 },
          ],
        },
      ];
    } else if (preset === "electronics") {
      nextOptions = [
        {
          name: "Color",
          displayType: "swatch",
          isVisualDriver: true,
          sortOrder: 0,
          values: [
            { tempKey: uid(), value: "Matte Black", hex: "#1F2937", sortOrder: 0 },
            { tempKey: uid(), value: "White", hex: "#FFFFFF", sortOrder: 1 },
          ],
        },
        {
          name: "Storage / Edition",
          displayType: "pill",
          isVisualDriver: false,
          sortOrder: 1,
          values: ["64GB", "128GB", "256GB"].map((s, idx) => ({
            tempKey: uid(),
            value: s,
            sortOrder: idx,
          })),
        },
      ];
    } else if (preset === "cosmetics") {
      nextOptions = [
        {
          name: "Volume",
          displayType: "pill",
          isVisualDriver: true,
          sortOrder: 0,
          values: ["30ml", "50ml", "100ml"].map((s, idx) => ({
            tempKey: uid(),
            value: s,
            sortOrder: idx,
          })),
        },
      ];
    }

    setOptions(nextOptions);
    syncMatrixFromOptions(nextOptions, true);
  };

  const applyBulkStock = () => {
    const qty = Number(bulkStock);
    if (Number.isNaN(qty) || qty < 0) return;
    setVariants((prev) =>
      prev.map((v) => (v.id ? v : { ...v, stockQuantity: qty })),
    );
    toast.success(`Applied stock ${qty} to new variants`);
  };

  const applyBulkPrice = () => {
    setVariants((prev) =>
      prev.map((v) => ({ ...v, priceOverride: bulkPrice.trim() })),
    );
    toast.success(
      bulkPrice.trim()
        ? `Applied price ৳${bulkPrice} to all variants`
        : "Cleared price overrides",
    );
  };

  async function handleStockAdjust() {
    if (!stockModalVariant?.id || stockDelta === 0) return;
    setAdjustingStock(true);
    try {
      const res = await adjustVariantStockAction(
        stockModalVariant.id,
        stockDelta,
        stockDelta > 0 ? "Restock" : "ManualAdjust",
        stockNote || undefined,
      );
      if (res.success && res.data) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const updated = res.data as any;
        setVariants((prev) =>
          prev.map((v) =>
            v.id === stockModalVariant.id
              ? {
                  ...v,
                  stockQuantity: updated.stockQuantity,
                  availableQuantity: updated.availableQuantity,
                }
              : v,
          ),
        );
        toast.success("Stock adjusted & logged!");
        setStockModalVariant(null);
        setStockDelta(0);
        setStockNote("");
      } else {
        toast.error(res.error || "Failed to adjust stock");
      }
    } finally {
      setAdjustingStock(false);
    }
  }

  async function handleRemoveVariant(index: number) {
    const target = variants[index];
    if (initialData && target.id) {
      const res = await deleteVariantAction(target.id);
      if (!res.success) {
        toast.error(res.error || "Failed to delete variant");
        return;
      }
      toast.success("Variant removed");
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleDeleteProduct() {
    if (!initialData?.id) return;
    const res = await deleteProductAction(initialData.id);
    if (res.success) {
      toast.success("Product deleted");
      router.push("/admin/products");
    } else {
      toast.error(res.error || "Failed to delete product");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !categoryId) {
      toast.error("Product name and category are required.");
      return;
    }
    if (hasVariants && variants.length === 0) {
      toast.error("Add at least one variant or switch to Simple Product.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        brand: brand.trim() || null,
        categoryId,
        price: Number(price),
        discount: clearDiscount ? null : discount.trim() || null,
        clearDiscount,
        deliveryChargeInsideDhaka: Number(deliveryInside),
        deliveryChargeOutsideDhaka: Number(deliveryOutside),
        hasVariants,
        stockQuantity: hasVariants ? 0 : Number(simpleStock),
        isActive,
        description,
        sizeGuideHtml: sizeGuideHtml || null,
        options: hasVariants
          ? options.map((o, oIdx) => ({
              id: o.id || null,
              name: o.name.trim(),
              displayType: o.displayType,
              isVisualDriver: o.isVisualDriver,
              sortOrder: oIdx,
              values: o.values.map((v, vIdx) => ({
                id: v.id || null,
                tempKey: v.tempKey,
                value: v.value.trim(),
                metaJson: v.hex ? JSON.stringify({ hex: v.hex }) : null,
                sortOrder: vIdx,
              })),
            }))
          : [],
        variants: hasVariants
          ? variants.map((v) => ({
              id: v.id || null,
              tempKey: v.tempKey,
              sku: v.sku.trim() || null,
              priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
              stockQuantity: Number(v.stockQuantity),
              lowStockThreshold: Number(v.lowStockThreshold),
              isActive: v.isActive,
              optionValueKeys: v.optionValueKeys,
            }))
          : [],
      };

      const formData = new FormData();
      if (initialData?.id) formData.append("id", initialData.id);
      formData.append("payload", JSON.stringify(payload));

      if (baseImageFile) {
        formData.append("baseImage", baseImageFile);
      }

      for (const opt of options) {
        for (const val of opt.values) {
          if (val.imageFile) {
            formData.append(`optionImage_${val.tempKey}`, val.imageFile);
          }
        }
      }

      for (const v of variants) {
        if (v.imageFile) {
          formData.append(`variantImage_${v.tempKey}`, v.imageFile);
        }
      }

      const res = initialData
        ? await updateProductAction(formData)
        : await createProductAction(formData);

      if (res.success) {
        toast.success(
          `Product ${initialData ? "updated" : "created"} successfully!`,
        );
        router.push("/admin/products");
      } else {
        toast.error(res.error || "Failed to save product");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="space-y-1.5">
              <Label>Base Image</Label>
              <ThumbnailUpload
                size="lg"
                title="Upload Base Product Image"
                previewUrl={baseImagePreview}
                onSelect={(file) => {
                  setBaseImageFile(file);
                  setBaseImagePreview(URL.createObjectURL(file));
                }}
              />
            </div>

            <div className="flex-1 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Product Name *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Premium Cotton Polo"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Brand</Label>
                <Input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. RabbitHome"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Base Price (৳) *</Label>
              <Input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Discount (10% or 100)</Label>
              <div className="flex gap-1.5">
                <Input
                  value={discount}
                  onChange={(e) => {
                    setDiscount(e.target.value);
                    setClearDiscount(false);
                  }}
                  placeholder="e.g. 15%"
                />
                {discount && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDiscount("");
                      setClearDiscount(true);
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Inside Dhaka (৳)</Label>
              <Input
                type="number"
                min={0}
                value={deliveryInside}
                onChange={(e) => setDeliveryInside(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Outside Dhaka (৳)</Label>
              <Input
                type="number"
                min={0}
                value={deliveryOutside}
                onChange={(e) => setDeliveryOutside(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <div className="flex items-center gap-2">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <Label>Active (Visible on Storefront)</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={hasVariants}
                onCheckedChange={(checked) => {
                  setHasVariants(checked);
                  if (!checked) {
                    setOptions([]);
                    setVariants([]);
                  }
                }}
              />
              <Label>Product has Variants (Color / Size / Options)</Label>
            </div>
            {!hasVariants && (
              <div className="flex items-center gap-2">
                <Label>Stock Qty:</Label>
                <Input
                  type="number"
                  min={0}
                  className="w-28"
                  value={simpleStock}
                  onChange={(e) => setSimpleStock(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <RichTextEditor
              value={description}
              onChange={setDescription}
              placeholder="Write product description..."
            />
          </div>

          <div className="space-y-1.5">
            <Label>Size Guide (Optional)</Label>
            <RichTextEditor
              value={sizeGuideHtml}
              onChange={setSizeGuideHtml}
              placeholder="e.g. M: Chest 40in, Length 28in..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Dynamic Options */}
      {hasVariants && (
        <>
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle>Product Options</CardTitle>
                <CardDescription>
                  Options auto-sync the SKU table below. Enable Visual Driver on Color to upload one photo per color.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" size="sm">
                      Category Presets ▾
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-56 p-1.5" align="end">
                    <div className="flex flex-col gap-0.5 text-sm">
                      {[
                        { key: "clothing" as const, label: "Clothing (Color + S/M/L/XL)" },
                        { key: "womens_dress" as const, label: "Women's Dress (Color + 36–44)" },
                        { key: "footwear" as const, label: "Footwear (Color + EU 39–44)" },
                        { key: "bags" as const, label: "Bags / Accessories (Color)" },
                        { key: "electronics" as const, label: "Electronics (Color + Storage)" },
                        { key: "cosmetics" as const, label: "Cosmetics / Perfume (Volume)" },
                        { key: "simple" as const, label: "Simple Product (No Variants)" },
                      ].map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => applyPreset(item.key)}
                          className="rounded px-2.5 py-1.5 text-left hover:bg-accent transition-colors"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    updateOptionsAndSync(
                      (prev) => [
                        ...prev,
                        {
                          name: "",
                          displayType: "pill",
                          isVisualDriver: false,
                          sortOrder: prev.length,
                          values: [
                            { tempKey: uid(), value: "", sortOrder: 0 },
                          ],
                        },
                      ],
                      false,
                    )
                  }
                >
                  <Plus className="mr-1 h-4 w-4" /> Add Option
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {options.map((opt, oIdx) => (
                <div
                  key={oIdx}
                  className="rounded-lg border p-4 space-y-4 bg-muted/15"
                >
                  <div className="grid gap-3 sm:grid-cols-4 items-end">
                    <div className="space-y-1">
                      <Label className="text-xs">Option Name</Label>
                      <Input
                        value={opt.name}
                        placeholder="e.g. Color, EU Size"
                        onChange={(e) =>
                          updateOptionsAndSync(
                            (prev) =>
                              prev.map((o, idx) =>
                                idx === oIdx
                                  ? { ...o, name: e.target.value }
                                  : o,
                              ),
                            false,
                          )
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Display Type</Label>
                      <Select
                        value={opt.displayType}
                        onValueChange={(val: "swatch" | "pill" | "dropdown") =>
                          updateOptionsAndSync(
                            (prev) =>
                              prev.map((o, idx) =>
                                idx === oIdx ? { ...o, displayType: val } : o,
                              ),
                            false,
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="swatch">Color Swatch</SelectItem>
                          <SelectItem value="pill">Pill Buttons</SelectItem>
                          <SelectItem value="dropdown">Dropdown</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center gap-2 pb-2">
                      <Switch
                        checked={opt.isVisualDriver}
                        onCheckedChange={(checked) =>
                          updateOptionsAndSync(
                            (prev) =>
                              prev.map((o, idx) => ({
                                ...o,
                                isVisualDriver: idx === oIdx ? checked : false,
                              })),
                            false,
                          )
                        }
                      />
                      <Label className="text-xs">Visual Driver (Images)</Label>
                    </div>
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() =>
                          updateOptionsAndSync((prev) =>
                            prev.filter((_, idx) => idx !== oIdx),
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4 mr-1" /> Remove
                      </Button>
                    </div>
                  </div>

                  {/* Option Values Header */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs text-muted-foreground">
                        Values (Click thumbnail to attach color photo)
                      </Label>
                      <div className="flex items-center gap-2">
                        {opt.displayType === "swatch" && (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button type="button" variant="outline" size="sm">
                                <Palette className="h-3.5 w-3.5 mr-1.5" />
                                Color Presets
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-72 p-3" align="end">
                              <p className="text-xs font-medium mb-2 text-muted-foreground">
                                Click to add color
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {PRESET_COLORS.map((c) => (
                                  <button
                                    key={c.name}
                                    type="button"
                                    onClick={() =>
                                      updateOptionsAndSync((prev) =>
                                        prev.map((o, idx) => {
                                          if (idx !== oIdx) return o;
                                          if (
                                            o.values.some(
                                              (v) =>
                                                v.value.toLowerCase() ===
                                                c.name.toLowerCase(),
                                            )
                                          ) {
                                            return o;
                                          }
                                          return {
                                            ...o,
                                            values: [
                                              ...o.values,
                                              {
                                                tempKey: uid(),
                                                value: c.name,
                                                hex: c.hex,
                                                sortOrder: o.values.length,
                                              },
                                            ],
                                          };
                                        }),
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs hover:bg-accent"
                                  >
                                    <span
                                      className="h-3 w-3 rounded-full border"
                                      style={{ backgroundColor: c.hex }}
                                    />
                                    {c.name}
                                  </button>
                                ))}
                              </div>
                            </PopoverContent>
                          </Popover>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateOptionsAndSync((prev) =>
                              prev.map((o, idx) =>
                                idx === oIdx
                                  ? {
                                      ...o,
                                      values: [
                                        ...o.values,
                                        {
                                          tempKey: uid(),
                                          value: "",
                                          sortOrder: o.values.length,
                                        },
                                      ],
                                    }
                                  : o,
                              ),
                            )
                          }
                        >
                          <Plus className="h-3.5 w-3.5 mr-1" /> Add Value
                        </Button>
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {opt.values.map((val, vIdx) => (
                        <div
                          key={val.tempKey}
                          className="flex items-center gap-2 rounded-md border bg-background p-2"
                        >
                          {opt.displayType === "swatch" && (
                            <input
                              type="color"
                              value={val.hex || "#111827"}
                              onChange={(e) =>
                                updateOptionsAndSync(
                                  (prev) =>
                                    prev.map((o, oi) =>
                                      oi === oIdx
                                        ? {
                                            ...o,
                                            values: o.values.map((v, vi) =>
                                              vi === vIdx
                                                ? { ...v, hex: e.target.value }
                                                : v,
                                            ),
                                          }
                                        : o,
                                    ),
                                  false,
                                )
                              }
                              className="h-8 w-8 shrink-0 cursor-pointer rounded border p-0"
                              title="Pick Color Swatch"
                            />
                          )}

                          <Input
                            value={val.value}
                            placeholder="e.g. Black / XL"
                            className="h-9"
                            onChange={(e) => {
                              const newVal = e.target.value;
                              updateOptionsAndSync((prev) =>
                                prev.map((o, oi) =>
                                  oi === oIdx
                                    ? {
                                        ...o,
                                        values: o.values.map((v, vi) => {
                                          if (vi !== vIdx) return v;
                                          const autoHex =
                                            opt.displayType === "swatch" &&
                                            !v.hex
                                              ? resolveColorHex(newVal)
                                              : v.hex;
                                          return {
                                            ...v,
                                            value: newVal,
                                            hex:
                                              autoHex && autoHex.startsWith("#")
                                                ? autoHex
                                                : v.hex,
                                          };
                                        }),
                                      }
                                    : o,
                                ),
                              );
                            }}
                          />

                          {opt.isVisualDriver && (
                            <ThumbnailUpload
                              title={`Upload image for ${val.value || "option"}`}
                              previewUrl={
                                val.imageFile
                                  ? URL.createObjectURL(val.imageFile)
                                  : val.existingImageUrl
                                    ? constructImageUrl(val.existingImageUrl)
                                    : null
                              }
                              onSelect={(file) =>
                                updateOptionsAndSync(
                                  (prev) =>
                                    prev.map((o, oi) =>
                                      oi === oIdx
                                        ? {
                                            ...o,
                                            values: o.values.map((v, vi) =>
                                              vi === vIdx
                                                ? { ...v, imageFile: file }
                                                : v,
                                            ),
                                          }
                                        : o,
                                    ),
                                  false,
                                )
                              }
                            />
                          )}

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive shrink-0"
                            onClick={() =>
                              updateOptionsAndSync((prev) =>
                                prev.map((o, oi) =>
                                  oi === oIdx
                                    ? {
                                        ...o,
                                        values: o.values.filter(
                                          (_, vi) => vi !== vIdx,
                                        ),
                                      }
                                    : o,
                                ),
                              )
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Clean Variants & Inventory Table */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Variants & Inventory ({variants.length} SKUs)</CardTitle>
                <CardDescription>
                  Delete rows you don&apos;t sell. Use bulk actions or inline stock adjustment.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => syncMatrixFromOptions(options, false)}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Sync Combinations
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Bulk Actions Bar */}
              {variants.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/20 p-3">
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      className="h-8 w-24"
                      placeholder="Stock"
                      value={bulkStock}
                      onChange={(e) => setBulkStock(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={applyBulkStock}
                    >
                      Set All Stock
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      className="h-8 w-28"
                      placeholder="Price (৳)"
                      value={bulkPrice}
                      onChange={(e) => setBulkPrice(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={applyBulkPrice}
                    >
                      Set All Price
                    </Button>
                  </div>
                </div>
              )}

              {variants.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Add options above (or click Clothing / Footwear Preset) to auto-generate SKUs.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40 text-left text-xs font-medium text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2.5">Variant</th>
                        <th className="px-3 py-2.5">SKU</th>
                        <th className="px-3 py-2.5">Custom Price (Optional)</th>
                        <th className="px-3 py-2.5">Stock</th>
                        <th className="px-3 py-2.5 text-center">Override Img</th>
                        <th className="px-3 py-2.5 text-center">Active</th>
                        <th className="px-3 py-2.5 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {variants.map((v, idx) => (
                        <tr key={v.tempKey} className="hover:bg-muted/10">
                          <td className="px-3 py-2 font-medium">
                            <div className="flex items-center gap-2">
                              {v.colorHex && (
                                <span
                                  className="h-3.5 w-3.5 rounded-full border shrink-0"
                                  style={{ backgroundColor: v.colorHex }}
                                />
                              )}
                              <span>{v.label || "Variant"}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              value={v.sku}
                              placeholder="Auto"
                              className="h-8 w-32 font-mono text-xs"
                              onChange={(e) => {
                                const next = [...variants];
                                next[idx].sku = e.target.value;
                                setVariants(next);
                              }}
                            />
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              type="number"
                              min={0}
                              value={v.priceOverride}
                              placeholder="Base"
                              className="h-8 w-24"
                              onChange={(e) => {
                                const next = [...variants];
                                next[idx].priceOverride = e.target.value;
                                setVariants(next);
                              }}
                            />
                          </td>
                          <td className="px-3 py-2">
                            {v.id ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8"
                                onClick={() => {
                                  setStockModalVariant(v);
                                  setStockDelta(0);
                                  setStockNote("");
                                }}
                              >
                                <PackagePlus className="mr-1 h-3.5 w-3.5" />
                                {v.stockQuantity} (±)
                              </Button>
                            ) : (
                              <Input
                                type="number"
                                min={0}
                                value={v.stockQuantity}
                                className="h-8 w-20"
                                onChange={(e) => {
                                  const next = [...variants];
                                  next[idx].stockQuantity = Number(
                                    e.target.value,
                                  );
                                  setVariants(next);
                                }}
                              />
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex justify-center">
                              <ThumbnailUpload
                                title="Optional per-variant image override"
                                previewUrl={
                                  v.imageFile
                                    ? URL.createObjectURL(v.imageFile)
                                    : v.existingImageUrl
                                      ? constructImageUrl(v.existingImageUrl)
                                      : null
                                }
                                onSelect={(file) => {
                                  const next = [...variants];
                                  next[idx].imageFile = file;
                                  setVariants(next);
                                }}
                              />
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <Switch
                              checked={v.isActive}
                              onCheckedChange={(checked) => {
                                const next = [...variants];
                                next[idx].isActive = checked;
                                setVariants(next);
                              }}
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => handleRemoveVariant(idx)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Footer Actions */}
      <div className="flex justify-between items-center">
        {initialData?.id ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive">
                Delete Product
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this product?</AlertDialogTitle>
                <AlertDialogDescription>
                  If this product is linked to existing orders, it will be deactivated instead of deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteProduct}>
                  Confirm
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <div />
        )}

        <Button type="submit" size="lg" disabled={saving}>
          {saving
            ? "Saving..."
            : initialData
              ? "Update Product"
              : "Create Product"}
        </Button>
      </div>

      {/* Atomic Stock Adjustment Dialog */}
      <Dialog
        open={!!stockModalVariant}
        onOpenChange={(open) => !open && setStockModalVariant(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Stock: {stockModalVariant?.label}</DialogTitle>
            <DialogDescription>
              Current Stock: {stockModalVariant?.stockQuantity}. Enter positive (+10) to restock or negative (-2) to deduct.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Quantity Change (Delta)</Label>
              <Input
                type="number"
                value={stockDelta}
                onChange={(e) => setStockDelta(Number(e.target.value))}
                placeholder="e.g. 20 or -5"
              />
            </div>
            <div className="space-y-2">
              <Label>Note / Reason</Label>
              <Input
                value={stockNote}
                onChange={(e) => setStockNote(e.target.value)}
                placeholder="e.g. New shipment batch #12"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setStockModalVariant(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleStockAdjust}
              disabled={adjustingStock || stockDelta === 0}
            >
              {adjustingStock ? "Updating..." : "Apply Stock Change"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
