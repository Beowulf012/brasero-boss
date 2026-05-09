import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bike,
  Building2,
  CheckCircle2,
  ChefHat,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
  Heart,
  Lock,
  Map,
  MapPin,
  Megaphone,
  MessageCircle,
  Phone,
  Plus,
  Power,
  Printer,
  Receipt,
  Save,
  Search,
  Shield,
  Trash2,
  Unlock,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth, type AppRole } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { createStaffAccount, updateStaffAccess, resetStaffPassword, deleteStaffAccount } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRODUCTS, formatSoles } from "@/data/menu";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Panel Admin — TRES BRASEROS" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

const OWNER_EMAIL = "christopher.blas.palacios@gmail.com";
const STAFF_ROLES: AppRole[] = ["admin", "gerente", "cocina", "repartidor"];
const DEFAULT_IMG = PRODUCTS[0]?.image ?? "";

type OrderStatus =
  | "pendiente_aprobacion" | "aprobado" | "cocina" | "listo"
  | "asignado" | "camino" | "entregado" | "cancelado";

const STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente_aprobacion: "Pendiente aprobación",
  aprobado: "Aprobado",
  cocina: "En cocina",
  listo: "Listo para repartir",
  asignado: "Asignado",
  camino: "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
};
const STATUS_COLOR: Record<OrderStatus, string> = {
  pendiente_aprobacion: "bg-warning-soft border-warning-soft text-status-warning",
  aprobado: "bg-primary/15 border-primary/30 text-primary",
  cocina: "bg-secondary border-border text-foreground",
  listo: "bg-success-soft border-success-soft text-status-success",
  asignado: "bg-secondary border-border text-foreground",
  camino: "bg-secondary border-border text-foreground",
  entregado: "bg-success-soft border-success-soft text-status-success",
  cancelado: "bg-destructive/15 border-destructive/40 text-destructive",
};

type Store = { id: string; name: string; phone: string | null; address: string | null; city: string; country: string; currency: string; is_active: boolean; is_open: boolean; delivery_area: unknown };
type Category = { id: string; store_id: string | null; name: string; slug: string; description: string | null; sort_order: number; is_active: boolean };
type ProductRow = { id: string; store_id: string | null; category_id: string | null; name: string; description: string; price: number; image_url: string | null; kind: "single" | "combo"; is_available: boolean; is_burger_of_week: boolean; allergens: string[]; sort_order: number };
type ToppingRow = { id: string; store_id: string | null; name: string; price: number; is_active: boolean };
type CouponRow = { id: string; code: string; title: string; description: string | null; type: "porcentaje" | "monto" | "envio"; value: number; valid_until: string; apply_to_all_customers: boolean; max_uses: number | null; uses: number; is_active: boolean; is_favorite: boolean; min_order_count: number | null; store_ids: string[]; customer_id: string | null };
type StaffRow = { id: string; user_id: string | null; store_id: string | null; login_email: string | null; auth_login_enabled: boolean; employee_number: string; dni: string; full_name: string; phone: string; photo_url: string | null; role: AppRole; permissions: string[]; status: "activo" | "inactivo" | "suspendido"; can_take_orders: boolean };
type OrderItem = { id: string; product_name: string; quantity: number; unit_price: number; toppings: { name: string; price: number }[]; removed_ingredients: string[]; notes: string | null; line_total: number };
type OrderRow = {
  id: string; created_at: string; status: OrderStatus; payment: string;
  customer_id: string | null; customer_name: string; customer_phone: string; customer_email: string | null;
  delivery_address: string; delivery_code: string | null;
  store_id: string | null; assigned_rider_id: string | null;
  subtotal: number; delivery_fee: number; discount: number; total: number;
  approved_at: string | null; assigned_at: string | null; picked_up_at: string | null; delivered_at: string | null;
  notes: string | null;
  order_items: OrderItem[];
};
type CustomerRow = { id: string; full_name: string | null; email: string | null; phone: string | null; avatar_url: string | null; is_blocked: boolean; created_at: string };

type StaffArea = "administrativo" | "repartidor";
const AREA_LABEL: Record<StaffArea, string> = { administrativo: "Administrativo", repartidor: "Repartidor" };
const AREA_ROLES: Record<StaffArea, AppRole[]> = { administrativo: ["admin", "gerente", "cocina"], repartidor: ["repartidor"] };
const ROLE_AREA: Record<Exclude<AppRole, "cliente">, StaffArea> = { super_admin: "administrativo", admin: "administrativo", gerente: "administrativo", cocina: "administrativo", repartidor: "repartidor" };
const TAB_PERMISSIONS = [
  { key: "tab:pedidos", label: "Pedidos" }, { key: "tab:cocina", label: "Cocina" },
  { key: "tab:menu", label: "Menú" }, { key: "tab:clientes", label: "Clientes" },
  { key: "tab:sedes", label: "Sedes" }, { key: "tab:marketing", label: "Cupones" },
  { key: "tab:metricas", label: "Reportes" },
] as const;
const AREA_DEFAULT_PERMS: Record<StaffArea, string[]> = {
  administrativo: ["tab:pedidos", "tab:cocina", "tab:menu", "tab:clientes", "tab:marketing", "tab:metricas"],
  repartidor: ["tab:pedidos"],
};

function timeAgo(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "ahora"; if (m < 60) return `hace ${m} min`; return `hace ${Math.round(m / 60)} h`;
}
function slugify(v: string) { return v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60); }
function shortCode(id: string) { return id.slice(0, 8).toUpperCase(); }

function AdminPage() {
  const { loading, user, roles, hasRole } = useAuth();
  const [storeOpen, setStoreOpen] = useState(true);
  const [saturated, setSaturated] = useState(false);
  const [myPerms, setMyPerms] = useState<string[] | null>(null);
  const isSuperAdmin = hasRole("super_admin");

  useEffect(() => {
    if (!user || isSuperAdmin) { setMyPerms(null); return; }
    void supabase.from("staff_members").select("permissions").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      setMyPerms((data?.permissions as string[] | undefined) ?? []);
    });
  }, [user?.id, isSuperAdmin]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Cargando permisos…</div>;
  if (!user) return <Navigate to="/auth" />;
  if (!roles.some((r) => r !== "cliente")) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 text-center bg-background">
        <div className="max-w-sm">
          <Shield className="w-12 h-12 mx-auto text-primary mb-4" />
          <h1 className="font-display text-4xl mb-2">SIN ACCESO</h1>
          <p className="text-muted-foreground text-sm">Tu cuenta inició sesión pero no tiene permisos administrativos.</p>
        </div>
      </main>
    );
  }
  const can = (k: string) => isSuperAdmin || myPerms === null || myPerms.includes(k);

  return (
    <main className="min-h-screen bg-background pb-16">
      <div className="max-w-7xl mx-auto px-4 pt-6 sm:pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs tracking-[0.3em] text-primary font-bold mb-1">CONTROL ABSOLUTO</p>
            <h1 className="font-display text-4xl sm:text-6xl tracking-wider">ADMIN <span className="text-gold-gradient">TRES BRASEROS</span></h1>
            <p className="text-sm text-muted-foreground mt-1">{user.email} · {roles.join(" / ")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setStoreOpen((v) => !v)} className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold ${storeOpen ? "bg-success-soft border-success-soft text-status-success" : "bg-destructive/15 border-destructive/40 text-destructive"}`}><Power className="w-4 h-4" />{storeOpen ? "Tienda abierta" : "Tienda cerrada"}</button>
            <button onClick={() => setSaturated((v) => !v)} className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold ${saturated ? "bg-warning-soft border-warning-soft text-status-warning" : "bg-card border-border text-muted-foreground"}`}><AlertTriangle className="w-4 h-4" />{saturated ? "Saturación ON" : "Modo saturación"}</button>
          </div>
        </div>

        <Tabs defaultValue="pedidos" className="w-full">
          <TabsList className="bg-card border border-border h-auto p-1 flex-wrap">
            {can("tab:pedidos") && <TabTrigger value="pedidos" icon={<Bell className="w-4 h-4" />} label="Pedidos" />}
            {can("tab:cocina") && <TabTrigger value="cocina" icon={<ChefHat className="w-4 h-4" />} label="Cocina" />}
            {can("tab:menu") && <TabTrigger value="menu" icon={<UtensilsCrossed className="w-4 h-4" />} label="Menú" />}
            {can("tab:clientes") && <TabTrigger value="clientes" icon={<Users className="w-4 h-4" />} label="Clientes" />}
            {isSuperAdmin && <TabTrigger value="personal" icon={<Users className="w-4 h-4" />} label="Personal" />}
            {isSuperAdmin && <TabTrigger value="sedes" icon={<Building2 className="w-4 h-4" />} label="Sedes" />}
            {can("tab:marketing") && <TabTrigger value="marketing" icon={<Megaphone className="w-4 h-4" />} label="Cupones" />}
            {can("tab:metricas") && <TabTrigger value="metricas" icon={<FileSpreadsheet className="w-4 h-4" />} label="Reportes" />}
          </TabsList>

          <TabsContent value="pedidos" className="mt-6"><OrdersAdmin isSuperAdmin={isSuperAdmin} userId={user.id} /></TabsContent>
          <TabsContent value="cocina" className="mt-6"><KitchenAdmin /></TabsContent>
          <TabsContent value="menu" className="mt-6"><MenuAdmin /></TabsContent>
          <TabsContent value="clientes" className="mt-6"><CustomersAdmin /></TabsContent>
          <TabsContent value="personal" className="mt-6"><StaffAdmin ownerEmail={OWNER_EMAIL} /></TabsContent>
          <TabsContent value="sedes" className="mt-6"><StoresAdmin /></TabsContent>
          <TabsContent value="marketing" className="mt-6"><CouponsAdmin userId={user.id} /></TabsContent>
          <TabsContent value="metricas" className="mt-6"><ReportsPanel /></TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function TabTrigger({ value, icon, label }: { value: string; icon: ReactNode; label: string }) {
  return (
    <TabsTrigger value={value} className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2">
      {icon}<span className="hidden sm:inline">{label}</span>
    </TabsTrigger>
  );
}

// ============ PEDIDOS ============
function useRealtimeOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) toast.error(error.message);
    setOrders((data ?? []) as unknown as OrderRow[]);
    setLoading(false);
  }, []);
  useEffect(() => {
    void reload();
    const ch = supabase.channel("admin-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => void reload())
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => void reload())
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [reload]);
  return { orders, loading, reload };
}

function OrdersAdmin({ isSuperAdmin, userId }: { isSuperAdmin: boolean; userId: string }) {
  const { orders, loading } = useRealtimeOrders();
  const [riders, setRiders] = useState<StaffRow[]>([]);
  useEffect(() => {
    void supabase.from("staff_members").select("*").eq("role", "repartidor").eq("status", "activo").then(({ data }) => setRiders((data ?? []) as StaffRow[]));
  }, []);
  const active = orders.filter((o) => o.status !== "entregado" && o.status !== "cancelado");

  async function setStatus(id: string, status: OrderStatus, extra: Record<string, unknown> = {}) {
    const { error } = await supabase.from("orders").update({ status, ...extra }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(STATUS_LABEL[status]);
  }
  async function approve(o: OrderRow) { await setStatus(o.id, "aprobado", { approved_at: new Date().toISOString(), approved_by: userId }); }
  async function reject(o: OrderRow) { await setStatus(o.id, "cancelado"); }
  async function assignRider(o: OrderRow, riderUserId: string) {
    const { error } = await supabase.from("orders").update({ assigned_rider_id: riderUserId, assigned_at: new Date().toISOString(), status: o.status === "listo" ? "en_camino" : o.status }).eq("id", o.id);
    if (error) return toast.error(error.message);
    toast.success("Repartidor asignado");
  }

  if (loading) return <PanelShell title="Cargando pedidos" desc="Los pedidos en vivo aparecerán aquí." />;
  if (active.length === 0) return <PanelShell title="No hay pedidos activos" desc="Los nuevos pedidos aparecen automáticamente al ser confirmados por clientes." />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {active.map((o) => (
        <OrderCard key={o.id} order={o} riders={riders} isSuperAdmin={isSuperAdmin} onApprove={() => approve(o)} onReject={() => reject(o)} onAssignRider={(r) => assignRider(o, r)} onAdvance={(s) => setStatus(o.id, s)} />
      ))}
    </div>
  );
}

function OrderCard({ order, riders, isSuperAdmin, onApprove, onReject, onAssignRider, onAdvance }: {
  order: OrderRow; riders: StaffRow[]; isSuperAdmin: boolean;
  onApprove: () => void; onReject: () => void; onAssignRider: (riderUserId: string) => void; onAdvance: (s: OrderStatus) => void;
}) {
  const wa = `https://wa.me/${order.customer_phone.replace(/\D/g, "")}`;
  const encodedAddress = encodeURIComponent(order.delivery_address);
  const printOrder = () => {
    const html = `<html><head><title>${shortCode(order.id)}</title><style>body{font-family:monospace;width:72mm;padding:8px;color:#000}h1{font-size:18px;margin:0 0 8px}.line{border-top:1px dashed #000;margin:8px 0}li{margin:4px 0}.total{font-size:18px;font-weight:bold}</style></head><body><h1>TRES BRASEROS</h1><strong>${shortCode(order.id)}</strong><p>${order.customer_name}<br>${order.customer_phone}<br>${order.delivery_address}</p><div class="line"></div><ul>${order.order_items.map((it) => `<li>${it.quantity}x ${it.product_name}${it.notes ? ` - ${it.notes}` : ""}</li>`).join("")}</ul><div class="line"></div><p class="total">TOTAL ${formatSoles(Number(order.total))}</p><script>window.print();</script></body></html>`;
    const w = window.open("", "pedido-termico", "width=380,height=700");
    if (!w) return toast.error("Permite ventanas emergentes para imprimir.");
    w.document.write(html); w.document.close();
  };
  const rider = riders.find((r) => r.user_id === order.assigned_rider_id);

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="font-display text-xl tracking-wide">#{shortCode(order.id)}</CardTitle>
            <CardDescription className="flex items-center gap-1 mt-1"><Clock className="w-3 h-3" />{timeAgo(order.created_at)}</CardDescription>
          </div>
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border ${STATUS_COLOR[order.status]}`}>{STATUS_LABEL[order.status]}</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <p className="font-semibold">{order.customer_name}</p>
          <p className="text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" />{order.delivery_address}</p>
          <p className="text-xs text-muted-foreground">{order.customer_phone}{order.customer_email ? ` · ${order.customer_email}` : ""}</p>
        </div>
        <ul className="border-t border-border pt-2 space-y-1">
          {order.order_items.map((it) => (
            <li key={it.id} className="flex justify-between">
              <span>{it.quantity}× {it.product_name}{it.notes && <em className="text-muted-foreground"> — {it.notes}</em>}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between items-center border-t border-border pt-2">
          <span className="text-xs text-muted-foreground capitalize">Pago: {order.payment}</span>
          <span className="font-display text-lg text-gold-gradient">{formatSoles(Number(order.total))}</span>
        </div>

        {isSuperAdmin && riders.length > 0 && (
          <div className="border-t border-border pt-2">
            <Label className="text-xs">Asignar repartidor {rider ? `· actual: ${rider.full_name}` : ""}</Label>
            <Select value={order.assigned_rider_id ?? ""} onValueChange={(v) => onAssignRider(v)}>
              <SelectTrigger><SelectValue placeholder="Seleccionar repartidor" /></SelectTrigger>
              <SelectContent>{riders.map((r) => <SelectItem key={r.id} value={r.user_id ?? r.id}>{r.full_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
          <Button asChild variant="secondary" size="sm"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="w-4 h-4" />WhatsApp</a></Button>
          <Button asChild variant="secondary" size="sm"><a href={`tel:${order.customer_phone}`}><Phone className="w-4 h-4" />Llamar</a></Button>
          <Button asChild variant="secondary" size="sm"><a href={`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`} target="_blank" rel="noreferrer"><Map className="w-4 h-4" />Maps</a></Button>
          <Button size="sm" variant="outline" onClick={printOrder}><Printer className="w-4 h-4" />Imprimir</Button>

          {order.status === "pendiente_aprobacion" && (
            <>
              <Button size="sm" onClick={onApprove}><CheckCircle2 className="w-4 h-4" />Aprobar e imprimir</Button>
              <Button size="sm" variant="destructive" onClick={onReject}><X className="w-4 h-4" />Rechazar</Button>
            </>
          )}
          {order.status === "aprobado" && <Button size="sm" onClick={() => onAdvance("en_cocina")}><ChefHat className="w-4 h-4" />A cocina</Button>}
          {order.status === "en_cocina" && <Button size="sm" onClick={() => onAdvance("listo")}><CheckCircle2 className="w-4 h-4" />Marcar listo</Button>}
          {order.status === "listo" && <Button size="sm" onClick={() => onAdvance("en_camino")}><Bike className="w-4 h-4" />En camino</Button>}
          {order.status !== "cancelado" && order.status !== "entregado" && (
            <Button size="sm" variant="destructive" onClick={onReject}><X className="w-4 h-4" />Cancelar</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ============ COCINA ============
function KitchenAdmin() {
  const { orders } = useRealtimeOrders();
  const cols: { key: OrderStatus; title: string }[] = [
    { key: "aprobado", title: "Aprobados (entrar a cocina)" },
    { key: "en_cocina", title: "En cocina" },
    { key: "listo", title: "Listos para repartir" },
  ];
  async function move(id: string, status: OrderStatus) {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cols.map((c) => {
        const list = orders.filter((o) => o.status === c.key);
        return (
          <div key={c.key} className="bg-card border border-border rounded-xl p-3 min-h-[300px]">
            <h3 className="font-display tracking-wider text-lg mb-3">{c.title} <span className="text-muted-foreground text-sm">({list.length})</span></h3>
            <div className="space-y-2">
              {list.map((o) => {
                const next: OrderStatus = c.key === "aprobado" ? "en_cocina" : c.key === "en_cocina" ? "listo" : "en_camino";
                return (
                  <button key={o.id} onClick={() => move(o.id, next)} className="w-full text-left bg-background border border-border rounded-lg p-3 hover:border-primary">
                    <div className="flex justify-between items-center mb-2"><span className="font-display">#{shortCode(o.id)}</span><span className="text-xs text-muted-foreground">{timeAgo(o.created_at)}</span></div>
                    <ul className="text-sm space-y-0.5">{o.order_items.map((it) => <li key={it.id}><span className="text-primary font-bold">{it.quantity}×</span> {it.product_name}</li>)}</ul>
                  </button>
                );
              })}
              {list.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">Vacío</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============ MENÚ (sin cambios funcionales) ============
function MenuAdmin() {
  const [stores, setStores] = useState<Store[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [toppings, setToppings] = useState<ToppingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [productForm, setProductForm] = useState({ name: "", description: "", price: "", image_url: "", category_id: "", kind: "single", is_burger_of_week: false });
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "" });
  const [toppingForm, setToppingForm] = useState({ name: "", price: "" });
  const storeId = stores[0]?.id ?? null;
  useEffect(() => { void loadMenu(); }, []);
  async function loadMenu() {
    setLoading(true);
    const [s, c, p, t] = await Promise.all([
      supabase.from("stores").select("*").order("created_at"),
      supabase.from("menu_categories").select("*").order("sort_order"),
      supabase.from("products").select("*").order("sort_order"),
      supabase.from("toppings").select("*").order("name"),
    ]);
    setStores((s.data ?? []) as Store[]); setCategories((c.data ?? []) as Category[]);
    setProducts((p.data ?? []) as ProductRow[]); setToppings((t.data ?? []) as ToppingRow[]);
    setLoading(false);
  }
  async function saveCategory() {
    const name = categoryForm.name.trim();
    if (!name || !storeId) return toast.error("Escribe categoría y verifica sede.");
    const { error } = await supabase.from("menu_categories").insert({ store_id: storeId, name, slug: slugify(name), description: categoryForm.description.trim() || null, sort_order: categories.length + 1 });
    if (error) return toast.error(error.message); toast.success("Categoría guardada"); setCategoryForm({ name: "", description: "" }); await loadMenu();
  }
  async function saveTopping() {
    const name = toppingForm.name.trim(); const price = Number(toppingForm.price);
    if (!name || Number.isNaN(price) || !storeId) return toast.error("Completa topping y precio.");
    const { error } = await supabase.from("toppings").insert({ store_id: storeId, name, price });
    if (error) return toast.error(error.message); toast.success("Topping guardado"); setToppingForm({ name: "", price: "" }); await loadMenu();
  }
  async function saveProduct() {
    const name = productForm.name.trim(); const price = Number(productForm.price);
    if (!name || Number.isNaN(price) || !storeId) return toast.error("Completa nombre, precio y sede.");
    if (productForm.is_burger_of_week) await supabase.from("products").update({ is_burger_of_week: false }).eq("store_id", storeId);
    const { error } = await supabase.from("products").insert({ store_id: storeId, category_id: productForm.category_id || null, name, description: productForm.description.trim(), price, image_url: productForm.image_url.trim() || null, kind: productForm.kind as "single" | "combo", is_burger_of_week: productForm.is_burger_of_week, sort_order: products.length + 1 });
    if (error) return toast.error(error.message); toast.success("Producto guardado");
    setProductForm({ name: "", description: "", price: "", image_url: "", category_id: "", kind: "single", is_burger_of_week: false }); await loadMenu();
  }
  async function toggleProduct(p: ProductRow) { const { error } = await supabase.from("products").update({ is_available: !p.is_available }).eq("id", p.id); if (error) return toast.error(error.message); await loadMenu(); }
  async function deleteProduct(p: ProductRow) { if (!window.confirm(`¿Eliminar ${p.name}?`)) return; const { error } = await supabase.from("products").delete().eq("id", p.id); if (error) return toast.error(error.message); await loadMenu(); }
  async function setWeek(p: ProductRow) {
    if (!storeId) return; await supabase.from("products").update({ is_burger_of_week: false }).eq("store_id", storeId);
    const { error } = await supabase.from("products").update({ is_burger_of_week: true, is_available: true }).eq("id", p.id);
    if (error) return toast.error(error.message); toast.success("Burger de la semana actualizada"); await loadMenu();
  }
  if (loading) return <PanelShell title="Menú editable" desc="Cargando…" />;
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-4">
      <div className="space-y-4">
        <Card className="bg-card border-border"><CardHeader><CardTitle className="font-display tracking-wider">Nuevo producto / combo</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Nombre" value={productForm.name} onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))} />
            <Textarea placeholder="Ingredientes y descripción" value={productForm.description} onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" min="0" step="0.1" placeholder="Precio S/" value={productForm.price} onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))} />
              <Select value={productForm.kind} onValueChange={(v) => setProductForm((f) => ({ ...f, kind: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="single">Producto</SelectItem><SelectItem value="combo">Combo</SelectItem></SelectContent></Select>
            </div>
            <Input placeholder="URL imagen" value={productForm.image_url} onChange={(e) => setProductForm((f) => ({ ...f, image_url: e.target.value }))} />
            <Select value={productForm.category_id} onValueChange={(v) => setProductForm((f) => ({ ...f, category_id: v }))}><SelectTrigger><SelectValue placeholder="Categoría" /></SelectTrigger><SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
            <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={productForm.is_burger_of_week} onChange={(e) => setProductForm((f) => ({ ...f, is_burger_of_week: e.target.checked }))} className="accent-primary" />Burger de la semana</label>
            <Button onClick={saveProduct} className="w-full"><Save className="w-4 h-4" />Guardar producto</Button>
          </CardContent></Card>
        <Card className="bg-card border-border"><CardHeader><CardTitle className="font-display tracking-wider">Categorías y toppings</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-[1fr_auto] gap-2"><Input placeholder="Nueva categoría" value={categoryForm.name} onChange={(e) => setCategoryForm((f) => ({ ...f, name: e.target.value }))} /><Button onClick={saveCategory} size="icon"><Plus className="w-4 h-4" /></Button></div>
            <Input placeholder="Descripción" value={categoryForm.description} onChange={(e) => setCategoryForm((f) => ({ ...f, description: e.target.value }))} />
            <div className="grid grid-cols-[1fr_110px_auto] gap-2"><Input placeholder="Topping" value={toppingForm.name} onChange={(e) => setToppingForm((f) => ({ ...f, name: e.target.value }))} /><Input type="number" placeholder="S/" value={toppingForm.price} onChange={(e) => setToppingForm((f) => ({ ...f, price: e.target.value }))} /><Button onClick={saveTopping} size="icon"><Plus className="w-4 h-4" /></Button></div>
          </CardContent></Card>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {products.map((p) => (
            <Card key={p.id} className="bg-card border-border overflow-hidden">
              <div className="aspect-[16/9] bg-secondary overflow-hidden"><img src={p.image_url || DEFAULT_IMG} alt={p.name} className="w-full h-full object-cover" /></div>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3"><div><h4 className="font-display text-2xl tracking-wide">{p.name}</h4><p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p></div><span className="font-display text-xl text-gold-gradient">{formatSoles(Number(p.price))}</span></div>
                <div className="flex flex-wrap gap-2">{p.is_burger_of_week && <span className="text-[10px] bg-primary text-primary-foreground rounded-full px-2 py-1 font-bold">SEMANA</span>}<span className="text-[10px] bg-secondary text-muted-foreground rounded-full px-2 py-1 font-bold">{p.kind === "combo" ? "COMBO" : "PRODUCTO"}</span></div>
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="secondary" size="sm" onClick={() => toggleProduct(p)}>{p.is_available ? "Pausar" : "Activar"}</Button>
                  <Button variant="outline" size="sm" onClick={() => setWeek(p)}><Flame className="w-4 h-4" />Semana</Button>
                  <Button variant="destructive" size="sm" onClick={() => deleteProduct(p)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {products.length === 0 && <PanelShell title="Sin productos" desc="Añade el primer producto desde el formulario." />}
        </div>
      </div>
    </div>
  );
}

// ============ CLIENTES ============
function CustomersAdmin() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [addresses, setAddresses] = useState<Array<{ id: string; label: string; address: string; reference: string | null; is_default: boolean }>>([]);
  const [orderCount, setOrderCount] = useState<number>(0);

  const reload = useCallback(async () => {
    const { data } = await supabase.from("profiles").select("id, full_name, email, phone, avatar_url, is_blocked, created_at").order("created_at", { ascending: false }).limit(500);
    setCustomers((data ?? []) as CustomerRow[]);
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return customers;
    return customers.filter((c) => (c.full_name ?? "").toLowerCase().includes(s) || (c.email ?? "").toLowerCase().includes(s) || (c.phone ?? "").includes(s));
  }, [customers, q]);

  async function open(c: CustomerRow) {
    setSelected(c);
    const [a, o] = await Promise.all([
      supabase.from("customer_addresses").select("id,label,address,reference,is_default").eq("user_id", c.id),
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("customer_id", c.id),
    ]);
    setAddresses((a.data ?? []) as typeof addresses);
    setOrderCount(o.count ?? 0);
  }
  async function toggleBlock(c: CustomerRow) {
    const { error } = await supabase.from("profiles").update({ is_blocked: !c.is_blocked }).eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success(!c.is_blocked ? "Cliente bloqueado" : "Cliente desbloqueado");
    await reload();
    if (selected?.id === c.id) setSelected({ ...c, is_blocked: !c.is_blocked });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4">
      <Card className="bg-card border-border">
        <CardHeader><CardTitle className="font-display tracking-wider">Clientes</CardTitle><CardDescription>Busca por nombre, móvil, DNI o email.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <div className="relative"><Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="divide-y divide-border max-h-[600px] overflow-auto">
            {filtered.map((c) => (
              <button key={c.id} onClick={() => open(c)} className={`w-full text-left py-3 px-2 hover:bg-secondary ${selected?.id === c.id ? "bg-secondary" : ""}`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-secondary overflow-hidden flex items-center justify-center font-display">{c.avatar_url ? <img src={c.avatar_url} alt="" className="w-full h-full object-cover" /> : (c.full_name?.[0] ?? "?")}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{c.full_name || "Sin nombre"} {c.is_blocked && <span className="text-[10px] bg-destructive/20 text-destructive px-2 py-0.5 rounded-full">BLOQUEADO</span>}</p>
                    <p className="text-xs text-muted-foreground truncate">{c.phone ?? "—"} · {c.email ?? "—"}</p>
                  </div>
                </div>
              </button>
            ))}
            {filtered.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">Sin clientes</p>}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-card border-border">
        <CardHeader><CardTitle className="font-display tracking-wider">Detalle</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {!selected && <p className="text-muted-foreground text-xs">Selecciona un cliente para ver direcciones y bloquear acceso.</p>}
          {selected && (
            <>
              <p className="font-semibold text-base">{selected.full_name || "Sin nombre"}</p>
              <p className="text-xs text-muted-foreground">{selected.email} · {selected.phone}</p>
              <p className="text-xs text-muted-foreground">Pedidos totales: <strong>{orderCount}</strong></p>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Direcciones guardadas</p>
                {addresses.length === 0 && <p className="text-xs text-muted-foreground">Sin direcciones registradas.</p>}
                <ul className="space-y-1">{addresses.map((a) => <li key={a.id} className="border border-border rounded-lg p-2"><strong>{a.label}</strong> {a.is_default && <span className="text-[10px] bg-primary text-primary-foreground rounded-full px-2">Principal</span>}<p className="text-xs text-muted-foreground">{a.address}{a.reference ? ` · ${a.reference}` : ""}</p></li>)}</ul>
              </div>
              <Button variant={selected.is_blocked ? "secondary" : "destructive"} size="sm" className="w-full" onClick={() => toggleBlock(selected)}>
                {selected.is_blocked ? <><Unlock className="w-4 h-4" />Desbloquear cliente</> : <><Lock className="w-4 h-4" />Bloquear cliente</>}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============ CUPONES AVANZADOS ============
function CouponsAdmin({ userId }: { userId: string }) {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [form, setForm] = useState({
    code: "", title: "", description: "", type: "porcentaje", value: "",
    valid_until: "", max_uses: "",
    apply_to_all_customers: true, min_order_count: "",
    store_ids: [] as string[], customer_id: "",
  });
  useEffect(() => { void load(); }, []);
  async function load() {
    const [c, s] = await Promise.all([
      supabase.from("coupons").select("*").order("is_favorite", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("stores").select("id, name, phone, address, city, country, currency, is_active, is_open, delivery_area"),
    ]);
    setCoupons((c.data ?? []) as CouponRow[]);
    setStores((s.data ?? []) as Store[]);
  }
  async function save() {
    if (!form.code.trim() || !form.title.trim() || !form.valid_until) return toast.error("Completa código, título y fecha límite.");
    const { error } = await supabase.from("coupons").insert({
      code: form.code.trim().toUpperCase(), title: form.title.trim(),
      description: form.description.trim() || null, type: form.type as CouponRow["type"],
      value: Number(form.value) || 0, valid_until: new Date(form.valid_until).toISOString(),
      apply_to_all_customers: form.apply_to_all_customers,
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      min_order_count: form.min_order_count ? Number(form.min_order_count) : null,
      store_ids: form.store_ids,
      customer_id: form.customer_id || null,
      created_by: userId,
    });
    if (error) return toast.error(error.message);
    toast.success("Cupón creado");
    setForm({ code: "", title: "", description: "", type: "porcentaje", value: "", valid_until: "", max_uses: "", apply_to_all_customers: true, min_order_count: "", store_ids: [], customer_id: "" });
    await load();
  }
  async function toggle(c: CouponRow, patch: Partial<CouponRow>) {
    const { error } = await supabase.from("coupons").update(patch).eq("id", c.id);
    if (error) return toast.error(error.message); await load();
  }
  async function reactivate(c: CouponRow) {
    const days = Number(window.prompt("¿Cuántos días de validez?", "7") ?? "0");
    if (!days) return;
    const validUntil = new Date(Date.now() + days * 86400000).toISOString();
    await toggle(c, { is_active: true, valid_until: validUntil });
    toast.success("Cupón reactivado");
  }
  async function remove(c: CouponRow) {
    if (!window.confirm(`¿Eliminar cupón ${c.code}?`)) return;
    const { error } = await supabase.from("coupons").delete().eq("id", c.id);
    if (error) return toast.error(error.message); await load();
  }
  function toggleStore(id: string) {
    setForm((f) => ({ ...f, store_ids: f.store_ids.includes(id) ? f.store_ids.filter((x) => x !== id) : [...f.store_ids, id] }));
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-4">
      <Card className="bg-card border-border">
        <CardHeader><CardTitle className="font-display tracking-wider">Nuevo cupón</CardTitle><CardDescription>Segmentación por sede, cliente y mínimo de pedidos.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder="Código: BRASA10" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
          <Input placeholder="Título visible" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          <Textarea placeholder="Descripción" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          <div className="grid grid-cols-2 gap-2">
            <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="porcentaje">%</SelectItem><SelectItem value="monto">S/</SelectItem><SelectItem value="envio">Envío</SelectItem></SelectContent></Select>
            <Input type="number" placeholder="Valor" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} />
          </div>
          <Label>Fecha límite</Label>
          <Input type="datetime-local" value={form.valid_until} onChange={(e) => setForm((f) => ({ ...f, valid_until: e.target.value }))} />
          <div className="grid grid-cols-2 gap-2">
            <Input type="number" placeholder="Máx. usos" value={form.max_uses} onChange={(e) => setForm((f) => ({ ...f, max_uses: e.target.value }))} />
            <Input type="number" placeholder="Mín. pedidos del cliente" value={form.min_order_count} onChange={(e) => setForm((f) => ({ ...f, min_order_count: e.target.value }))} />
          </div>
          <div className="border border-border rounded-lg p-2">
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Sedes (vacío = todas)</p>
            <div className="flex flex-wrap gap-1">
              {stores.map((s) => (
                <button key={s.id} type="button" onClick={() => toggleStore(s.id)} className={`px-2 py-1 rounded-full text-xs border ${form.store_ids.includes(s.id) ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>{s.name}</button>
              ))}
            </div>
          </div>
          <Input placeholder="ID cliente específico (opcional)" value={form.customer_id} onChange={(e) => setForm((f) => ({ ...f, customer_id: e.target.value }))} />
          <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={form.apply_to_all_customers} onChange={(e) => setForm((f) => ({ ...f, apply_to_all_customers: e.target.checked }))} className="accent-primary" />Aplicar a todos los clientes</label>
          <Button onClick={save} className="w-full"><Save className="w-4 h-4" />Guardar cupón</Button>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {coupons.map((c) => (
          <Card key={c.id} className={`bg-card border-border ${!c.is_active ? "opacity-60" : ""}`}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono font-bold text-primary">{c.code}</div>
                  <h4 className="font-semibold">{c.title}</h4>
                  <p className="text-xs text-muted-foreground">Vence: {new Date(c.valid_until).toLocaleString("es-PE")}</p>
                </div>
                <button onClick={() => toggle(c, { is_favorite: !c.is_favorite })} aria-label="Favorito" className={`p-1 rounded-full ${c.is_favorite ? "text-primary" : "text-muted-foreground"}`}><Heart className="w-4 h-4" fill={c.is_favorite ? "currentColor" : "none"} /></button>
              </div>
              <p className="text-sm">{c.type === "porcentaje" ? `${c.value}%` : c.type === "monto" ? formatSoles(Number(c.value)) : "Envío gratis"} · {c.uses}{c.max_uses ? `/${c.max_uses}` : ""} usos</p>
              <p className="text-[10px] text-muted-foreground">{c.apply_to_all_customers ? "Todos los clientes" : c.customer_id ? "Cliente específico" : "Segmentado"}{c.min_order_count ? ` · ≥${c.min_order_count} pedidos` : ""}{c.store_ids.length > 0 ? ` · ${c.store_ids.length} sede(s)` : " · Todas las sedes"}</p>
              <div className="grid grid-cols-3 gap-2 pt-2">
                <Button variant="secondary" size="sm" onClick={() => toggle(c, { is_active: !c.is_active })}>{c.is_active ? "Pausar" : "Activar"}</Button>
                <Button variant="outline" size="sm" onClick={() => reactivate(c)}>Reactivar</Button>
                <Button variant="destructive" size="sm" onClick={() => remove(c)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {coupons.length === 0 && <PanelShell title="Sin cupones" desc="Crea el primero o márcalo como favorito para reactivarlo después." />}
      </div>
    </div>
  );
}

// ============ PERSONAL ============
function StaffAdmin({ ownerEmail }: { ownerEmail: string }) {
  const [stores, setStores] = useState<Store[]>([]);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const createStaff = useServerFn(createStaffAccount);
  const updateStaff = useServerFn(updateStaffAccess);
  const resetPwd = useServerFn(resetStaffPassword);
  const removeStaff = useServerFn(deleteStaffAccount);
  const [saving, setSaving] = useState(false);
  const [area, setArea] = useState<StaffArea>("repartidor");
  const [form, setForm] = useState({
    full_name: "", dni: "", phone: "", employee_number: "", photo_url: "",
    login_email: "", password: "", role: "repartidor" as AppRole, store_id: "",
    can_take_orders: true, permissions: AREA_DEFAULT_PERMS.repartidor,
  });
  useEffect(() => { void loadStaff(); }, []);
  function selectArea(next: StaffArea) {
    setArea(next);
    const role = AREA_ROLES[next][0];
    setForm((f) => ({ ...f, role, permissions: AREA_DEFAULT_PERMS[next], can_take_orders: true }));
  }
  function togglePerm(key: string) {
    setForm((f) => ({ ...f, permissions: f.permissions.includes(key) ? f.permissions.filter((p) => p !== key) : [...f.permissions, key] }));
  }
  async function loadStaff() {
    const [s, st] = await Promise.all([
      supabase.from("stores").select("*").order("created_at"),
      supabase.from("staff_members").select("*").neq("role", "cliente").order("created_at", { ascending: false }),
    ]);
    setStores((s.data ?? []) as Store[]);
    setStaff((st.data ?? []) as StaffRow[]);
    if (!form.store_id && s.data?.[0]?.id) setForm((f) => ({ ...f, store_id: s.data[0].id }));
  }
  async function saveStaff() {
    if (!form.full_name.trim() || !form.dni.trim() || !form.phone.trim() || !form.employee_number.trim() || !form.login_email.trim() || !form.password) return toast.error("Completa todos los campos.");
    setSaving(true);
    try { await createStaff({ data: { ...form } }); toast.success("Personal registrado"); setForm((f) => ({ ...f, full_name: "", dni: "", phone: "", employee_number: "", photo_url: "", login_email: "", password: "" })); await loadStaff(); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Error"); }
    finally { setSaving(false); }
  }
  async function updateAccess(s: StaffRow, patch: Partial<Pick<StaffRow, "role" | "status" | "permissions" | "can_take_orders">>) {
    const next = { ...s, ...patch };
    try { await updateStaff({ data: { id: next.id, user_id: next.user_id, role: next.role, status: next.status, permissions: next.permissions, can_take_orders: next.can_take_orders } }); toast.success("Actualizado"); await loadStaff(); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Error"); }
  }
  async function changePassword(s: StaffRow) {
    if (!s.user_id) return; const pwd = window.prompt(`Nueva clave para ${s.full_name} (mín. 8)`); if (!pwd || pwd.length < 8) return toast.error("Mín. 8 caracteres");
    try { await resetPwd({ data: { user_id: s.user_id, password: pwd } }); toast.success("Clave actualizada"); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Error"); }
  }
  async function removeMember(s: StaffRow) {
    if (s.login_email?.toLowerCase() === ownerEmail) return toast.error("No se puede eliminar al dueño.");
    if (!window.confirm(`¿Eliminar a ${s.full_name}?`)) return;
    try { await removeStaff({ data: { id: s.id, user_id: s.user_id } }); toast.success("Eliminado"); await loadStaff(); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Error"); }
  }
  const allPerms = useMemo(() => TAB_PERMISSIONS.map((t) => ({ key: t.key, label: `Pestaña ${t.label}` })), []);
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[460px_1fr] gap-4">
      <Card className="bg-card border-border">
        <CardHeader><CardTitle className="font-display tracking-wider">Nuevo personal</CardTitle><CardDescription>Solo Administrativo o Repartidor. Los clientes se gestionan en la pestaña Clientes.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(AREA_LABEL) as StaffArea[]).map((a) => (
              <button key={a} type="button" onClick={() => selectArea(a)} className={`px-3 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider ${area === a ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground"}`}>{AREA_LABEL[a]}</button>
            ))}
          </div>
          <Input placeholder="Nombre completo" value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} />
          <div className="grid grid-cols-2 gap-2"><Input placeholder="DNI" value={form.dni} onChange={(e) => setForm((f) => ({ ...f, dni: e.target.value }))} /><Input placeholder="Móvil" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-2"><Input placeholder="N° trabajador" value={form.employee_number} onChange={(e) => setForm((f) => ({ ...f, employee_number: e.target.value }))} /><Input placeholder="URL foto" value={form.photo_url} onChange={(e) => setForm((f) => ({ ...f, photo_url: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-2"><Input type="email" placeholder="Email único" value={form.login_email} onChange={(e) => setForm((f) => ({ ...f, login_email: e.target.value }))} /><Input type="password" placeholder="Clave única" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-2">
            <Select value={form.role} onValueChange={(v) => setForm((f) => ({ ...f, role: v as AppRole }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{AREA_ROLES[area].map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
            <Select value={form.store_id} onValueChange={(v) => setForm((f) => ({ ...f, store_id: v }))}><SelectTrigger><SelectValue placeholder="Sede" /></SelectTrigger><SelectContent>{stores.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="border border-border rounded-lg p-3 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Permisos</p>
            <div className="grid grid-cols-2 gap-1">{allPerms.map((p) => <label key={p.key} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.permissions.includes(p.key)} onChange={() => togglePerm(p.key)} className="accent-primary" />{p.label}</label>)}</div>
          </div>
          <Button onClick={saveStaff} disabled={saving} className="w-full"><Save className="w-4 h-4" />{saving ? "Guardando…" : "Guardar"}</Button>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {staff.map((s) => <StaffCard key={s.id} staff={s} allPerms={allPerms} onUpdate={updateAccess} onResetPassword={changePassword} onDelete={removeMember} />)}
        {staff.length === 0 && <PanelShell title="Aún no hay personal" desc="Añade administradores y repartidores." />}
      </div>
    </div>
  );
}

function StaffCard({ staff, allPerms, onUpdate, onResetPassword, onDelete }: {
  staff: StaffRow; allPerms: { key: string; label: string }[];
  onUpdate: (s: StaffRow, patch: Partial<Pick<StaffRow, "role" | "status" | "permissions" | "can_take_orders">>) => void;
  onResetPassword: (s: StaffRow) => void; onDelete: (s: StaffRow) => void;
}) {
  const [open, setOpen] = useState(false);
  const wa = `https://wa.me/${staff.phone.replace(/\D/g, "")}`;
  const area = ROLE_AREA[staff.role as Exclude<AppRole, "cliente">] ?? "administrativo";
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4 space-y-3">
        <div className="flex gap-3">
          <div className="w-16 h-16 rounded-full bg-secondary overflow-hidden flex items-center justify-center font-display text-2xl shrink-0">{staff.photo_url ? <img src={staff.photo_url} alt="" className="w-full h-full object-cover" /> : staff.full_name[0]}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap"><h4 className="font-semibold truncate">{staff.full_name}</h4><span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full">{staff.role}</span><span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full">{AREA_LABEL[area]}</span></div>
            <p className="text-xs text-muted-foreground">DNI {staff.dni} · N° {staff.employee_number}</p>
            <p className="text-xs text-muted-foreground truncate">{staff.login_email} · {staff.status}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select value={staff.role} onValueChange={(v) => onUpdate(staff, { role: v as AppRole })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STAFF_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
          <Select value={staff.status} onValueChange={(v) => onUpdate(staff, { status: v as StaffRow["status"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="activo">Activo</SelectItem><SelectItem value="inactivo">Inactivo</SelectItem><SelectItem value="suspendido">Suspendido</SelectItem></SelectContent></Select>
        </div>
        <Button variant="outline" size="sm" onClick={() => setOpen((v) => !v)} className="w-full">{open ? "Ocultar permisos" : `Permisos (${staff.permissions.length})`}</Button>
        {open && <div className="border border-border rounded-lg p-3 grid grid-cols-2 gap-1">{allPerms.map((p) => <label key={p.key} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={staff.permissions.includes(p.key)} onChange={() => onUpdate(staff, { permissions: staff.permissions.includes(p.key) ? staff.permissions.filter((x) => x !== p.key) : [...staff.permissions, p.key] })} className="accent-primary" />{p.label}</label>)}</div>}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Button asChild variant="secondary" size="sm"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="w-4 h-4" />WA</a></Button>
          <Button asChild variant="secondary" size="sm"><a href={`tel:${staff.phone}`}><Phone className="w-4 h-4" />Llamar</a></Button>
          <Button variant="outline" size="sm" onClick={() => onResetPassword(staff)}><Shield className="w-4 h-4" />Clave</Button>
          <Button variant="destructive" size="sm" onClick={() => onDelete(staff)}><Trash2 className="w-4 h-4" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ============ SEDES ============
function StoresAdmin() {
  const [stores, setStores] = useState<Store[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "Lima", delivery_area: "" });
  useEffect(() => { void load(); }, []);
  async function load() { const { data } = await supabase.from("stores").select("*").order("created_at"); setStores((data ?? []) as Store[]); }
  async function save() {
    if (!form.name.trim()) return toast.error("Escribe el nombre.");
    const { error } = await supabase.from("stores").insert({ name: form.name.trim(), phone: form.phone.trim() || null, address: form.address.trim() || null, city: form.city.trim() || "Lima", country: "Perú", currency: "PEN", delivery_area: form.delivery_area ? [{ note: form.delivery_area.trim() }] : [] });
    if (error) return toast.error(error.message); toast.success("Sede guardada"); setForm({ name: "", phone: "", address: "", city: "Lima", delivery_area: "" }); await load();
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4">
      <Card className="bg-card border-border"><CardHeader><CardTitle className="font-display tracking-wider">Nueva sede</CardTitle></CardHeader>
        <CardContent className="space-y-3"><Input placeholder="Nombre" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /><Input placeholder="Teléfono" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /><Input placeholder="Dirección" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} /><Input placeholder="Ciudad" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} /><Textarea placeholder="Área de reparto" value={form.delivery_area} onChange={(e) => setForm((f) => ({ ...f, delivery_area: e.target.value }))} /><Button onClick={save} className="w-full"><Building2 className="w-4 h-4" />Guardar</Button></CardContent></Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{stores.map((s) => <Card key={s.id} className="bg-card border-border"><CardContent className="p-4"><h4 className="font-display text-2xl tracking-wide">{s.name}</h4><p className="text-xs text-muted-foreground">{s.address}</p><p className="text-xs text-muted-foreground">{s.city}, {s.country} · {s.currency}</p></CardContent></Card>)}</div>
    </div>
  );
}

// ============ REPORTES ============
function ReportsPanel() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [riders, setRiders] = useState<StaffRow[]>([]);
  const [from, setFrom] = useState(() => new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  useEffect(() => { void load(); }, [from, to]);
  async function load() {
    const fromIso = new Date(from + "T00:00:00").toISOString();
    const toIso = new Date(to + "T23:59:59").toISOString();
    const [o, r] = await Promise.all([
      supabase.from("orders").select("*, order_items(*)").eq("status", "entregado").gte("delivered_at", fromIso).lte("delivered_at", toIso).order("delivered_at", { ascending: false }),
      supabase.from("staff_members").select("*").eq("role", "repartidor"),
    ]);
    setOrders((o.data ?? []) as unknown as OrderRow[]);
    setRiders((r.data ?? []) as StaffRow[]);
  }
  const riderName = (id: string | null) => riders.find((r) => r.user_id === id)?.full_name ?? "—";
  const itemsLabel = (o: OrderRow) => o.order_items.map((it) => `${it.quantity}x ${it.product_name}`).join("; ");

  function downloadFile(name: string, content: string | Blob, type: string) {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
  }
  function csv() {
    const headers = ["N° pedido", "Cliente", "Pedido", "Dirección", "Email", "Móvil", "Pago", "Repartidor", "Fecha entrega", "Total"];
    const rows = orders.map((o) => [shortCode(o.id), o.customer_name, itemsLabel(o), o.delivery_address, o.customer_email ?? "", o.customer_phone, o.payment, riderName(o.assigned_rider_id), o.delivered_at ? new Date(o.delivered_at).toLocaleString("es-PE") : "", String(o.total)]);
    return [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  }
  function xls() {
    const headers = ["N° pedido", "Cliente", "Pedido", "Dirección", "Email", "Móvil", "Pago", "Repartidor", "Fecha entrega", "Total"];
    const body = orders.map((o) => `<tr><td>${shortCode(o.id)}</td><td>${o.customer_name}</td><td>${itemsLabel(o)}</td><td>${o.delivery_address}</td><td>${o.customer_email ?? ""}</td><td>${o.customer_phone}</td><td>${o.payment}</td><td>${riderName(o.assigned_rider_id)}</td><td>${o.delivered_at ? new Date(o.delivered_at).toLocaleString("es-PE") : ""}</td><td>${o.total}</td></tr>`).join("");
    return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8" /></head><body><table border="1"><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></body></html>`;
  }
  function docHtml() {
    const rows = orders.map((o) => `<tr><td>${shortCode(o.id)}</td><td>${o.customer_name}</td><td>${itemsLabel(o)}</td><td>${o.delivery_address}</td><td>${o.customer_phone}</td><td>${o.payment}</td><td>${riderName(o.assigned_rider_id)}</td><td>${o.delivered_at ? new Date(o.delivered_at).toLocaleString("es-PE") : ""}</td><td>S/ ${o.total}</td></tr>`).join("");
    return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"></head><body><h1>TRES BRASEROS — Registro de pedidos entregados</h1><p>Del ${from} al ${to}. Total: ${orders.length} pedidos.</p><table border="1" cellspacing="0" cellpadding="4"><tr><th>N°</th><th>Cliente</th><th>Pedido</th><th>Dirección</th><th>Móvil</th><th>Pago</th><th>Repartidor</th><th>Entregado</th><th>Total</th></tr>${rows}</table></body></html>`;
  }
  function downloadPdf() {
    const html = docHtml();
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return toast.error("Permite ventanas emergentes.");
    w.document.write(html); w.document.close(); w.focus(); w.print();
  }
  const totalSold = orders.reduce((s, o) => s + Number(o.total), 0);

  return (
    <div className="space-y-4">
      <Card className="bg-card border-border">
        <CardHeader><CardTitle className="font-display tracking-wider">Registro de pedidos entregados</CardTitle><CardDescription>Solo pedidos completados. Filtra por fechas y descarga.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div><Label>Desde</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
            <div><Label>Hasta</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
            <Kpi icon={<Receipt className="w-4 h-4" />} label="Ventas" value={formatSoles(totalSold)} />
            <Kpi icon={<Bell className="w-4 h-4" />} label="Pedidos entregados" value={String(orders.length)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => downloadFile(`registro-tres-braseros-${from}-${to}.xls`, xls(), "application/vnd.ms-excel")}><FileSpreadsheet className="w-4 h-4" />Descargar Excel</Button>
            <Button variant="secondary" onClick={() => downloadFile(`registro-tres-braseros-${from}-${to}.csv`, csv(), "text/csv;charset=utf-8")}><Download className="w-4 h-4" />Descargar CSV</Button>
            <Button variant="secondary" onClick={() => downloadFile(`registro-tres-braseros-${from}-${to}.doc`, docHtml(), "application/msword")}><FileText className="w-4 h-4" />Descargar Word</Button>
            <Button variant="outline" onClick={downloadPdf}><Printer className="w-4 h-4" />Guardar PDF / Imprimir</Button>
          </div>
        </CardContent>
      </Card>
      <Card className="bg-card border-border">
        <CardContent className="p-0 overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary"><tr className="text-left"><th className="p-2">N°</th><th className="p-2">Cliente</th><th className="p-2">Pedido</th><th className="p-2">Repartidor</th><th className="p-2">Entregado</th><th className="p-2 text-right">Total</th></tr></thead>
            <tbody>{orders.map((o) => <tr key={o.id} className="border-t border-border"><td className="p-2 font-mono">#{shortCode(o.id)}</td><td className="p-2">{o.customer_name}</td><td className="p-2 text-xs text-muted-foreground">{itemsLabel(o)}</td><td className="p-2">{riderName(o.assigned_rider_id)}</td><td className="p-2 text-xs">{o.delivered_at ? new Date(o.delivered_at).toLocaleString("es-PE") : "—"}</td><td className="p-2 text-right font-display text-gold-gradient">{formatSoles(Number(o.total))}</td></tr>)}</tbody>
          </table>
          {orders.length === 0 && <p className="text-center text-xs text-muted-foreground py-8">Sin pedidos entregados en el rango.</p>}
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <Card className="bg-card border-border"><CardContent className="p-4"><div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">{icon}{label}</div><div className="font-display text-2xl tracking-wide">{value}</div></CardContent></Card>;
}

function PanelShell({ title, desc }: { title: string; desc: string }) {
  return <Card className="bg-card border-border"><CardContent className="p-6"><h3 className="font-display text-2xl tracking-wide">{title}</h3><p className="text-sm text-muted-foreground mt-1">{desc}</p></CardContent></Card>;
}
