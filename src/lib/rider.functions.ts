import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const validateSchema = z.object({
  order_id: z.string().uuid(),
  code: z.string().trim().length(4),
});

const statusSchema = z.object({
  order_id: z.string().uuid(),
  status: z.enum(["camino", "entregado"]),
});

const locationSchema = z.object({
  order_id: z.string().uuid(),
  latitude: z.number(),
  longitude: z.number(),
});

async function getRiderStaffId(admin: any, userId: string): Promise<string> {
  const { data, error } = await admin
    .from("staff_members")
    .select("id, role, status")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Response(error.message, { status: 500 });
  if (!data || data.role !== "repartidor" || data.status !== "activo") {
    throw new Response("No autorizado como repartidor activo", { status: 403 });
  }
  return data.id;
}

export const listRiderOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const staffId = await getRiderStaffId(supabaseAdmin, context.userId);
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("id, customer_name, customer_phone, delivery_address, total, status, created_at, assigned_at, picked_up_at, delivery_latitude, delivery_longitude")
      .eq("assigned_rider_id", staffId)
      .in("status", ["asignado", "camino"])
      .order("assigned_at", { ascending: true });
    if (error) throw new Response(error.message, { status: 500 });
    return { orders: data ?? [] };
  });

export const updateRiderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => statusSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const staffId = await getRiderStaffId(supabaseAdmin, context.userId);
    const patch: { status: "camino" | "entregado"; picked_up_at?: string } = { status: data.status };
    if (data.status === "camino") patch.picked_up_at = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("orders")
      .update(patch)
      .eq("id", data.order_id)
      .eq("assigned_rider_id", staffId);
    if (error) throw new Response(error.message, { status: 500 });
    return { ok: true };
  });

export const validateDeliveryCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => validateSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const staffId = await getRiderStaffId(supabaseAdmin, context.userId);
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("id, delivery_code, status, assigned_rider_id")
      .eq("id", data.order_id)
      .maybeSingle();
    if (error) throw new Response(error.message, { status: 500 });
    if (!order) throw new Response("Pedido no encontrado", { status: 404 });
    if (order.assigned_rider_id !== staffId) throw new Response("Este pedido no es tuyo", { status: 403 });
    if (order.status === "entregado") throw new Response("Ya entregado", { status: 409 });
    if (!order.delivery_code || order.delivery_code !== data.code) {
      throw new Response("Código incorrecto", { status: 400 });
    }
    const { error: upErr } = await supabaseAdmin
      .from("orders")
      .update({ status: "entregado", delivered_at: new Date().toISOString() })
      .eq("id", data.order_id);
    if (upErr) throw new Response(upErr.message, { status: 500 });
    return { ok: true };
  });

export const updateRiderLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => locationSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const staffId = await getRiderStaffId(supabaseAdmin, context.userId);
    const { error } = await supabaseAdmin
      .from("orders")
      .update({ delivery_latitude: data.latitude, delivery_longitude: data.longitude })
      .eq("id", data.order_id)
      .eq("assigned_rider_id", staffId);
    if (error) throw new Response(error.message, { status: 500 });
    return { ok: true };
  });
