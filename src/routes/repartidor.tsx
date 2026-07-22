import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, useCallback } from "react";
import { Bike, Phone, MapPin, CheckCircle2, Truck, LogOut, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { formatSoles } from "@/data/menu";
import {
  listRiderOrders,
  updateRiderStatus,
  validateDeliveryCode,
  updateRiderLocation,
} from "@/lib/rider.functions";

export const Route = createFileRoute("/repartidor")({
  head: () => ({
    meta: [
      { title: "Repartidor — TRES BRASEROS" },
      { name: "description", content: "Panel del repartidor: pedidos asignados y validación de entrega." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RepartidorPage,
});

type RiderOrder = {
  id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  total: number;
  status: string;
  assigned_at: string | null;
  picked_up_at: string | null;
};

function RepartidorPage() {
  const { user, roles, loading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [busy, setBusy] = useState(false);
  const [codes, setCodes] = useState<Record<string, string>>({});

  const list = useServerFn(listRiderOrders);
  const setStatus = useServerFn(updateRiderStatus);
  const validate = useServerFn(validateDeliveryCode);
  const sendLoc = useServerFn(updateRiderLocation);

  const load = useCallback(async () => {
    try {
      const res = await list();
      setOrders(res.orders as RiderOrder[]);
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudo cargar los pedidos");
    }
  }, [list]);

  useEffect(() => {
    if (loading) return;
    if (!user) return void navigate({ to: "/personal" });
    if (!roles.includes("repartidor") && !roles.includes("super_admin")) {
      toast.error("Solo repartidores pueden acceder");
      return void navigate({ to: "/" });
    }
    void load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [loading, user, roles, navigate, load]);

  // GPS broadcast for active en-route orders
  useEffect(() => {
    const active = orders.filter((o) => o.status === "camino");
    if (active.length === 0 || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        active.forEach((o) => {
          void sendLoc({ data: { order_id: o.id, latitude: pos.coords.latitude, longitude: pos.coords.longitude } }).catch(() => {});
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 15000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [orders, sendLoc]);

  const markEnRoute = async (id: string) => {
    setBusy(true);
    try {
      await setStatus({ data: { order_id: id, status: "camino" } });
      toast.success("En camino");
      await load();
    } catch (e: any) { toast.error(e?.message ?? "Error"); }
    setBusy(false);
  };

  const confirmDelivery = async (id: string) => {
    const code = (codes[id] ?? "").trim();
    if (code.length !== 4) return toast.error("El código debe tener 4 dígitos");
    setBusy(true);
    try {
      await validate({ data: { order_id: id, code } });
      toast.success("Entrega confirmada ✔");
      setCodes((c) => ({ ...c, [id]: "" }));
      await load();
    } catch (e: any) { toast.error(e?.message ?? "Código incorrecto"); }
    setBusy(false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/personal" });
  };

  if (loading) return <main className="min-h-screen flex items-center justify-center text-muted-foreground">Cargando…</main>;

  return (
    <main className="min-h-screen bg-background pb-24">
      <div className="max-w-2xl mx-auto px-4 pt-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Bike className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl tracking-wide">REPARTIDOR</h1>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={load} className="p-2 rounded-full border border-border hover:bg-secondary"><RefreshCw className="w-4 h-4" /></button>
            <button onClick={signOut} className="p-2 rounded-full border border-border hover:bg-secondary"><LogOut className="w-4 h-4" /></button>
          </div>
        </div>

        {orders.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            <Truck className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p>Sin pedidos asignados por ahora.</p>
          </div>
        )}

        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="bg-card border border-border rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-display text-lg tracking-wide">{o.customer_name}</p>
                  <p className="text-xs text-muted-foreground">#{o.id.slice(0, 8)}</p>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-secondary uppercase">{o.status}</span>
              </div>
              <a href={`tel:${o.customer_phone}`} className="flex items-center gap-2 text-sm text-primary">
                <Phone className="w-4 h-4" /> {o.customer_phone}
              </a>
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                <span>{o.delivery_address}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-display text-xl text-gold-gradient">{formatSoles(o.total)}</span>
                {o.status === "asignado" && (
                  <button disabled={busy} onClick={() => markEnRoute(o.id)} className="bg-primary text-primary-foreground font-bold px-4 py-2 rounded-full text-sm">
                    Salir a entregar
                  </button>
                )}
              </div>

              {o.status === "camino" && (
                <div className="border-t border-border pt-3 space-y-2">
                  <label className="text-xs text-muted-foreground">Código de 4 dígitos del cliente</label>
                  <div className="flex gap-2">
                    <input
                      inputMode="numeric"
                      maxLength={4}
                      value={codes[o.id] ?? ""}
                      onChange={(e) => setCodes((c) => ({ ...c, [o.id]: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                      className="flex-1 bg-input border border-border rounded-xl px-3 py-3 text-center font-display text-2xl tracking-[0.4em]"
                      placeholder="0000"
                    />
                    <button disabled={busy} onClick={() => confirmDelivery(o.id)} className="bg-gold-gradient text-background font-bold px-4 rounded-xl flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Entregar
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
