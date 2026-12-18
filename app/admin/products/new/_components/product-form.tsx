"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { Plus, Trash2, Sparkles, PackagePlus, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import "@/app/quill-custom.css";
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
  existingImageUrl?: string | null;
  imageFile?: File | null;
}

interface ProductFormProps {
  categories: CategoryOption[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialData?: any;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export default function ProductForm({ categories, initialData }: ProductFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  // Basic Fields
  const [name, setName] = useState<string>(initialData?.name || "");
  const [brand, setBrand] = useState<string>(initialData?.brand || "");
  const [categoryId, setCategoryId] = useState<string>(initialData?.categoryId || "");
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
  const [isActive, setIsActive] = useState<boolean>(initialData?.isActive ?? true);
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

  // Dynamic Options & Sparse Variants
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
  const [stockModalVariant, setStockModalVariant] = useState<VariantDraft | null>(null);
  const [stockDelta, setStockDelta] = useState<number>(0);
  const [stockNote, setStockNote] = useState<string>("");
  const [adjustingStock, setAdjustingStock] = useState(false);

  // Preset Helpers
  const applyPreset = (preset: "clothing" | "footwear" | "simple") => {
    if (preset === "simple") {
      setHasVariants(false);
      setOptions([]);
      setVariants([]);
      return;
    }

    setHasVariants(true);
    if (preset === "clothing") {
      setOptions([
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
      ]);
    } else if (preset === "footwear") {
      setOptions([
        {
          name: "Color",
          displayType: "swatch",
          isVisualDriver: true,
          sortOrder: 0,
          values: [{ tempKey: uid(), value: "Black", hex: "#111827", sortOrder: 0 }],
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
      ]);
    }
  };

  const generateSparseMatrix = () => {
    const validOptions = options.filter((o) => o.name.trim() && o.values.some((v) => v.value.trim()));
    if (validOptions.length === 0) {
      toast.error("Add at least one option with values first.");
      return;
    }

    const cartesian = (arrays: OptionValueDraft[][]): OptionValueDraft[][] =>
      arrays.reduce<OptionValueDraft[][]>(
        (acc, curr) => acc.flatMap((a) => curr.map((b) => [...a, b])),
        [[]],
      );

    const valueLists = validOptions.map((o) => o.values.filter((v) => v.value.trim()));
    const combos = cartesian(valueLists);

    const existingSignatures = new Set(
      variants.map((v) => [...v.optionValueKeys].sort().join("|")),
    );

    const newRows: VariantDraft[] = [];
    for (const combo of combos) {
      const keys = combo.map((c) => c.tempKey);
      const sig = [...keys].sort().join("|");
      if (existingSignatures.has(sig)) continue;

      newRows.push({
        tempKey: uid(),
        sku: "",
        priceOverride: "",
        stockQuantity: 10,
        lowStockThreshold: 5,
        isActive: true,
        optionValueKeys: keys,
        label: combo.map((c) => c.value).join(" / "),
      });
    }

    if (newRows.length === 0) {
      toast.info("All combinations already exist in the matrix.");
    } else {
      setVariants((prev) => [...prev, ...newRows]);
      toast.success(`Added ${newRows.length} variant combinations. Remove any you don't sell.`);
    }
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
      toast.error("Generate at least one variant or switch to Simple Product.");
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Product Name *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Premium Cotton Polo"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Brand</Label>
              <Input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. KimZone"
              />
            </div>
            <div className="space-y-2">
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

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-2">
              <Label>Base Price (৳) *</Label>
              <Input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Discount (10% or 100)</Label>
              <div className="flex gap-2">
                <Input
                  value={discount}
                  onChange={(e) => {
                    setDiscount(e.target.value);
                    setClearDiscount(false);
                  }}
                  placeholder="e.g. 15% or 150"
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
            <div className="space-y-2">
              <Label>Inside Dhaka Charge (৳)</Label>
              <Input
                type="number"
                min={0}
                value={deliveryInside}
                onChange={(e) => setDeliveryInside(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label>Outside Dhaka Charge (৳)</Label>
              <Input
                type="number"
                min={0}
                value={deliveryOutside}
                onChange={(e) => setDeliveryOutside(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <div className="flex items-center gap-2">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <Label>Active (Visible on Storefront)</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={hasVariants} onCheckedChange={setHasVariants} />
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

          <div className="space-y-2">
            <Label>Default Product Image</Label>
            <div className="flex items-center gap-4">
              {baseImagePreview && (
                <div className="relative h-20 w-20 rounded-md overflow-hidden border">
                  <Image
                    src={baseImagePreview}
                    alt="Base preview"
                    fill
                    className="object-cover"
                  />
                </div>
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setBaseImageFile(file);
                    setBaseImagePreview(URL.createObjectURL(file));
                  }
                }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <RichTextEditor
              value={description}
              onChange={setDescription}
              placeholder="Product description..."
            />
          </div>

          <div className="space-y-2">
            <Label>Size Guide (Optional HTML/Text)</Label>
            <RichTextEditor
              value={sizeGuideHtml}
              onChange={setSizeGuideHtml}
              placeholder="e.g. M: Chest 40in, Length 28in..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Dynamic Options & Sparse SKU Matrix */}
      {hasVariants && (
        <>
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle>Dynamic Product Options</CardTitle>
                <CardDescription>
                  Mark one option (e.g. Color) as Visual Driver to share images across all its sizes.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset("clothing")}
                >
                  Clothing Preset
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset("footwear")}
                >
                  Footwear Preset
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setOptions((prev) => [
                      ...prev,
                      {
                        name: "",
                        displayType: "pill",
                        isVisualDriver: false,
                        sortOrder: prev.length,
                        values: [{ tempKey: uid(), value: "", sortOrder: 0 }],
                      },
                    ])
                  }
                >
                  <Plus className="mr-1 h-4 w-4" /> Add Option
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {options.map((opt, oIdx) => (
                <div key={oIdx} className="rounded-lg border p-4 space-y-4 bg-muted/15">
                  <div className="grid gap-3 sm:grid-cols-4 items-end">
                    <div className="space-y-1">
                      <Label>Option Name</Label>
                      <Input
                        value={opt.name}
                        placeholder="e.g. Color, EU Size"
                        onChange={(e) => {
                          const next = [...options];
                          next[oIdx].name = e.target.value;
                          setOptions(next);
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Display Type</Label>
                      <Select
                        value={opt.displayType}
                        onValueChange={(val: "swatch" | "pill" | "dropdown") => {
                          const next = [...options];
                          next[oIdx].displayType = val;
                          setOptions(next);
                        }}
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
                        onCheckedChange={(checked) => {
                          setOptions((prev) =>
                            prev.map((o, idx) => ({
                              ...o,
                              isVisualDriver: idx === oIdx ? checked : false,
                            })),
                          );
                        }}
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
                          setOptions((prev) => prev.filter((_, idx) => idx !== oIdx))
                        }
                      >
                        <Trash2 className="h-4 w-4 mr-1" /> Remove Option
                      </Button>
                    </div>
                  </div>

                  {/* Option Values */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs text-muted-foreground">Values (Ordered)</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const next = [...options];
                          next[oIdx].values.push({
                            tempKey: uid(),
                            value: "",
                            sortOrder: next[oIdx].values.length,
                          });
                          setOptions(next);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" /> Add Value
                      </Button>
                    </div>

                    {opt.displayType === "swatch" && (
                      <div className="flex flex-wrap gap-1.5 pb-1">
                        {PRESET_COLORS.map((c) => (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() => {
                              const next = [...options];
                              if (!next[oIdx].values.some((v) => v.value.toLowerCase() === c.name.toLowerCase())) {
                                next[oIdx].values.push({
                                  tempKey: uid(),
                                  value: c.name,
                                  hex: c.hex,
                                  sortOrder: next[oIdx].values.length,
                                });
                                setOptions(next);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs hover:bg-accent"
                          >
                            <span
                              className="h-3 w-3 rounded-full border"
                              style={{ backgroundColor: c.hex }}
                            />
                            {c.name}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="grid gap-2 sm:grid-cols-2">
                      {opt.values.map((val, vIdx) => (
                        <div
                          key={val.tempKey}
                          className="flex items-center gap-2 rounded-md border bg-background p-2"
                        >
                          {opt.displayType === "swatch" && (
                            <input
                              type="color"
                              value={val.hex || "#111827"}
                              onChange={(e) => {
                                const next = [...options];
                                next[oIdx].values[vIdx].hex = e.target.value;
                                setOptions(next);
                              }}
                              className="h-8 w-8 cursor-pointer rounded border p-0"
                              title="Pick Swatch Color"
                            />
                          )}
                          <Input
                            value={val.value}
                            placeholder="Value (e.g. Matte Black / XL)"
                            onChange={(e) => {
                              const next = [...options];
                              next[oIdx].values[vIdx].value = e.target.value;
                              if (opt.displayType === "swatch" && !next[oIdx].values[vIdx].hex) {
                                const resolved = resolveColorHex(e.target.value);
                                if (resolved?.startsWith("#")) {
                                  next[oIdx].values[vIdx].hex = resolved;
                                }
                              }
                              setOptions(next);
                            }}
                          />
                          {opt.isVisualDriver && (
                            <div className="flex items-center gap-1.5">
                              {(val.imageFile || val.existingImageUrl) && (
                                <div className="relative h-8 w-8 shrink-0 rounded overflow-hidden border">
                                  <Image
                                    src={
                                      val.imageFile
                                        ? URL.createObjectURL(val.imageFile)
                                        : constructImageUrl(val.existingImageUrl)
                                    }
                                    alt={val.value}
                                    fill
                                    className="object-cover"
                                  />
                                </div>
                              )}
                              <Input
                                type="file"
                                accept="image/*"
                                className="w-36 text-xs"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) {
                                    const next = [...options];
                                    next[oIdx].values[vIdx].imageFile = f;
                                    setOptions(next);
                                  }
                                }}
                              />
                            </div>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive shrink-0"
                            onClick={() => {
                              const next = [...options];
                              next[oIdx].values = next[oIdx].values.filter((_, i) => i !== vIdx);
                              setOptions(next);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}

              <Button type="button" onClick={generateSparseMatrix} className="w-full sm:w-auto">
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Sparse Variant Matrix
              </Button>
            </CardContent>
          </Card>

          {/* Sparse SKU Table */}
          <Card>
            <CardHeader>
              <CardTitle>Variants & Inventory ({variants.length} SKUs)</CardTitle>
              <CardDescription>
                Remove any combination you do not sell. Use &ldquo;Adjust Stock&rdquo; on existing variants for safe concurrent updates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {variants.map((v, idx) => (
                <div
                  key={v.tempKey}
                  className="grid gap-3 rounded-lg border p-3 sm:grid-cols-7 items-center bg-muted/10"
                >
                  <div className="sm:col-span-2 font-medium text-sm">
                    {v.label || "Variant"}
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {v.id ? `Available: ${v.availableQuantity ?? v.stockQuantity}` : "New SKU"}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">SKU (Optional)</Label>
                    <Input
                      value={v.sku}
                      placeholder="Auto"
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].sku = e.target.value;
                        setVariants(next);
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Price Override</Label>
                    <Input
                      type="number"
                      min={0}
                      value={v.priceOverride}
                      placeholder="Base"
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].priceOverride = e.target.value;
                        setVariants(next);
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Stock</Label>
                    {v.id ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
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
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].stockQuantity = Number(e.target.value);
                          setVariants(next);
                        }}
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1">
                      Override Img
                      {v.existingImageUrl && <Eye className="h-3 w-3 text-green-600" />}
                    </Label>
                    <Input
                      type="file"
                      accept="image/*"
                      className="text-xs"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const next = [...variants];
                          next[idx].imageFile = f;
                          setVariants(next);
                        }
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <Switch
                      checked={v.isActive}
                      onCheckedChange={(checked) => {
                        const next = [...variants];
                        next[idx].isActive = checked;
                        setVariants(next);
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      onClick={() => handleRemoveVariant(idx)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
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
          {saving ? "Saving..." : initialData ? "Update Product" : "Create Product"}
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
            <Button variant="outline" onClick={() => setStockModalVariant(null)}>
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
