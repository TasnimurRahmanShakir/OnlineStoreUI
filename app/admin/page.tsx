import { getDashboardStatsAction } from "@/app/actions/order";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingCart, Clock, TrendingUp, AlertTriangle, PackageCheck } from "lucide-react";

export default async function AdminDashboardPage() {
  const res = await getDashboardStatsAction();

  if (!res.success || !res.data) {
    return (
      <div className="space-y-4">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load dashboard stats: {res.error || "Unknown error"}
        </div>
      </div>
    );
  }

  const stats = res.data;
  const cards = [
    { title: "Total Revenue", value: `৳${stats.totalRevenue.toLocaleString()}`, icon: TrendingUp },
    { title: "Today's Orders", value: stats.todayOrders, icon: PackageCheck },
    { title: "Pending Orders", value: stats.pendingOrders, icon: Clock },
    { title: "Total Orders", value: stats.totalOrders, icon: ShoppingCart },
    { title: "Low Stock Variants", value: stats.lowStockCount, icon: AlertTriangle },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => (
          <Card key={c.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {c.title}
              </CardTitle>
              <c.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
