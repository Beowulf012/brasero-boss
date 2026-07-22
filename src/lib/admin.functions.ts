import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const STAFF_ROLES = ["admin", "gerente", "cocina", "repartidor", "cliente"] as const;
const MANAGER_ROLES = ["super_admin", "admin", "gerente"];

const createStaffSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  dni: z.string().trim().min(8).max(16),
  phone: z.string().trim().min(6).max(24),
  employee_number: z.string().trim().min(1).max(40),
  photo_url: z.string().trim().url().optional().or(z.literal("")),
  login_email: z.string().trim().email().max(255),
  password: z.string().min(8).max(72),
  role: z.enum(STAFF_ROLES),
  store_id: z.string().uuid().optional().or(z.literal("")),
  permissions: z.array(z.string().trim().min(1).max(60)).max(30),
  can_take_orders: z.boolean(),
});

const updateStaffSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().nullable(),
  role: z.enum(STAFF_ROLES),
  status: z.enum(["activo", "inactivo", "suspendido"]),
  permissions: z.array(z.string().trim().min(1).max(60)).max(30),
  can_take_orders: z.boolean(),
});

const resetPasswordSchema = z.object({
  user_id: z.string().uuid(),
  password: z.string().min(8).max(72),
});

const deleteStaffSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().nullable(),
});

async function requireManager(admin: any, userId: string) {
  const { data, error } = await admin.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw new Response(error.message, { status: 500 });
  const roles = (data ?? []).map((r: { role: string }) => r.role);
  if (!roles.some((role: string) => MANAGER_ROLES.includes(role))) {
    throw new Response("No tienes permiso para administrar personal", { status: 403 });
  }
  return roles;
}

export const createStaffAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => createStaffSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await requireManager(supabaseAdmin, context.userId);

    const email = data.login_email.toLowerCase();
    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name, phone: data.phone, staff_role: data.role },
    });

    if (createError || !created.user) {
      throw new Response(createError?.message ?? "No se pudo crear el acceso del personal", { status: 400 });
    }

    const userId = created.user.id;
    const cleanPermissions = data.permissions.map((p) => p.trim()).filter(Boolean);

    const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
      id: userId,
      email,
      full_name: data.full_name,
      phone: data.phone,
      avatar_url: data.photo_url || null,
    });
    if (profileError) throw new Response(profileError.message, { status: 500 });

    const { error: roleError } = await supabaseAdmin.from("user_roles").upsert([
      { user_id: userId, role: "cliente" },
      { user_id: userId, role: data.role },
    ]);
    if (roleError) throw new Response(roleError.message, { status: 500 });

    const { error: staffError } = await supabaseAdmin.from("staff_members").insert({
      user_id: userId,
      login_email: email,
      auth_login_enabled: true,
      created_by: context.userId,
      full_name: data.full_name,
      dni: data.dni,
      phone: data.phone,
      employee_number: data.employee_number,
      photo_url: data.photo_url || null,
      role: data.role,
      store_id: data.store_id || null,
      permissions: cleanPermissions,
      can_take_orders: data.can_take_orders,
    });
    if (staffError) throw new Response(staffError.message, { status: 500 });

    return { ok: true };
  });

export const updateStaffAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => updateStaffSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await requireManager(supabaseAdmin, context.userId);

    const { error: staffError } = await supabaseAdmin
      .from("staff_members")
      .update({
        role: data.role,
        status: data.status,
        permissions: data.permissions,
        can_take_orders: data.can_take_orders,
      })
      .eq("id", data.id);
    if (staffError) throw new Response(staffError.message, { status: 500 });

    if (data.user_id) {
      await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", data.user_id)
        .in("role", ["admin", "gerente", "cocina", "repartidor"]);

      if (data.status === "activo" && data.role !== "cliente") {
        const { error: roleError } = await supabaseAdmin
          .from("user_roles")
          .upsert({ user_id: data.user_id, role: data.role });
        if (roleError) throw new Response(roleError.message, { status: 500 });
      }
    }

    return { ok: true };
  });

export const resetStaffPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => resetPasswordSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await requireManager(supabaseAdmin, context.userId);
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.user_id, { password: data.password });
    if (error) throw new Response(error.message, { status: 400 });
    return { ok: true };
  });

export const deleteStaffAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => deleteStaffSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await requireManager(supabaseAdmin, context.userId);
    await supabaseAdmin.from("staff_members").delete().eq("id", data.id);
    if (data.user_id) {
      await supabaseAdmin.from("user_roles").delete().eq("user_id", data.user_id).in("role", ["admin", "gerente", "cocina", "repartidor"]);
      await supabaseAdmin.auth.admin.deleteUser(data.user_id).catch(() => {});
    }
    return { ok: true };
  });
