import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flame, MapPin, CheckCircle2, Clock, Bike, ChefHat } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatSoles } from "@/data/menu";

export const Route = createFileRoute("/pedido/$orderId")({
  head: () => ({
    meta: [
      { title: "Seguimiento de pedido — TRES BRASEROS" },
      { name: "description", content: "Sigue tu pedido en tiempo real." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TrackingPage,
});

type OrderRow = {
  id: string;
  status: string;
  delivery_code: string | null;
  delivery_address: string;
  total: number;
  customer_name: string;
  delivery_latitude: number | null;
  delivery_longitude: number | null;
};

const STEPS = [
  { key: "pendiente_aprobacion", label: "Recibido", icon: Clock },
  { key: "aprobado", label: "Aprobado", icon: CheckCircle2 },
  { key: "cocina", label: "En cocina", icon: ChefHat },
  { key: "listo", label: "Listo", icon: Flame },
  { key: "asignado", label: "Repartidor asignado", icon: Bike },
  { key: "camino", label: "En camino", icon: MapPin },
  { key: "entregado", label: "Entregado", icon: CheckCircle2 },
];

function TrackingPage() {
  const { orderId } = Route.useParams();
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data } = await supabase
        .from("orders")
        .select("id, status, delivery_code, delivery_address, total, customer_name, delivery_latitude, delivery_longitude")
        .eq("id", orderId)
        .maybeSingle();
      if (active) { setOrder((data as OrderRow) ?? null); setLoading(false); }
    };
    void load();
    const channel = supabase
      .channel(`order:${orderId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` }, (payload) => {
        if (active) setOrder(payload.new as OrderRow);
      })
      .subscribe();
    const t = setInterval(load, 15000);
    return () => { active = false; clearInterval(t); supabase.removeChannel(channel); };
  }, [orderId]);

  if (loading) return <main className="min-h-screen flex items-center justify-center text-muted-foreground">Cargando pedido…</main>;
  if (!order) return (
    <main className="min-h-screen flex items-center justify-center px-6 text-center">
      <div>
        <p className="text-muted-foreground mb-4">No encontramos ese pedido.</p>
        <Link to="/menu" className="text-primary underline">Volver al menú</Link>
      </div>
    </main>
  );

  const currentIdx = STEPS.findIndex((s) => s.key === order.status);
  return (
    <main className="min-h-screen bg-fire-gradient pb-16">
      <div className="max-w-2xl mx-auto px-4 pt-6">
        <h1 className="font-display text-3xl sm:text-4xl tracking-wide mb-1">SEGUIMIENTO</h1>
        <p className="text-xs text-muted-foreground mb-6">Pedido #{order.id.slice(0, 8)}</p>

        {order.delivery_code && order.status !== "entregado" && (
          <div className="bg-card border border-primary/40 rounded-2xl p-5 mb-6 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Tu código de entrega</p>
            <p className="font-display text-5xl text-gold-gradient tracking-[0.5em] mt-2">{order.delivery_code}</p>
            <p className="text-xs text-muted-foreground mt-3">Compártelo solo con el repartidor al recibir.</p>
          </div>
        )}

        <ol className="space-y-3 mb-6">
          {STEPS.map((s, i) => {
            const done = i <= currentIdx;
            const Icon = s.icon;
            return (
              <li key={s.key} className={`flex items-center gap-3 rounded-xl p-3 border ${done ? "border-primary/40 bg-primary/5" : "border-border bg-card/50"}`}>
                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${done ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className={done ? "font-semibold" : "text-muted-foreground"}>{s.label}</span>
              </li>
            );
          })}
        </ol>

        <div className="bg-card border border-border rounded-2xl p-4 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Cliente</span><span>{order.customer_name}</span></div>
          <div className="flex justify-between gap-4"><span className="text-muted-foreground shrink-0">Dirección</span><span className="text-right">{order.delivery_address}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Total</span><span className="font-display text-lg text-gold-gradient">{formatSoles(order.total)}</span></div>
        </div>
      </div>
    </main>
  );
}
