/**
 * E2E del ciclo completo de pedido de TRES BRASEROS:
 *   crear pedido (cliente) -> aprobar/asignar (admin) -> salir a entregar (repartidor)
 *   -> validar código de 4 dígitos -> entregado
 *
 * Ejecuta contra el backend real usando la service role key (solo en el entorno de
 * desarrollo/CI, nunca en el navegador). Limpia todos los datos que crea.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.SUPABASE_URL!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY!;

const admin = createClient(URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function anonClient() {
  return createClient(URL, PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const stamp = Date.now();
const CUSTOMER_EMAIL = `e2e.cliente.${stamp}@trebraseros.test`;
const RIDER_EMAIL = `e2e.rider.${stamp}@trebraseros.test`;
const PASSWORD = `E2e!${stamp}aA`;

const ids = {
  store: "",
  category: "",
  product: "",
  customerUser: "",
  riderUser: "",
  staff: "",
  order: "",
};

/** Simula la validación del código tal como lo hace el server fn del repartidor. */
async function validateDeliveryCode(orderId: string, staffId: string, code: string) {
  const { data: order, error } = await admin
    .from("orders")
    .select("id, delivery_code, status, assigned_rider_id")
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!order) return { ok: false as const, reason: "not_found" };
  if (order.assigned_rider_id !== staffId) return { ok: false as const, reason: "not_yours" };
  if (order.status === "entregado") return { ok: false as const, reason: "already_delivered" };
  if (!order.delivery_code || order.delivery_code !== code) {
    return { ok: false as const, reason: "wrong_code" };
  }
  const { error: upErr } = await admin
    .from("orders")
    .update({ status: "entregado", delivered_at: new Date().toISOString() })
    .eq("id", orderId);
  if (upErr) throw new Error(upErr.message);
  return { ok: true as const };
}

let customer: SupabaseClient;

beforeAll(async () => {
  expect(URL, "SUPABASE_URL debe estar definido").toBeTruthy();
  expect(SERVICE_KEY, "SUPABASE_SERVICE_ROLE_KEY debe estar definido").toBeTruthy();

  // Tienda + catálogo mínimo
  const { data: store, error: sErr } = await admin
    .from("stores")
    .insert({ name: `E2E Store ${stamp}`, city: "Lima", country: "PE", currency: "PEN" })
    .select("id")
    .single();
  if (sErr) throw new Error(`store: ${sErr.message}`);
  ids.store = store.id;

  const { data: cat, error: cErr } = await admin
    .from("menu_categories")
    .insert({ store_id: ids.store, name: "E2E Burgers", slug: `e2e-burgers-${stamp}` })
    .select("id")
    .single();
  if (cErr) throw new Error(`category: ${cErr.message}`);
  ids.category = cat.id;

  const { data: prod, error: pErr } = await admin
    .from("products")
    .insert({
      store_id: ids.store,
      category_id: ids.category,
      name: "E2E Brasa Burger",
      description: "Hamburguesa de prueba",
      price: 24,
      kind: "single",
    })
    .select("id, price")
    .single();
  if (pErr) throw new Error(`product: ${pErr.message}`);
  ids.product = prod.id;

  // Usuarios: cliente y repartidor
  const { data: cu, error: cuErr } = await admin.auth.admin.createUser({
    email: CUSTOMER_EMAIL,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Cliente E2E" },
  });
  if (cuErr) throw new Error(`customer user: ${cuErr.message}`);
  ids.customerUser = cu.user!.id;

  const { data: ru, error: ruErr } = await admin.auth.admin.createUser({
    email: RIDER_EMAIL,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Repartidor E2E" },
  });
  if (ruErr) throw new Error(`rider user: ${ruErr.message}`);
  ids.riderUser = ru.user!.id;

  await admin.from("user_roles").insert({ user_id: ids.riderUser, role: "repartidor" });

  const { data: staff, error: stErr } = await admin
    .from("staff_members")
    .insert({
      user_id: ids.riderUser,
      store_id: ids.store,
      employee_number: `E2E-${stamp}`,
      dni: String(stamp).slice(-8),
      full_name: "Repartidor E2E",
      phone: "999999999",
      role: "repartidor",
      status: "activo",
    })
    .select("id")
    .single();
  if (stErr) throw new Error(`staff: ${stErr.message}`);
  ids.staff = staff.id;

  // Sesión real del cliente (RLS aplicada)
  customer = anonClient();
  const { error: signInErr } = await customer.auth.signInWithPassword({
    email: CUSTOMER_EMAIL,
    password: PASSWORD,
  });
  if (signInErr) throw new Error(`sign in: ${signInErr.message}`);
});

afterAll(async () => {
  if (ids.order) {
    await admin.from("order_items").delete().eq("order_id", ids.order);
    await admin.from("orders").delete().eq("id", ids.order);
  }
  await admin.from("staff_members").delete().eq("id", ids.staff || "00000000-0000-0000-0000-000000000000");
  await admin.from("products").delete().eq("id", ids.product || "00000000-0000-0000-0000-000000000000");
  await admin.from("menu_categories").delete().eq("id", ids.category || "00000000-0000-0000-0000-000000000000");
  await admin.from("stores").delete().eq("id", ids.store || "00000000-0000-0000-0000-000000000000");
  if (ids.customerUser) await admin.auth.admin.deleteUser(ids.customerUser);
  if (ids.riderUser) await admin.auth.admin.deleteUser(ids.riderUser);
});

describe("ciclo completo del pedido", () => {
  it("el perfil y el rol cliente se crean automáticamente al registrarse", async () => {
    const { data: profile } = await admin
      .from("profiles")
      .select("id, email")
      .eq("id", ids.customerUser)
      .maybeSingle();
    expect(profile?.email).toBe(CUSTOMER_EMAIL);

    const { data: roles } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", ids.customerUser);
    expect(roles?.map((r) => r.role)).toContain("cliente");
  });

  it("1. el cliente crea el pedido y recibe un código de entrega de 4 dígitos", async () => {
    const { data: order, error } = await customer
      .from("orders")
      .insert({
        store_id: ids.store,
        customer_id: ids.customerUser,
        customer_name: "Cliente E2E",
        customer_phone: "988888888",
        customer_email: CUSTOMER_EMAIL,
        delivery_address: "Av. Prueba 123, Lima",
        payment: "efectivo",
        subtotal: 24,
        delivery_fee: 6,
        total: 30,
        status: "pendiente_aprobacion",
      })
      .select("id, delivery_code, status")
      .single();

    expect(error, error?.message).toBeNull();
    expect(order!.status).toBe("pendiente_aprobacion");
    expect(order!.delivery_code).toMatch(/^\d{4}$/);
    ids.order = order!.id;

    const { error: itemsErr } = await customer.from("order_items").insert({
      order_id: ids.order,
      product_id: ids.product,
      product_name: "E2E Brasa Burger",
      quantity: 1,
      unit_price: 24,
      line_total: 24,
    });
    expect(itemsErr, itemsErr?.message).toBeNull();
  });

  it("el cliente puede leer su pedido y no los de otros", async () => {
    const { data: mine, error } = await customer
      .from("orders")
      .select("id, delivery_code")
      .eq("id", ids.order)
      .maybeSingle();
    expect(error, error?.message).toBeNull();
    expect(mine?.id).toBe(ids.order);

    const { data: others } = await customer
      .from("orders")
      .select("id")
      .neq("customer_id", ids.customerUser);
    expect(others ?? []).toHaveLength(0);
  });

  it("2. el admin aprueba y asigna el pedido al repartidor", async () => {
    const { error } = await admin
      .from("orders")
      .update({
        status: "asignado",
        approved_at: new Date().toISOString(),
        assigned_rider_id: ids.staff,
        assigned_at: new Date().toISOString(),
      })
      .eq("id", ids.order);
    expect(error, error?.message).toBeNull();

    const { data } = await admin
      .from("orders")
      .select("status, assigned_rider_id")
      .eq("id", ids.order)
      .single();
    expect(data.status).toBe("asignado");
    expect(data.assigned_rider_id).toBe(ids.staff);
  });

  it("3. el repartidor ve el pedido asignado y sale a entregar", async () => {
    const { data: assigned } = await admin
      .from("orders")
      .select("id, status")
      .eq("assigned_rider_id", ids.staff)
      .in("status", ["asignado", "camino"]);
    expect(assigned?.map((o) => o.id)).toContain(ids.order);

    const { error } = await admin
      .from("orders")
      .update({ status: "camino", picked_up_at: new Date().toISOString() })
      .eq("id", ids.order)
      .eq("assigned_rider_id", ids.staff);
    expect(error, error?.message).toBeNull();
  });

  it("4. un código incorrecto no marca el pedido como entregado", async () => {
    const { data: before } = await admin
      .from("orders")
      .select("delivery_code")
      .eq("id", ids.order)
      .single();
    const wrong = before.delivery_code === "0000" ? "1111" : "0000";

    const res = await validateDeliveryCode(ids.order, ids.staff, wrong);
    expect(res.ok).toBe(false);

    const { data: after } = await admin
      .from("orders")
      .select("status")
      .eq("id", ids.order)
      .single();
    expect(after.status).toBe("camino");
  });

  it("un repartidor ajeno no puede validar el pedido", async () => {
    const { data: order } = await admin
      .from("orders")
      .select("delivery_code")
      .eq("id", ids.order)
      .single();
    const res = await validateDeliveryCode(
      ids.order,
      "00000000-0000-0000-0000-000000000000",
      order.delivery_code!,
    );
    expect(res).toEqual({ ok: false, reason: "not_yours" });
  });

  it("5. el código correcto marca el pedido como entregado", async () => {
    const { data: order } = await admin
      .from("orders")
      .select("delivery_code")
      .eq("id", ids.order)
      .single();

    const res = await validateDeliveryCode(ids.order, ids.staff, order.delivery_code!);
    expect(res.ok).toBe(true);

    const { data: after } = await admin
      .from("orders")
      .select("status, delivered_at")
      .eq("id", ids.order)
      .single();
    expect(after.status).toBe("entregado");
    expect(after.delivered_at).toBeTruthy();
  });

  it("no se puede volver a entregar un pedido ya entregado", async () => {
    const { data: order } = await admin
      .from("orders")
      .select("delivery_code")
      .eq("id", ids.order)
      .single();
    const res = await validateDeliveryCode(ids.order, ids.staff, order.delivery_code!);
    expect(res).toEqual({ ok: false, reason: "already_delivered" });
  });

  it("un visitante anónimo no puede leer pedidos", async () => {
    const guest = anonClient();
    const { data } = await guest.from("orders").select("id").eq("id", ids.order);
    expect(data ?? []).toHaveLength(0);
  });
});
