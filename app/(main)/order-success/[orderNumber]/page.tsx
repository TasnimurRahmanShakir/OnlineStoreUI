import Link from "next/link";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function OrderSuccessPage(props: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ total?: string }>;
}) {
  const { orderNumber } = await props.params;
  const { total } = await props.searchParams;

  return (
    <div className="container mx-auto max-w-xl px-4 py-16">
      <Card className="text-center shadow-sm">
        <CardHeader className="space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <CardTitle className="text-2xl font-bold">
            Order Placed Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-lg bg-muted/40 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Order Number</span>
              <span className="font-mono font-semibold">{decodeURIComponent(orderNumber)}</span>
            </div>
            {total && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Payable (COD)</span>
                <span className="font-semibold">৳{Number(total).toFixed(0)}</span>
              </div>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Thank you for shopping with us! Our team will contact you shortly to confirm delivery.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild>
              <Link href="/store">
                <ShoppingBag className="mr-2 h-4 w-4" />
                Continue Shopping
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Back to Home</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
