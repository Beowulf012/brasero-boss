import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { ShoppingBag, Flame, LayoutDashboard, LogIn, LogOut, Shield } from "lucide-react";
import { useCart, useMounted } from "@/lib/cart-store";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function Header() {
  const { count } = useCart();
  const mounted = useMounted();
  const { location } = useRouterState();
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const onWelcome = location.pathname === "/";
  const onAuth = location.pathname === "/auth";

  if (onWelcome || onAuth) return null;

  const isAdmin = hasRole("super_admin") || hasRole("admin") || hasRole("gerente");

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Sesión cerrada");
    navigate({ to: "/menu" });
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/80 border-b border-border/50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/menu" className="flex items-center gap-2 group">
          <Flame className="w-6 h-6 text-primary group-hover:scale-110 transition-transform" />
          <span className="font-display text-2xl tracking-wider">
            TRES <span className="text-gold-gradient">BRASEROS</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary hover:bg-accent transition-colors"
              title="Panel admin"
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="text-sm font-semibold hidden sm:inline">Admin</span>
            </Link>
          )}

          {!user && (
            <Link
              to="/personal"
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary hover:bg-accent transition-colors"
              title="Acceso a personal"
            >
              <Shield className="w-5 h-5" />
              <span className="text-sm font-semibold hidden md:inline">Personal</span>
            </Link>
          )}

          {user ? (
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary hover:bg-accent transition-colors"
              title="Cerrar sesión"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-semibold hidden sm:inline">Salir</span>
            </button>
          ) : (
            <Link
              to="/auth"
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary hover:bg-accent transition-colors"
            >
              <LogIn className="w-5 h-5" />
              <span className="text-sm font-semibold hidden sm:inline">Entrar</span>
            </Link>
          )}

          <Link
            to="/cart"
            className="relative flex items-center gap-2 px-4 py-2 rounded-full bg-secondary hover:bg-accent transition-colors"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="text-sm font-semibold hidden sm:inline">Mi pedido</span>
            {mounted && count > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-gold">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
