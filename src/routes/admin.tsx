import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useAuth } from "@/lib/use-auth";
import {
  Bell, ChefHat, Bike, Megaphone, BarChart3, UtensilsCrossed,
  Phone, MessageCircle, MapPin, Clock, Plus, Power, AlertTriangle,
  TrendingUp, Users, Receipt, Timer, CheckCircle2, X
} from "lucide-react";
import {
  MOCK_ORDERS, MOCK_RIDERS, MOCK_COUPONS, TODAY_METRICS,
  STATUS_FLOW, STATUS_LABEL, STATUS_COLOR,
  type AdminOrder, type OrderStatus,
} from "@/data/admin-mock";
import { PRODUCTS, formatSoles } from "@/data/menu";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel Admin — TRES BRASEROS" },
      { name: "description", content: "Panel de control de TRES BRASEROS." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function timeAgo(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  return `hace ${Math.round(m / 60)} h`;
}

function AdminPage() {
  const { loading, user, hasRole } = useAuth();
  const [orders, setOrders] = useState<AdminOrder[]>(MOCK_ORDERS);
  const [saturated, setSaturated] = useState(false);
  const [storeOpen, setStoreOpen] = useState(true);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Cargando…</div>;
  if (!user) return <Navigate to="/auth" />;
  if (!hasRole("super_admin") && !hasRole("admin") && !hasRole("gerente")) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 text-center">
        <div>
          <h1 className="font-display text-3xl mb-2">Sin acceso</h1>
          <p className="text-muted-foreground text-sm">Tu cuenta no tiene permisos de administrador.</p>
        </div>
      </div>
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
  const cancel = (id: string) =>
    setOrders((s) => s.map((o) => (o.id === id ? { ...o, status: "cancelado" } : o)));

  const newCount = orders.filter((o) => o.status === "nuevo").length;

  return (
    <main className="min-h-screen bg-background pb-16">
      <div className="max-w-7xl mx-auto px-4 pt-6 sm:pt-10">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs tracking-[0.3em] text-primary font-bold mb-1">PANEL DE CONTROL</p>
            <h1 className="font-display text-4xl sm:text-5xl tracking-wider">
              ADMIN <span className="text-gold-gradient">TRES BRASEROS</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {new Date().toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStoreOpen((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold transition-colors ${
                storeOpen ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                          : "bg-destructive/15 border-destructive/40 text-destructive"
              }`}
            >
              <Power className="w-4 h-4" />
              {storeOpen ? "Tienda abierta" : "Tienda cerrada"}
            </button>
            <button
              onClick={() => setSaturated((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold transition-colors ${
                saturated ? "bg-orange-500/20 border-orange-500/40 text-orange-300"
                          : "bg-card border-border text-muted-foreground hover:border-orange-500/40"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              {saturated ? "Saturación ON" : "Modo saturación"}
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <Kpi icon={<Receipt className="w-4 h-4" />} label="Ventas hoy" value={formatSoles(TODAY_METRICS.revenue)} />
          <Kpi icon={<TrendingUp className="w-4 h-4" />} label="Pedidos" value={`${TODAY_METRICS.orders}`} />
          <Kpi icon={<Timer className="w-4 h-4" />} label="Ticket promedio" value={formatSoles(TODAY_METRICS.avgTicket)} />
          <Kpi icon={<Users className="w-4 h-4" />} label="Clientes nuevos" value={`${TODAY_METRICS.newCustomers}`} />
        </div>

        <Tabs defaultValue="pedidos" className="w-full">
          <TabsList className="bg-card border border-border h-auto p-1 flex-wrap">
            <TabTrigger value="pedidos" icon={<Bell className="w-4 h-4" />} label="Pedidos" badge={newCount} />
            <TabTrigger value="cocina" icon={<ChefHat className="w-4 h-4" />} label="Cocina" />
            <TabTrigger value="menu" icon={<UtensilsCrossed className="w-4 h-4" />} label="Menú" />
            <TabTrigger value="repartidores" icon={<Bike className="w-4 h-4" />} label="Repartidores" />
            <TabTrigger value="marketing" icon={<Megaphone className="w-4 h-4" />} label="Marketing" />
            <TabTrigger value="metricas" icon={<BarChart3 className="w-4 h-4" />} label="Métricas" />
          </TabsList>

          {/* PEDIDOS */}
          <TabsContent value="pedidos" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {orders.map((o) => (
                <OrderCard key={o.id} order={o} onAdvance={() => advance(o.id)} onCancel={() => cancel(o.id)} />
              ))}
            </div>
          </TabsContent>

          {/* COCINA */}
          <TabsContent value="cocina" className="mt-6">
            <KitchenBoard orders={orders.filter((o) => ["nuevo", "cocina", "listo"].includes(o.status))} onAdvance={advance} />
          </TabsContent>

          {/* MENU */}
          <TabsContent value="menu" className="mt-6">
            <MenuAdmin />
          </TabsContent>

          {/* REPARTIDORES */}
          <TabsContent value="repartidores" className="mt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {MOCK_RIDERS.map((r) => <RiderCard key={r.id} rider={r} />)}
            </div>
          </TabsContent>

          {/* MARKETING */}
          <TabsContent value="marketing" className="mt-6">
            <MarketingPanel />
          </TabsContent>

          {/* METRICAS */}
          <TabsContent value="metricas" className="mt-6">
            <MetricsPanel />
          </TabsContent>
        </Tabs>

        <p className="text-xs text-muted-foreground mt-10 text-center">
          🔧 Modo demo · Datos simulados. Conecta Lovable Cloud para activar pedidos reales, login y persistencia.
        </p>
      </div>
    </main>
  );
}

/* ---------- Sub-components ---------- */

function Kpi({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">{icon}{label}</div>
        <div className="font-display text-2xl tracking-wide">{value}</div>
      </CardContent>
    </Card>
  );
}

function TabTrigger({ value, icon, label, badge }: { value: string; icon: React.ReactNode; label: string; badge?: number }) {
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

function OrderCard({ order, onAdvance, onCancel }: { order: AdminOrder; onAdvance: () => void; onCancel: () => void }) {
  const wa = `https://wa.me/${order.phone.replace(/\D/g, "")}`;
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
        <div className="flex gap-2 pt-2">
          <Button asChild variant="secondary" size="sm" className="flex-1">
            <a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="w-4 h-4" />WhatsApp</a>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <a href={`tel:${order.phone}`}><Phone className="w-4 h-4" /></a>
          </Button>
          {order.status !== "entregado" && order.status !== "cancelado" && (
            <>
              <Button size="sm" onClick={onAdvance} className="flex-1"><CheckCircle2 className="w-4 h-4" />Avanzar</Button>
              <Button size="sm" variant="destructive" onClick={onCancel}><X className="w-4 h-4" /></Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function KitchenBoard({ orders, onAdvance }: { orders: AdminOrder[]; onAdvance: (id: string) => void }) {
  const cols: { key: OrderStatus; title: string }[] = [
    { key: "nuevo", title: "🔔 Nuevos" },
    { key: "cocina", title: "🔥 En la brasa" },
    { key: "listo", title: "✅ Listos" },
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
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-display text-base">{o.code}</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(o.createdAt)}</span>
                  </div>
                  <ul className="text-sm space-y-0.5">
                    {o.items.map((it, i) => (
                      <li key={i}><span className="text-primary font-bold">{it.qty}×</span> {it.name}{it.notes && <em className="text-muted-foreground text-xs block ml-4">→ {it.notes}</em>}</li>
                    ))}
                  </ul>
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
  const [products, setProducts] = useState(PRODUCTS.map((p) => ({ ...p })));
  const toggle = (id: string) => setProducts((s) => s.map((p) => p.id === id ? { ...p, available: !p.available } : p));
  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">Activa o pausa productos en tiempo real.</p>
        <Button size="sm"><Plus className="w-4 h-4" />Nuevo producto</Button>
      </div>
      <div className="bg-card border border-border rounded-xl divide-y divide-border">
        {products.map((p) => (
          <div key={p.id} className="flex items-center gap-4 p-4">
            <img src={p.image} alt={p.name} className="w-16 h-16 rounded-lg object-cover" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="font-display text-lg tracking-wide">{p.name}</h4>
                {p.category === "semana" && <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full font-bold">SEMANA</span>}
              </div>
              <p className="text-xs text-muted-foreground line-clamp-1">{p.description}</p>
            </div>
            <div className="text-right">
              <div className="font-display text-lg text-gold-gradient">{formatSoles(p.price)}</div>
            </div>
            <button
              onClick={() => toggle(p.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                p.available ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                            : "bg-destructive/15 text-destructive border-destructive/40"
              }`}
            >
              {p.available ? "Disponible" : "Pausado"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function RiderCard({ rider }: { rider: typeof MOCK_RIDERS[number] }) {
  const wa = `https://wa.me/${rider.phone.replace(/\D/g, "")}`;
  const colors = {
    "disponible": "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    "en-ruta": "bg-orange-500/15 text-orange-300 border-orange-500/40",
    "offline": "bg-muted text-muted-foreground border-border",
  };
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center font-display text-xl">
          {rider.name[0]}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold">{rider.name}</h4>
            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${colors[rider.status]}`}>{rider.status}</span>
          </div>
          <p className="text-xs text-muted-foreground">⭐ {rider.rating} · {rider.todayDeliveries} entregas hoy · {rider.vehicle}</p>
        </div>
        <Button asChild variant="secondary" size="icon"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="w-4 h-4" /></a></Button>
        <Button asChild variant="secondary" size="icon"><a href={`tel:${rider.phone}`}><Phone className="w-4 h-4" /></a></Button>
      </CardContent>
    </Card>
  );
}

function MarketingPanel() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="font-display tracking-wider">Cupones activos</CardTitle>
          <CardDescription>Crea descuentos y mide su uso.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {MOCK_COUPONS.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
              <div>
                <div className="font-mono font-bold text-primary">{c.code}</div>
                <div className="text-xs text-muted-foreground">
                  {c.type === "porcentaje" && `${c.value}% off`}
                  {c.type === "monto" && `${formatSoles(c.value)} off`}
                  {c.type === "envio" && "Envío gratis"} · {c.uses} usos
                </div>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${c.active ? "bg-emerald-500/15 text-emerald-300" : "bg-muted text-muted-foreground"}`}>
                {c.active ? "Activo" : "Inactivo"}
              </span>
            </div>
          ))}
          <Button className="w-full mt-2"><Plus className="w-4 h-4" />Crear cupón</Button>
        </CardContent>
      </Card>
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="font-display tracking-wider">Automatizaciones</CardTitle>
          <CardDescription>Mensajes que se envían solos.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Auto title="Cumpleaños" desc="Cupón -20% el día del cumple" on />
          <Auto title="Cliente dormido" desc="Si no pide en 21 días → BRASA10" on />
          <Auto title="Carrito abandonado" desc="Recordatorio a los 30 min" on={false} />
          <Auto title="Pedido entregado" desc="Pide reseña + foto al cliente" on />
        </CardContent>
      </Card>
    </div>
  );
}

function Auto({ title, desc, on }: { title: string; desc: string; on: boolean }) {
  return (
    <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
      <div>
        <div className="font-semibold text-sm">{title}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${on ? "bg-emerald-500/15 text-emerald-300" : "bg-muted text-muted-foreground"}`}>
        {on ? "ON" : "OFF"}
      </span>
    </div>
  );
}

function MetricsPanel() {
  const data = useMemo(() => [40, 65, 35, 80, 60, 90, 75], []);
  const max = Math.max(...data);
  const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-2 bg-card border-border">
        <CardHeader>
          <CardTitle className="font-display tracking-wider">Ventas últimos 7 días</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-3 h-48">
            {data.map((v, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full bg-gradient-to-t from-primary to-orange-500 rounded-t-md transition-all"
                     style={{ height: `${(v / max) * 100}%` }} />
                <span className="text-xs text-muted-foreground">{days[i]}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="font-display tracking-wider">Operación</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Row label="Tiempo cocina prom." value={`${TODAY_METRICS.avgPrepMin} min`} />
          <Row label="Tiempo entrega prom." value={`${TODAY_METRICS.avgDeliveryMin} min`} />
          <Row label="Tasa de cancelación" value={`${TODAY_METRICS.cancelRate}%`} />
          <Row label="Top burger semana" value="Triple Fuego" />
          <Row label="Recompra 30d" value="38%" />
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border pb-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
