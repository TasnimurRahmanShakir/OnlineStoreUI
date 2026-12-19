"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getAdminSettingsAction,
  updateAdminSettingsAction,
  testTelegramAlertAction,
} from "@/app/actions/settings";
import { AdminStoreSettings } from "@/lib/types";
import { Send, Save, ShieldCheck } from "lucide-react";

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingTg, setTestingTg] = useState(false);

  const [form, setForm] = useState<AdminStoreSettings>({
    storeName: "RabbitHome",
    supportPhone: "",
    currencyCode: "BDT",
    defaultDeliveryInsideDhaka: 60,
    defaultDeliveryOutsideDhaka: 120,
    enableTelegramAlerts: false,
    hasTelegramBotToken: false,
    telegramBotTokenMasked: null,
    telegramAdminGroupId: "",
    enableFacebookPixel: false,
    facebookPixelId: "",
    enableFacebookCapi: false,
    hasFacebookCapiToken: false,
    facebookCapiTokenMasked: null,
    facebookTestEventCode: "",
  });

  const [newTelegramToken, setNewTelegramToken] = useState("");
  const [newCapiToken, setNewCapiToken] = useState("");

  useEffect(() => {
    (async () => {
      const res = await getAdminSettingsAction();
      if (res.success && res.data) {
        setForm(res.data);
      } else if (res.error) {
        toast.error(res.error);
      }
      setLoading(false);
    })();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateAdminSettingsAction({
        storeName: form.storeName,
        supportPhone: form.supportPhone || null,
        currencyCode: form.currencyCode,
        defaultDeliveryInsideDhaka: Number(form.defaultDeliveryInsideDhaka),
        defaultDeliveryOutsideDhaka: Number(form.defaultDeliveryOutsideDhaka),
        enableTelegramAlerts: form.enableTelegramAlerts,
        telegramBotToken: newTelegramToken.trim() || null,
        telegramAdminGroupId: form.telegramAdminGroupId || null,
        enableFacebookPixel: form.enableFacebookPixel,
        facebookPixelId: form.facebookPixelId || null,
        enableFacebookCapi: form.enableFacebookCapi,
        facebookCapiToken: newCapiToken.trim() || null,
        facebookTestEventCode: form.facebookTestEventCode || null,
      });

      if (res.success) {
        toast.success("Store settings saved!");
        setNewTelegramToken("");
        setNewCapiToken("");
        const refreshed = await getAdminSettingsAction();
        if (refreshed.success && refreshed.data) setForm(refreshed.data);
      } else {
        toast.error(res.error || "Failed to save settings");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleTestTelegram() {
    setTestingTg(true);
    try {
      const res = await testTelegramAlertAction();
      if (res.success) {
        toast.success("Test alert sent to Telegram group!");
      } else {
        toast.error(res.error || "Failed to send test alert");
      }
    } finally {
      setTestingTg(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-muted-foreground">Loading settings...</div>;
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Store Settings</h2>
          <p className="text-sm text-muted-foreground">
            Manage delivery defaults, Telegram order alerts, and Meta Pixel / CAPI dynamically.
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="mr-2 h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <Tabs defaultValue="general" className="space-y-4">
        <TabsList>
          <TabsTrigger value="general">Store & Delivery</TabsTrigger>
          <TabsTrigger value="telegram">Telegram Alerts</TabsTrigger>
          <TabsTrigger value="pixel">Meta Pixel & CAPI</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>General & Delivery Defaults</CardTitle>
              <CardDescription>
                Fallback delivery charges used when a product does not specify custom charges.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Store Name</Label>
                <Input
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Support Phone</Label>
                <Input
                  value={form.supportPhone || ""}
                  onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                  placeholder="01XXXXXXXXX"
                />
              </div>
              <div className="space-y-2">
                <Label>Default Inside Dhaka (৳)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.defaultDeliveryInsideDhaka}
                  onChange={(e) =>
                    setForm({ ...form, defaultDeliveryInsideDhaka: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Default Outside Dhaka (৳)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.defaultDeliveryOutsideDhaka}
                  onChange={(e) =>
                    setForm({ ...form, defaultDeliveryOutsideDhaka: Number(e.target.value) })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="telegram">
          <Card>
            <CardHeader>
              <CardTitle>Telegram Order Notifications</CardTitle>
              <CardDescription>
                Tokens are encrypted at rest via ASP.NET Core Data Protection. Leave token blank to keep existing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Label className="text-base">Enable Telegram Order Alerts</Label>
                  <p className="text-xs text-muted-foreground">
                    Dispatches non-blocking order alerts in the background.
                  </p>
                </div>
                <Switch
                  checked={form.enableTelegramAlerts}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, enableTelegramAlerts: checked })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  Bot Token
                  {form.hasTelegramBotToken && (
                    <span className="inline-flex items-center gap-1 text-xs text-green-600 font-normal">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Configured ({form.telegramBotTokenMasked})
                    </span>
                  )}
                </Label>
                <Input
                  type="password"
                  value={newTelegramToken}
                  onChange={(e) => setNewTelegramToken(e.target.value)}
                  placeholder="Enter new Bot Token to update (leave empty to keep current)"
                />
              </div>

              <div className="space-y-2">
                <Label>Admin Group / Chat ID</Label>
                <Input
                  value={form.telegramAdminGroupId || ""}
                  onChange={(e) =>
                    setForm({ ...form, telegramAdminGroupId: e.target.value })
                  }
                  placeholder="-100xxxxxxxxxx"
                />
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={handleTestTelegram}
                disabled={testingTg}
              >
                <Send className="mr-2 h-4 w-4" />
                {testingTg ? "Sending..." : "Send Test Alert"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pixel">
          <Card>
            <CardHeader>
              <CardTitle>Meta Pixel & Conversions API (CAPI)</CardTitle>
              <CardDescription>
                Changes invalidate the storefront settings cache immediately without rebuilding Next.js.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Label className="text-base">Enable Browser Meta Pixel</Label>
                  <p className="text-xs text-muted-foreground">
                    Tracks PageView, ViewContent, AddToCart, InitiateCheckout, and Purchase.
                  </p>
                </div>
                <Switch
                  checked={form.enableFacebookPixel}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, enableFacebookPixel: checked })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Facebook Pixel ID (Numeric)</Label>
                <Input
                  value={form.facebookPixelId || ""}
                  onChange={(e) =>
                    setForm({ ...form, facebookPixelId: e.target.value })
                  }
                  placeholder="e.g. 123456789012345"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Label className="text-base">Enable Server-Side Conversions API (CAPI)</Label>
                  <p className="text-xs text-muted-foreground">
                    Sends deduplicated Purchase events from backend using OrderNumber as eventID.
                  </p>
                </div>
                <Switch
                  checked={form.enableFacebookCapi}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, enableFacebookCapi: checked })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  CAPI Access Token
                  {form.hasFacebookCapiToken && (
                    <span className="inline-flex items-center gap-1 text-xs text-green-600 font-normal">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Configured ({form.facebookCapiTokenMasked})
                    </span>
                  )}
                </Label>
                <Input
                  type="password"
                  value={newCapiToken}
                  onChange={(e) => setNewCapiToken(e.target.value)}
                  placeholder="Enter new CAPI Access Token to update"
                />
              </div>

              <div className="space-y-2">
                <Label>Test Event Code (Optional)</Label>
                <Input
                  value={form.facebookTestEventCode || ""}
                  onChange={(e) =>
                    setForm({ ...form, facebookTestEventCode: e.target.value })
                  }
                  placeholder="TEST12345"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </form>
  );
}
