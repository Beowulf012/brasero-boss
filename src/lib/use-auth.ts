import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "super_admin" | "admin" | "gerente" | "cocina" | "repartidor" | "cliente";

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!active) return;
      setSession(s);
      setUser(s?.user ?? null);
      setLoading(true);
      if (s?.user) {
        setTimeout(() => void fetchRoles(s.user.id).finally(() => active && setLoading(false)), 0);
      } else {
        setRoles([]);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!active) return;
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) fetchRoles(s.user.id).finally(() => active && setLoading(false));
      else setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function fetchRoles(userId: string) {
    const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    if (error) {
      setRoles([]);
      return;
    }
    setRoles((data ?? []).map((r: { role: AppRole }) => r.role));
  }

  const hasRole = (r: AppRole) => roles.includes(r);
  const isStaff = roles.some((r) => r !== "cliente");

  return { session, user, roles, loading, hasRole, isStaff };
}
