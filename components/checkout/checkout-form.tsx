"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useCartStore } from "@/hooks/use-cart";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createOrderAction } from "@/app/actions/order";
import { BD_DISTRICTS, isInsideDhakaDistrict } from "@/lib/bd-locations";
import { trackInitiateCheckout, trackPurchase } from "@/lib/pixel";

const checkoutSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().min(10, "Valid phone number is required"),
  recipientAddress: z.string().min(5, "Recipient address is required"),
  thana: z.string().min(2, "Thana / Area is required"),
  district: z.string().min(2, "District is required"),
  label: z.enum(["Home", "Office"]),
  isDefault: z.boolean(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

interface CheckoutFormProps {
  userProfile?: {
    id?: string;
    fullName: string;
    email: string;
    phoneNumber?: string;
    addresses?: {
      district?: string;
      thana?: string;
      addressLine: string;
      label: "Home" | "Office";
      isDefault: boolean;
    }[];
  } | null;
  defaultInsideDhaka?: number;
  defaultOutsideDhaka?: number;
}

export function CheckoutForm({
  userProfile,
  defaultInsideDhaka = 60,
  defaultOutsideDhaka = 120,
}: CheckoutFormProps) {
  const router = useRouter();
  const { clearCart, items, shippingCost, setShippingCost } = useCartStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultAddr =
    userProfile?.addresses?.find((addr) => addr.isDefault) ||
    userProfile?.addresses?.[0];

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: userProfile?.fullName || "",
      email: userProfile?.email || "",
      phone: userProfile?.phoneNumber || "",
      recipientAddress: defaultAddr?.addressLine || "",
      thana: defaultAddr?.thana || "",
      district: defaultAddr?.district || "Dhaka",
      label: defaultAddr?.label || "Home",
      isDefault: defaultAddr?.isDefault ?? false,
    },
  });

  const district = form.watch("district");

  useEffect(() => {
    if (items.length > 0) {
      const subTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      trackInitiateCheckout({
        value: subTotal,
        numItems: items.reduce((sum, i) => sum + i.quantity, 0),
        contentIds: items.map((i) => i.productId),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (items.length === 0) {
      setShippingCost(0);
      return;
    }

    const insideDhaka = isInsideDhakaDistrict(district);
    const maxCharge = items.reduce((max, item) => {
      const charge = insideDhaka
        ? item.deliveryChargeInsideDhaka || 0
        : item.deliveryChargeOutsideDhaka || 0;
      return Math.max(max, charge);
    }, 0);

    setShippingCost(
      maxCharge > 0
        ? maxCharge
        : insideDhaka
          ? defaultInsideDhaka
          : defaultOutsideDhaka,
    );
  }, [district, items, setShippingCost, defaultInsideDhaka, defaultOutsideDhaka]);

  async function onSubmit(data: CheckoutFormValues) {
    if (items.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    setIsSubmitting(true);
    try {
      const orderPayload = {
        FullName: data.fullName,
        Email: data.email || undefined,
        PhoneNumber: data.phone,
        District: data.district,
        Thana: data.thana,
        Address: data.recipientAddress,
        Label: data.label,
        IsDefault: data.isDefault,
        PaymentMethod: "COD",
        Items: items.map((item) => ({
          ProductId: item.productId,
          VariantId: item.variantId || null,
          Quantity: item.quantity,
        })),
      };

      const result = await createOrderAction(orderPayload);

      if (result.success && result.data) {
        trackPurchase({
          orderNumber: result.data.orderNumber,
          value: result.data.totalAmount,
          contentIds: items.map((i) => i.productId),
        });

        toast.success("Order placed successfully!");
        clearCart(userProfile?.id);
        router.push(
          `/order-success/${encodeURIComponent(result.data.orderNumber)}?total=${result.data.totalAmount}`,
        );
      } else {
        toast.error(result.error || "Something went wrong. Please try again.");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 sm:gap-x-4">
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Full Name (আপনার নাম)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Rahim Uddin" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Phone Number (মোবাইল নম্বর)</FormLabel>
                <FormControl>
                  <Input placeholder="01XXXXXXXXX" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Email Address (ঐচ্ছিক)</FormLabel>
                <FormControl>
                  <Input placeholder="you@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="district"
            render={({ field }) => (
              <FormItem>
                <FormLabel>District (জেলা)</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select District" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="max-h-72">
                    {BD_DISTRICTS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d} {d === "Dhaka" ? "(Inside Dhaka)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Zone: {isInsideDhakaDistrict(district) ? "Inside Dhaka" : "Outside Dhaka"} (৳{shippingCost})
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="thana"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Thana / Area (থানা / এলাকা)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Dhanmondi / Mirpur" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="recipientAddress"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>
                  Recipient&apos;s Address (পণ্য গ্রহণের সম্পূর্ণ ঠিকানা)
                </FormLabel>
                <FormControl>
                  <Input placeholder="House 12, Road 5, Block A" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="label"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Label (বাসা নাকি অফিস)</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a label" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Home">Home</SelectItem>
                    <SelectItem value="Office">Office</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {userProfile?.id && (
            <FormField
              control={form.control}
              name="isDefault"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow-sm bg-secondary/20 sm:col-span-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Set as default address</FormLabel>
                    <p className="text-sm text-muted-foreground">
                      Use this address for future orders.
                    </p>
                  </div>
                </FormItem>
              )}
            />
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full h-12 text-base font-semibold bg-orange-600 hover:bg-orange-700"
          disabled={isSubmitting || items.length === 0}
        >
          {isSubmitting ? "Placing Order..." : "Confirm Order (Cash on Delivery)"}
        </Button>
      </form>
    </Form>
  );
}
