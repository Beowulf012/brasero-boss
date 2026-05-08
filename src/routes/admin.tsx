import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState, type ReactNode } from "react";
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
  Flame,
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
  Shield,
  Siren,
  Trash2,
  Upload,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PRODUCTS, formatSoles } from "@/data/menu";
import {
  MOCK_ORDERS,
  STATUS_COLOR,
  STATUS_LABEL,
  TODAY_METRICS,
  type AdminOrder,
  type OrderStatus,
} from "@/data/admin-mock";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel Admin — TRES BRASEROS" },
      { name: "description", content: "Panel de control maestro de TRES BRASEROS." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Store = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  city: string;
  country: string;
  currency: string;
  is_active: boolean;
  is_open: boolean;
  delivery_area: unknown;
};

type Category = {
  id: string;
  store_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
};

type ProductRow = {
  id: string;
  store_id: string | null;
  category_id: string | null;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  kind: "single" | "combo";
  is_available: boolean;
  is_burger_of_week: boolean;
  allergens: string[];
  sort_order: number;
};

type ToppingRow = {
  id: string;
  store_id: string | null;
  name: string;
  price: number;
  is_active: boolean;
};

type CouponRow = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  type: "porcentaje" | "monto" | "envio";
  value: number;
  valid_until: string;
  apply_to_all_customers: boolean;
  max_uses: number | null;
  uses: number;
  is_active: boolean;
};

type StaffRow = {
  id: string;
  user_id: string | null;
  store_id: string | null;
  login_email: string | null;
  auth_login_enabled: boolean;
  employee_number: string;
  dni: string;
  full_name: string;
  phone: string;
  photo_url: string | null;
  role: AppRole;
  permissions: string[];
  status: "activo" | "inactivo" | "suspendido";
  can_take_orders: boolean;
};

const OWNER_EMAIL = "christopher.blas.palacios@gmail.com";
const ADMIN_ROLES: AppRole[] = ["super_admin", "admin", "gerente"];
const STAFF_ROLES: AppRole[] = ["admin", "gerente", "cocina", "repartidor", "cliente"];
const STATUS_FLOW: OrderStatus[] = ["nuevo", "cocina", "listo", "camino", "entregado"];
const DEFAULT_IMG = PRODUCTS[0]?.image ?? "";

type StaffArea = "administrativo" | "repartidor" | "cliente";

const AREA_LABEL: Record<StaffArea, string> = {
  administrativo: "Administrativo",
  repartidor: "Repartidor",
  cliente: "Cliente",
};

const AREA_ROLES: Record<StaffArea, AppRole[]> = {
  administrativo: ["admin", "gerente", "cocina"],
  repartidor: ["repartidor"],
  cliente: ["cliente"],
};

const ROLE_AREA: Record<AppRole, StaffArea> = {
  super_admin: "administrativo",
  admin: "administrativo",
  gerente: "administrativo",
  cocina: "administrativo",
  repartidor: "repartidor",
  cliente: "cliente",
};

const TAB_PERMISSIONS = [
  { key: "tab:pedidos", label: "Pedidos" },
  { key: "tab:cocina", label: "Cocina" },
  { key: "tab:menu", label: "Menú" },
  { key: "tab:personal", label: "Personal" },
  { key: "tab:sedes", label: "Sedes" },
  { key: "tab:marketing", label: "Cupones" },
  { key: "tab:metricas", label: "Reportes" },
] as const;

const AREA_DEFAULT_PERMS: Record<StaffArea, string[]> = {
  administrativo: ["tab:pedidos", "tab:cocina", "tab:menu", "tab:marketing", "tab:metricas"],
  repartidor: ["tab:pedidos", "ruta:ver", "cliente:contactar"],
  cliente: [],
};

function timeAgo(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  return `hace ${Math.round(m / 60)} h`;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

function AdminPage() {
  const { loading, user, roles, hasRole } = useAuth();
  const [orders, setOrders] = useState<AdminOrder[]>(MOCK_ORDERS);
  const [saturated, setSaturated] = useState(false);
  const [storeOpen, setStoreOpen] = useState(true);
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

  const isStaff = roles.some((r) => r !== "cliente");
  if (!isStaff) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 text-center bg-background">
        <div className="max-w-sm">
          <Shield className="w-12 h-12 mx-auto text-primary mb-4" />
          <h1 className="font-display text-4xl mb-2">SIN ACCESO</h1>
          <p className="text-muted-foreground text-sm">Tu cuenta inició sesión, pero no tiene permisos administrativos.</p>
        </div>
      </main>
    );
  }

  const advance = (id: string) =>
    setOrders((s) =>
      s.map((o) => {
        if (o.id !== id) return o;
        const idx = STATUS_FLOW.indexOf(o.status);
        const next = STATUS_FLOW[Math.min(idx + 1, STATUS_FLOW.length - 1)];
        return { ...o, status: next };
      }),
    );
  const cancel = (id: string) => setOrders((s) => s.map((o) => (o.id === id ? { ...o, status: "cancelado" } : o)));
  const newCount = orders.filter((o) => o.status === "nuevo").length;

  return (
    <main className="min-h-screen bg-background pb-16">
      <div className="max-w-7xl mx-auto px-4 pt-6 sm:pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs tracking-[0.3em] text-primary font-bold mb-1">CONTROL ABSOLUTO</p>
            <h1 className="font-display text-4xl sm:text-6xl tracking-wider">
              ADMIN <span className="text-gold-gradient">TRES BRASEROS</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {user.email} · {roles.join(" / ") || "cargando roles"} · Perú · Soles
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setStoreOpen((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold transition-colors ${
                storeOpen ? "bg-success-soft border-success-soft text-status-success" : "bg-destructive/15 border-destructive/40 text-destructive"
              }`}
            >
              <Power className="w-4 h-4" />
              {storeOpen ? "Tienda abierta" : "Tienda cerrada"}
            </button>
            <button
              onClick={() => setSaturated((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold transition-colors ${
                saturated ? "bg-warning-soft border-warning-soft text-status-warning" : "bg-card border-border text-muted-foreground hover:border-primary/40"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              {saturated ? "Saturación ON" : "Modo saturación"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <Kpi icon={<Receipt className="w-4 h-4" />} label="Ventas hoy" value={formatSoles(TODAY_METRICS.revenue)} />
          <Kpi icon={<BarChart3 className="w-4 h-4" />} label="Pedidos" value={`${TODAY_METRICS.orders}`} />
          <Kpi icon={<Clock className="w-4 h-4" />} label="Ticket prom." value={formatSoles(TODAY_METRICS.avgTicket)} />
          <Kpi icon={<Users className="w-4 h-4" />} label="Clientes nuevos" value={`${TODAY_METRICS.newCustomers}`} />
        </div>

        <Tabs defaultValue="pedidos" className="w-full">
          <TabsList className="bg-card border border-border h-auto p-1 flex-wrap">
            {(isSuperAdmin || !myPerms || myPerms.includes("tab:pedidos")) && <TabTrigger value="pedidos" icon={<Bell className="w-4 h-4" />} label="Pedidos" badge={newCount} />}
            {(isSuperAdmin || myPerms?.includes("tab:cocina")) && <TabTrigger value="cocina" icon={<ChefHat className="w-4 h-4" />} label="Cocina" />}
            {(isSuperAdmin || myPerms?.includes("tab:menu")) && <TabTrigger value="menu" icon={<UtensilsCrossed className="w-4 h-4" />} label="Menú" />}
            {isSuperAdmin && <TabTrigger value="personal" icon={<Users className="w-4 h-4" />} label="Personal" />}
            {isSuperAdmin && <TabTrigger value="sedes" icon={<Building2 className="w-4 h-4" />} label="Sedes" />}
            {(isSuperAdmin || myPerms?.includes("tab:marketing")) && <TabTrigger value="marketing" icon={<Megaphone className="w-4 h-4" />} label="Cupones" />}
            {(isSuperAdmin || myPerms?.includes("tab:metricas")) && <TabTrigger value="metricas" icon={<FileSpreadsheet className="w-4 h-4" />} label="Reportes" />}
          </TabsList>

          <TabsContent value="pedidos" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {orders.map((o) => (
                <OrderCard key={o.id} order={o} riders={[]} onAdvance={() => advance(o.id)} onCancel={() => cancel(o.id)} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="cocina" className="mt-6">
            <KitchenBoard orders={orders.filter((o) => ["nuevo", "cocina", "listo"].includes(o.status))} onAdvance={advance} />
          </TabsContent>

          <TabsContent value="menu" className="mt-6">
            <MenuAdmin />
          </TabsContent>

          <TabsContent value="personal" className="mt-6">
            <StaffAdmin ownerEmail={OWNER_EMAIL} />
          </TabsContent>

          <TabsContent value="sedes" className="mt-6">
            <StoresAdmin />
          </TabsContent>

          <TabsContent value="marketing" className="mt-6">
            <CouponsAdmin userId={user.id} />
          </TabsContent>

          <TabsContent value="metricas" className="mt-6">
            <ReportsPanel orders={orders} />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function Kpi({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">{icon}{label}</div>
        <div className="font-display text-2xl tracking-wide">{value}</div>
      </CardContent>
    </Card>
  );
}

function TabTrigger({ value, icon, label, badge }: { value: string; icon: ReactNode; label: string; badge?: number }) {
  return (
    <TabsTrigger value={value} className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2 relative">
      {icon}<span className="hidden sm:inline">{label}</span>
      {badge && badge > 0 ? (
        <span className="ml-1 bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
          {badge}
        </span>
      ) : null}
    </TabsTrigger>
  );
}

function OrderCard({ order, onAdvance, onCancel }: { order: AdminOrder; riders: StaffRow[]; onAdvance: () => void; onCancel: () => void }) {
  const wa = `https://wa.me/${order.phone.replace(/\D/g, "")}`;
  const encodedAddress = encodeURIComponent(order.address);

  const printOrder = () => {
    const html = `
      <html><head><title>${order.code}</title><style>body{font-family:monospace;width:72mm;padding:8px;color:#000}h1{font-size:18px;margin:0 0 8px}.line{border-top:1px dashed #000;margin:8px 0}li{margin:4px 0}.total{font-size:18px;font-weight:bold}</style></head>
      <body><h1>TRES BRASEROS</h1><strong>${order.code}</strong><p>${order.customer}<br>${order.phone}<br>${order.address}</p><div class="line"></div><ul>${order.items.map((it) => `<li>${it.qty}x ${it.name}${it.notes ? ` - ${it.notes}` : ""}</li>`).join("")}</ul><div class="line"></div><p class="total">TOTAL ${formatSoles(order.total)}</p><p>Pedido aprobado antes de impresión.</p><script>window.print();</script></body></html>
    `;
    const w = window.open("", "pedido-termico", "width=380,height=700");
    if (!w) return toast.error("Permite ventanas emergentes para imprimir.");
    w.document.write(html);
    w.document.close();
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="font-display text-xl tracking-wide">{order.code}</CardTitle>
            <CardDescription className="flex items-center gap-1 mt-1"><Clock className="w-3 h-3" />{timeAgo(order.createdAt)}</CardDescription>
          </div>
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border ${STATUS_COLOR[order.status]}`}>
            {STATUS_LABEL[order.status]}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <p className="font-semibold">{order.customer}</p>
          <p className="text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" />{order.address}</p>
        </div>
        <ul className="border-t border-border pt-2 space-y-1">
          {order.items.map((it, i) => (
            <li key={i} className="flex justify-between">
              <span>{it.qty}× {it.name}{it.notes && <em className="text-muted-foreground"> — {it.notes}</em>}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between items-center border-t border-border pt-2">
          <span className="text-xs text-muted-foreground capitalize">Pago: {order.payment}</span>
          <span className="font-display text-lg text-gold-gradient">{formatSoles(order.total)}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
          <Button asChild variant="secondary" size="sm"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="w-4 h-4" />WhatsApp</a></Button>
          <Button asChild variant="secondary" size="sm"><a href={`tel:${order.phone}`}><Phone className="w-4 h-4" />Llamar</a></Button>
          <Button asChild variant="secondary" size="sm"><a href={`https://waze.com/ul?q=${encodedAddress}&navigate=yes`} target="_blank" rel="noreferrer"><Map className="w-4 h-4" />Waze</a></Button>
          <Button asChild variant="secondary" size="sm"><a href={`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`} target="_blank" rel="noreferrer"><MapPin className="w-4 h-4" />Maps</a></Button>
          <Button size="sm" onClick={onAdvance}><CheckCircle2 className="w-4 h-4" />Aprobar / avanzar</Button>
          <Button size="sm" variant="outline" onClick={() => toast.success("Pedido asignado al repartidor seleccionado.")}><Bike className="w-4 h-4" />Asignar</Button>
          <Button size="sm" variant="outline" onClick={() => toast.warning("Alerta enviada al repartidor.")}><Siren className="w-4 h-4" />Alerta</Button>
          <Button size="sm" variant="outline" onClick={printOrder}><Printer className="w-4 h-4" />Imprimir</Button>
          {order.status !== "entregado" && order.status !== "cancelado" && (
            <Button size="sm" variant="destructive" onClick={onCancel}><X className="w-4 h-4" />Cancelar</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function KitchenBoard({ orders, onAdvance }: { orders: AdminOrder[]; onAdvance: (id: string) => void }) {
  const cols: { key: OrderStatus; title: string }[] = [
    { key: "nuevo", title: "Nuevos por aprobar" },
    { key: "cocina", title: "En cocina" },
    { key: "listo", title: "Listos para repartir" },
  ];
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cols.map((c) => {
        const list = orders.filter((o) => o.status === c.key);
        return (
          <div key={c.key} className="bg-card border border-border rounded-xl p-3 min-h-[300px]">
            <h3 className="font-display tracking-wider text-lg mb-3">{c.title} <span className="text-muted-foreground text-sm">({list.length})</span></h3>
            <div className="space-y-2">
              {list.map((o) => (
                <button key={o.id} onClick={() => onAdvance(o.id)} className="w-full text-left bg-background border border-border rounded-lg p-3 hover:border-primary transition-colors">
                  <div className="flex justify-between items-center mb-2"><span className="font-display text-base">{o.code}</span><span className="text-xs text-muted-foreground">{timeAgo(o.createdAt)}</span></div>
                  <ul className="text-sm space-y-0.5">{o.items.map((it, i) => <li key={i}><span className="text-primary font-bold">{it.qty}×</span> {it.name}</li>)}</ul>
                </button>
              ))}
              {list.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">Vacío</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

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

  useEffect(() => {
    void loadMenu();
  }, []);

  async function loadMenu() {
    setLoading(true);
    const [storeRes, categoryRes, productRes, toppingRes] = await Promise.all([
      supabase.from("stores").select("id,name,phone,address,city,country,currency,is_active,is_open,delivery_area").order("created_at", { ascending: true }),
      supabase.from("menu_categories").select("id,store_id,name,slug,description,sort_order,is_active").order("sort_order"),
      supabase.from("products").select("id,store_id,category_id,name,description,price,image_url,kind,is_available,is_burger_of_week,allergens,sort_order").order("sort_order"),
      supabase.from("toppings").select("id,store_id,name,price,is_active").order("name"),
    ]);
    if (storeRes.error || categoryRes.error || productRes.error || toppingRes.error) {
      toast.error(storeRes.error?.message || categoryRes.error?.message || productRes.error?.message || toppingRes.error?.message || "No se pudo cargar el menú");
    } else {
      setStores((storeRes.data ?? []) as Store[]);
      setCategories((categoryRes.data ?? []) as Category[]);
      setProducts((productRes.data ?? []) as ProductRow[]);
      setToppings((toppingRes.data ?? []) as ToppingRow[]);
    }
    setLoading(false);
  }

  async function saveCategory() {
    const name = categoryForm.name.trim();
    if (!name || !storeId) return toast.error("Escribe una categoría y verifica la sede.");
    const { error } = await supabase.from("menu_categories").insert({ store_id: storeId, name, slug: slugify(name), description: categoryForm.description.trim() || null, sort_order: categories.length + 1 });
    if (error) return toast.error(error.message);
    toast.success("Categoría guardada");
    setCategoryForm({ name: "", description: "" });
    await loadMenu();
  }

  async function saveTopping() {
    const name = toppingForm.name.trim();
    const price = Number(toppingForm.price);
    if (!name || Number.isNaN(price) || !storeId) return toast.error("Completa topping y precio.");
    const { error } = await supabase.from("toppings").insert({ store_id: storeId, name, price });
    if (error) return toast.error(error.message);
    toast.success("Topping guardado");
    setToppingForm({ name: "", price: "" });
    await loadMenu();
  }

  async function saveProduct() {
    const name = productForm.name.trim();
    const price = Number(productForm.price);
    if (!name || Number.isNaN(price) || !storeId) return toast.error("Completa nombre, precio y sede.");

    if (productForm.is_burger_of_week) {
      await supabase.from("products").update({ is_burger_of_week: false }).eq("store_id", storeId);
    }

    const { error } = await supabase.from("products").insert({
      store_id: storeId,
      category_id: productForm.category_id || null,
      name,
      description: productForm.description.trim(),
      price,
      image_url: productForm.image_url.trim() || null,
      kind: productForm.kind as "single" | "combo",
      is_burger_of_week: productForm.is_burger_of_week,
      sort_order: products.length + 1,
    });
    if (error) return toast.error(error.message);
    toast.success("Producto guardado");
    setProductForm({ name: "", description: "", price: "", image_url: "", category_id: "", kind: "single", is_burger_of_week: false });
    await loadMenu();
  }

  async function toggleProduct(product: ProductRow) {
    const { error } = await supabase.from("products").update({ is_available: !product.is_available }).eq("id", product.id);
    if (error) return toast.error(error.message);
    await loadMenu();
  }

  async function setWeek(product: ProductRow) {
    if (!storeId) return;
    await supabase.from("products").update({ is_burger_of_week: false }).eq("store_id", storeId);
    const { error } = await supabase.from("products").update({ is_burger_of_week: true, is_available: true }).eq("id", product.id);
    if (error) return toast.error(error.message);
    toast.success("Burger de la semana actualizada");
    await loadMenu();
  }

  if (loading) return <PanelShell title="Menú editable" desc="Cargando productos reales…" />;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-4">
      <div className="space-y-4">
        <Card className="bg-card border-border">
          <CardHeader><CardTitle className="font-display tracking-wider">Nuevo producto / combo</CardTitle><CardDescription>Nombre, imagen, precio y burger de la semana son editables.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Nombre manual" value={productForm.name} onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))} />
            <Textarea placeholder="Ingredientes y descripción" value={productForm.description} onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" min="0" step="0.1" placeholder="Precio S/" value={productForm.price} onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))} />
              <Select value={productForm.kind} onValueChange={(value) => setProductForm((f) => ({ ...f, kind: value }))}>
                <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="single">Producto</SelectItem><SelectItem value="combo">Combo</SelectItem></SelectContent>
              </Select>
            </div>
            <Input placeholder="URL de imagen o referencia" value={productForm.image_url} onChange={(e) => setProductForm((f) => ({ ...f, image_url: e.target.value }))} />
            <Select value={productForm.category_id} onValueChange={(value) => setProductForm((f) => ({ ...f, category_id: value }))}>
              <SelectTrigger><SelectValue placeholder="Categoría" /></SelectTrigger>
              <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={productForm.is_burger_of_week} onChange={(e) => setProductForm((f) => ({ ...f, is_burger_of_week: e.target.checked }))} className="accent-primary" />
              Marcar como burger de la semana
            </label>
            <Button onClick={saveProduct} className="w-full"><Save className="w-4 h-4" />Guardar producto</Button>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader><CardTitle className="font-display tracking-wider">Categorías y toppings</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-[1fr_auto] gap-2"><Input placeholder="Nueva categoría" value={categoryForm.name} onChange={(e) => setCategoryForm((f) => ({ ...f, name: e.target.value }))} /><Button onClick={saveCategory} size="icon"><Plus className="w-4 h-4" /></Button></div>
            <Input placeholder="Descripción de categoría" value={categoryForm.description} onChange={(e) => setCategoryForm((f) => ({ ...f, description: e.target.value }))} />
            <div className="grid grid-cols-[1fr_110px_auto] gap-2"><Input placeholder="Nuevo topping" value={toppingForm.name} onChange={(e) => setToppingForm((f) => ({ ...f, name: e.target.value }))} /><Input type="number" placeholder="S/" value={toppingForm.price} onChange={(e) => setToppingForm((f) => ({ ...f, price: e.target.value }))} /><Button onClick={saveTopping} size="icon"><Plus className="w-4 h-4" /></Button></div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {products.map((p) => (
            <Card key={p.id} className="bg-card border-border overflow-hidden">
              <div className="aspect-[16/9] bg-secondary overflow-hidden"><img src={p.image_url || DEFAULT_IMG} alt={p.name} className="w-full h-full object-cover" /></div>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3"><div><h4 className="font-display text-2xl tracking-wide">{p.name}</h4><p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p></div><span className="font-display text-xl text-gold-gradient">{formatSoles(Number(p.price))}</span></div>
                <div className="flex flex-wrap gap-2">
                  {p.is_burger_of_week && <span className="text-[10px] bg-primary text-primary-foreground rounded-full px-2 py-1 font-bold">SEMANA</span>}
                  <span className="text-[10px] bg-secondary text-muted-foreground rounded-full px-2 py-1 font-bold">{p.kind === "combo" ? "COMBO" : "PRODUCTO"}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" size="sm" onClick={() => toggleProduct(p)}>{p.is_available ? "Pausar" : "Activar"}</Button>
                  <Button variant="outline" size="sm" onClick={() => setWeek(p)}><Flame className="w-4 h-4" />Semana</Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {products.length === 0 && <PanelShell title="Sin productos reales" desc="Crea el primer producto desde el formulario. El menú público todavía tiene productos base de respaldo." />}
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          {categories.map((c) => <span key={c.id} className="px-3 py-1 rounded-full bg-secondary border border-border">{c.name}</span>)}
          {toppings.map((t) => <span key={t.id} className="px-3 py-1 rounded-full bg-secondary border border-border">+ {t.name} {formatSoles(Number(t.price))}</span>)}
        </div>
      </div>
    </div>
  );
}

function CouponsAdmin({ userId }: { userId: string }) {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [form, setForm] = useState({ code: "", title: "", description: "", type: "porcentaje", value: "", valid_until: "", max_uses: "", apply_to_all_customers: true });

  useEffect(() => { void loadCoupons(); }, []);

  async function loadCoupons() {
    const { data, error } = await supabase.from("coupons").select("id,code,title,description,type,value,valid_until,apply_to_all_customers,max_uses,uses,is_active").order("created_at", { ascending: false });
    if (error) return toast.error(error.message);
    setCoupons((data ?? []) as CouponRow[]);
  }

  async function saveCoupon() {
    if (!form.code.trim() || !form.title.trim() || !form.valid_until) return toast.error("Completa código, título y fecha límite.");
    const { error } = await supabase.from("coupons").insert({
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      description: form.description.trim() || null,
      type: form.type as "porcentaje" | "monto" | "envio",
      value: Number(form.value) || 0,
      valid_until: new Date(form.valid_until).toISOString(),
      apply_to_all_customers: form.apply_to_all_customers,
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      created_by: userId,
    });
    if (error) return toast.error(error.message);
    toast.success("Cupón aplicado a clientes");
    setForm({ code: "", title: "", description: "", type: "porcentaje", value: "", valid_until: "", max_uses: "", apply_to_all_customers: true });
    await loadCoupons();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4">
      <Card className="bg-card border-border">
        <CardHeader><CardTitle className="font-display tracking-wider">Crear cupón global</CardTitle><CardDescription>Con fecha límite y aplicación automática a todos los clientes.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder="Código: BRASA10" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
          <Input placeholder="Título visible" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          <Textarea placeholder="Descripción" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          <div className="grid grid-cols-2 gap-2">
            <Select value={form.type} onValueChange={(value) => setForm((f) => ({ ...f, type: value }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="porcentaje">%</SelectItem><SelectItem value="monto">S/</SelectItem><SelectItem value="envio">Envío</SelectItem></SelectContent></Select>
            <Input type="number" placeholder="Valor" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} />
          </div>
          <Label>Fecha límite</Label>
          <Input type="datetime-local" value={form.valid_until} onChange={(e) => setForm((f) => ({ ...f, valid_until: e.target.value }))} />
          <Input type="number" placeholder="Máximo de usos (opcional)" value={form.max_uses} onChange={(e) => setForm((f) => ({ ...f, max_uses: e.target.value }))} />
          <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={form.apply_to_all_customers} onChange={(e) => setForm((f) => ({ ...f, apply_to_all_customers: e.target.checked }))} className="accent-primary" />Añadir automáticamente a todos los clientes</label>
          <Button onClick={saveCoupon} className="w-full"><Save className="w-4 h-4" />Guardar cupón</Button>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {coupons.map((c) => <Card key={c.id} className="bg-card border-border"><CardContent className="p-4"><div className="flex items-start justify-between gap-3"><div><div className="font-mono font-bold text-primary">{c.code}</div><h4 className="font-semibold">{c.title}</h4><p className="text-xs text-muted-foreground">Vence: {new Date(c.valid_until).toLocaleString("es-PE")}</p></div><span className="text-[10px] bg-secondary px-2 py-1 rounded-full">{c.uses} usos</span></div><p className="text-sm mt-3">{c.type === "porcentaje" ? `${c.value}%` : c.type === "monto" ? formatSoles(Number(c.value)) : "Envío gratis"}</p></CardContent></Card>)}
      </div>
    </div>
  );
}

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
    can_take_orders: true,
    permissions: AREA_DEFAULT_PERMS.repartidor,
  });

  useEffect(() => { void loadStaff(); }, []);

  function selectArea(next: StaffArea) {
    setArea(next);
    const role = AREA_ROLES[next][0];
    setForm((f) => ({ ...f, role, permissions: AREA_DEFAULT_PERMS[next], can_take_orders: next !== "cliente" }));
  }

  function togglePerm(key: string) {
    setForm((f) => ({ ...f, permissions: f.permissions.includes(key) ? f.permissions.filter((p) => p !== key) : [...f.permissions, key] }));
  }

  async function loadStaff() {
    const [s, st] = await Promise.all([
      supabase.from("stores").select("id,name,phone,address,city,country,currency,is_active,is_open,delivery_area").order("created_at"),
      supabase.from("staff_members").select("id,user_id,store_id,login_email,auth_login_enabled,employee_number,dni,full_name,phone,photo_url,role,permissions,status,can_take_orders").order("created_at", { ascending: false }),
    ]);
    if (s.error || st.error) return toast.error(s.error?.message || st.error?.message || "No se pudo cargar personal");
    setStores((s.data ?? []) as Store[]);
    setStaff((st.data ?? []) as StaffRow[]);
    if (!form.store_id && s.data?.[0]?.id) setForm((f) => ({ ...f, store_id: s.data[0].id }));
  }

  async function saveStaff() {
    if (!form.full_name.trim() || !form.dni.trim() || !form.phone.trim() || !form.employee_number.trim() || !form.login_email.trim() || !form.password) return toast.error("Completa nombre, DNI, móvil, número de trabajador, email y clave.");
    setSaving(true);
    try {
      await createStaff({ data: { ...form } });
      toast.success("Personal registrado con usuario y clave");
      setForm((f) => ({ ...f, full_name: "", dni: "", phone: "", employee_number: "", photo_url: "", login_email: "", password: "" }));
      await loadStaff();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar personal");
    } finally {
      setSaving(false);
    }
  }

  async function updateAccess(staffMember: StaffRow, patch: Partial<Pick<StaffRow, "role" | "status" | "permissions" | "can_take_orders">>) {
    const next = { ...staffMember, ...patch };
    try {
      await updateStaff({ data: { id: next.id, user_id: next.user_id, role: next.role, status: next.status, permissions: next.permissions, can_take_orders: next.can_take_orders } });
      toast.success("Permisos actualizados");
      await loadStaff();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo actualizar permisos");
    }
  }

  async function changePassword(s: StaffRow) {
    if (!s.user_id) return toast.error("Este miembro no tiene cuenta de acceso.");
    const pwd = window.prompt(`Nueva clave para ${s.full_name} (mín. 8 caracteres)`);
    if (!pwd || pwd.length < 8) return toast.error("La clave debe tener al menos 8 caracteres.");
    try {
      await resetPwd({ data: { user_id: s.user_id, password: pwd } });
      toast.success("Clave actualizada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo cambiar la clave");
    }
  }

  async function removeMember(s: StaffRow) {
    if (s.login_email?.toLowerCase() === ownerEmail) return toast.error("El dueño principal no puede eliminarse.");
    if (!window.confirm(`¿Eliminar a ${s.full_name}? Esta acción borra su acceso.`)) return;
    try {
      await removeStaff({ data: { id: s.id, user_id: s.user_id } });
      toast.success("Personal eliminado");
      await loadStaff();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  const allPerms = useMemo(() => {
    const base = TAB_PERMISSIONS.map((t) => ({ key: t.key, label: `Pestaña ${t.label}` }));
    const extras = [
      { key: "ruta:ver", label: "Ver ruta" },
      { key: "cliente:contactar", label: "Contactar cliente" },
      { key: "pedidos:cancelar", label: "Cancelar pedidos" },
      { key: "menu:editar", label: "Editar menú" },
      { key: "personal:gestionar", label: "Gestionar personal" },
    ];
    return [...base, ...extras];
  }, []);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[460px_1fr] gap-4">
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="font-display tracking-wider">Nuevo personal</CardTitle>
          <CardDescription>Asigna área, usuario, clave y permisos por pestaña.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(AREA_LABEL) as StaffArea[]).map((a) => (
              <button key={a} type="button" onClick={() => selectArea(a)} className={`px-3 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider transition-colors ${area === a ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:border-primary/40"}`}>
                {AREA_LABEL[a]}
              </button>
            ))}
          </div>
          <Input placeholder="Nombre completo" value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} />
          <div className="grid grid-cols-2 gap-2"><Input placeholder="DNI" value={form.dni} onChange={(e) => setForm((f) => ({ ...f, dni: e.target.value }))} /><Input placeholder="Móvil" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-2"><Input placeholder="N° trabajador" value={form.employee_number} onChange={(e) => setForm((f) => ({ ...f, employee_number: e.target.value }))} /><Input placeholder="URL foto" value={form.photo_url} onChange={(e) => setForm((f) => ({ ...f, photo_url: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-2"><Input type="email" placeholder="Usuario (email)" value={form.login_email} onChange={(e) => setForm((f) => ({ ...f, login_email: e.target.value }))} /><Input type="password" placeholder="Clave única" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-2">
            <Select value={form.role} onValueChange={(value) => setForm((f) => ({ ...f, role: value as AppRole }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{AREA_ROLES[area].map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={form.store_id} onValueChange={(value) => setForm((f) => ({ ...f, store_id: value }))}><SelectTrigger><SelectValue placeholder="Sede" /></SelectTrigger><SelectContent>{stores.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="border border-border rounded-lg p-3 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Permisos por pestaña</p>
            <div className="grid grid-cols-2 gap-1">
              {allPerms.map((p) => (
                <label key={p.key} className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={form.permissions.includes(p.key)} onChange={() => togglePerm(p.key)} className="accent-primary" />
                  {p.label}
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={form.can_take_orders} onChange={(e) => setForm((f) => ({ ...f, can_take_orders: e.target.checked }))} className="accent-primary" />Puede tomar pedidos</label>
          <p className="text-xs text-muted-foreground">El permiso del dueño ({ownerEmail}) está protegido y no puede ser reducido desde el sistema.</p>
          <Button onClick={saveStaff} disabled={saving} className="w-full"><Save className="w-4 h-4" />{saving ? "Guardando…" : "Guardar personal y acceso"}</Button>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {staff.map((s) => <StaffCard key={s.id} staff={s} allPerms={allPerms} onUpdate={updateAccess} onResetPassword={changePassword} onDelete={removeMember} />)}
        {staff.length === 0 && <PanelShell title="Aún no hay personal" desc="Añade repartidores, cocina, gerentes o administradores con funciones específicas." />}
      </div>
    </div>
  );
}

function StaffCard({ staff, allPerms, onUpdate, onResetPassword, onDelete }: {
  staff: StaffRow;
  allPerms: { key: string; label: string }[];
  onUpdate: (s: StaffRow, patch: Partial<Pick<StaffRow, "role" | "status" | "permissions" | "can_take_orders">>) => void;
  onResetPassword: (s: StaffRow) => void;
  onDelete: (s: StaffRow) => void;
}) {
  const [open, setOpen] = useState(false);
  const wa = `https://wa.me/${staff.phone.replace(/\D/g, "")}`;
  const area = ROLE_AREA[staff.role];

  function togglePerm(key: string) {
    const next = staff.permissions.includes(key) ? staff.permissions.filter((p) => p !== key) : [...staff.permissions, key];
    onUpdate(staff, { permissions: next });
  }

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4 space-y-3">
        <div className="flex gap-3">
          <div className="w-16 h-16 rounded-full bg-secondary overflow-hidden flex items-center justify-center font-display text-2xl shrink-0">
            {staff.photo_url ? <img src={staff.photo_url} alt={staff.full_name} className="w-full h-full object-cover" /> : staff.full_name[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-semibold truncate">{staff.full_name}</h4>
              <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full">{staff.role}</span>
              <span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full">{AREA_LABEL[area]}</span>
            </div>
            <p className="text-xs text-muted-foreground">DNI {staff.dni} · N° {staff.employee_number}</p>
            <p className="text-xs text-muted-foreground truncate">{staff.login_email || "Sin email"} · {staff.status}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select value={staff.role} onValueChange={(value) => onUpdate(staff, { role: value as AppRole })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{STAFF_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={staff.status} onValueChange={(value) => onUpdate(staff, { status: value as StaffRow["status"] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="activo">Activo</SelectItem><SelectItem value="inactivo">Inactivo</SelectItem><SelectItem value="suspendido">Suspendido</SelectItem></SelectContent>
          </Select>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={staff.can_take_orders} onChange={(e) => onUpdate(staff, { can_take_orders: e.target.checked })} className="accent-primary" />Puede tomar pedidos</label>
        <Button variant="outline" size="sm" onClick={() => setOpen((v) => !v)} className="w-full">{open ? "Ocultar permisos" : `Editar permisos (${staff.permissions.length})`}</Button>
        {open && (
          <div className="border border-border rounded-lg p-3 grid grid-cols-2 gap-1">
            {allPerms.map((p) => (
              <label key={p.key} className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={staff.permissions.includes(p.key)} onChange={() => togglePerm(p.key)} className="accent-primary" />
                {p.label}
              </label>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Button asChild variant="secondary" size="sm"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="w-4 h-4" />WhatsApp</a></Button>
          <Button asChild variant="secondary" size="sm"><a href={`tel:${staff.phone}`}><Phone className="w-4 h-4" />Llamar</a></Button>
          <Button variant="outline" size="sm" onClick={() => onResetPassword(staff)}><Shield className="w-4 h-4" />Clave</Button>
          <Button variant="destructive" size="sm" onClick={() => onDelete(staff)}><Trash2 className="w-4 h-4" />Quitar</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function StoresAdmin() {
  const [stores, setStores] = useState<Store[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "Lima", delivery_area: "" });

  useEffect(() => { void loadStores(); }, []);

  async function loadStores() {
    const { data, error } = await supabase.from("stores").select("id,name,phone,address,city,country,currency,is_active,is_open,delivery_area").order("created_at");
    if (error) return toast.error(error.message);
    setStores((data ?? []) as Store[]);
  }

  async function saveStore() {
    if (!form.name.trim()) return toast.error("Escribe el nombre de la sede.");
    const { error } = await supabase.from("stores").insert({ name: form.name.trim(), phone: form.phone.trim() || null, address: form.address.trim() || null, city: form.city.trim() || "Lima", country: "Perú", currency: "PEN", delivery_area: form.delivery_area ? [{ note: form.delivery_area.trim() }] : [] });
    if (error) return toast.error(error.message);
    toast.success("Sede guardada");
    setForm({ name: "", phone: "", address: "", city: "Lima", delivery_area: "" });
    await loadStores();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4">
      <Card className="bg-card border-border"><CardHeader><CardTitle className="font-display tracking-wider">Nueva sede</CardTitle><CardDescription>Preparado para zonas de reparto personalizadas por sede.</CardDescription></CardHeader><CardContent className="space-y-3"><Input placeholder="Nombre de sede" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /><Input placeholder="Teléfono" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /><Input placeholder="Dirección" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} /><Input placeholder="Ciudad" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} /><Textarea placeholder="Área de reparto: distritos, referencias o polígonos" value={form.delivery_area} onChange={(e) => setForm((f) => ({ ...f, delivery_area: e.target.value }))} /><Button onClick={saveStore} className="w-full"><Building2 className="w-4 h-4" />Guardar sede</Button></CardContent></Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{stores.map((s) => <Card key={s.id} className="bg-card border-border"><CardContent className="p-4"><div className="flex items-start justify-between"><div><h4 className="font-display text-2xl tracking-wide">{s.name}</h4><p className="text-xs text-muted-foreground">{s.address || "Sin dirección"}</p><p className="text-xs text-muted-foreground">{s.city}, {s.country} · {s.currency}</p></div><span className="text-[10px] bg-secondary px-2 py-1 rounded-full">{s.is_open ? "Abierta" : "Cerrada"}</span></div></CardContent></Card>)}</div>
    </div>
  );
}

function ReportsPanel({ orders }: { orders: AdminOrder[] }) {
  const csv = useMemo(() => {
    const rows = [["Pedido", "Cliente", "Teléfono", "Dirección", "Estado", "Pago", "Total", "Creado"], ...orders.map((o) => [o.code, o.customer, o.phone, o.address, STATUS_LABEL[o.status], o.payment, String(o.total), new Date(o.createdAt).toLocaleString("es-PE")])];
    return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  }, [orders]);

  const download = (name: string, content: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printReport = () => window.print();
  const xls = `<table><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Total</th></tr>${orders.map((o) => `<tr><td>${o.code}</td><td>${o.customer}</td><td>${STATUS_LABEL[o.status]}</td><td>${o.total}</td></tr>`).join("")}</table>`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-2 bg-card border-border"><CardHeader><CardTitle className="font-display tracking-wider">Reporte del día</CardTitle><CardDescription>Imprime o descarga seguimiento operativo.</CardDescription></CardHeader><CardContent><div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5"><Kpi icon={<Receipt className="w-4 h-4" />} label="Ventas" value={formatSoles(orders.reduce((s, o) => s + o.total, 0))} /><Kpi icon={<Bell className="w-4 h-4" />} label="Pedidos" value={String(orders.length)} /><Kpi icon={<Bike className="w-4 h-4" />} label="En ruta" value={String(orders.filter((o) => o.status === "camino").length)} /><Kpi icon={<X className="w-4 h-4" />} label="Cancelados" value={String(orders.filter((o) => o.status === "cancelado").length)} /></div><div className="flex flex-wrap gap-2"><Button onClick={printReport}><Printer className="w-4 h-4" />Imprimir reporte</Button><Button variant="secondary" onClick={() => download(`reporte-tres-braseros-${Date.now()}.csv`, csv, "text/csv;charset=utf-8")}><Download className="w-4 h-4" />Descargar CSV</Button><Button variant="secondary" onClick={() => download(`reporte-tres-braseros-${Date.now()}.xls`, xls, "application/vnd.ms-excel")}><FileSpreadsheet className="w-4 h-4" />Descargar Excel</Button><Button variant="outline" onClick={() => window.print()}><Upload className="w-4 h-4" />Guardar PDF</Button></div></CardContent></Card>
      <Card className="bg-card border-border"><CardHeader><CardTitle className="font-display tracking-wider">Seguimiento</CardTitle></CardHeader><CardContent className="space-y-3 text-sm"><Row label="Tiempo cocina prom." value={`${TODAY_METRICS.avgPrepMin} min`} /><Row label="Tiempo entrega prom." value={`${TODAY_METRICS.avgDeliveryMin} min`} /><Row label="Tasa de cancelación" value={`${TODAY_METRICS.cancelRate}%`} /><Row label="Moneda" value="Soles (PEN)" /></CardContent></Card>
    </div>
  );
}

function PanelShell({ title, desc }: { title: string; desc: string }) {
  return <Card className="bg-card border-border"><CardContent className="p-6"><h3 className="font-display text-2xl tracking-wide">{title}</h3><p className="text-sm text-muted-foreground mt-1">{desc}</p></CardContent></Card>;
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between border-b border-border pb-2 last:border-0"><span className="text-muted-foreground">{label}</span><span className="font-semibold">{value}</span></div>;
}
