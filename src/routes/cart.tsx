import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Trash2, ShoppingBag, Flame } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart, useMounted, cartStore, calcLinePrice } from "@/lib/cart-store";
import { useAuth } from "@/lib/use-auth";
import { formatSoles } from "@/data/menu";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Mi pedido — TRES BRASEROS" },
      { name: "description", content: "Revisa tu pedido antes de confirmar." },
    ],
  }),
  component: CartPage,
});

const DELIVERY_FEE = 6;

function CartPage() {
  const { items, total } = useCart();
  const mounted = useMounted();
  const { user } = useAuth();
  const navigate = useNavigate();
  const grand = total + (items.length > 0 ? DELIVERY_FEE : 0);

  if (!mounted) return null;

  if (items.length === 0) {
    return (
      <main className="bg-fire-gradient min-h-screen flex items-center justify-center px-6">
        <div className="text-center max-w-sm">
          <div className="inline-flex w-20 h-20 rounded-full bg-card items-center justify-center mb-6">
            <ShoppingBag className="w-9 h-9 text-muted-foreground" />
          </div>
          <h1 className="font-display text-4xl tracking-wide">TU PEDIDO ESTÁ VACÍO</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Llena el brasero con tus burgers favoritas.
          </p>
          <Link
            to="/menu"
            className="inline-block mt-8 bg-gold-gradient text-background font-bold px-8 py-3 rounded-full shadow-gold"
          >
            VER MENÚ
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-fire-gradient min-h-screen pb-32">
      <div className="max-w-2xl mx-auto px-4 pt-6">
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide mb-6">
          MI <span className="text-gold-gradient">PEDIDO</span>
        </h1>

        <ul className="space-y-3">
          <AnimatePresence>
            {items.map((it) => (
              <motion.li
                key={it.lineId}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 100 }}
                className="flex gap-3 bg-card rounded-2xl p-3 border border-border/50"
              >
                <img src={it.image} alt={it.name} className="w-20 h-20 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg tracking-wide truncate">{it.name}</h3>
                    <button
                      onClick={() => cartStore.remove(it.lineId)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      aria-label="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {it.removedIngredients.length > 0 && (
                    <p className="text-xs text-destructive/80 mt-0.5">
                      Sin: {it.removedIngredients.join(", ")}
                    </p>
                  )}
                  {it.toppings.length > 0 && (
                    <p className="text-xs text-primary/80 mt-0.5">
                      + {it.toppings.map((t) => t.name).join(", ")}
                    </p>
                  )}
                  {it.notes && (
                    <p className="text-xs text-muted-foreground italic mt-0.5">"{it.notes}"</p>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center bg-secondary rounded-full text-sm">
                      <button
                        onClick={() => cartStore.updateQty(it.lineId, it.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center"
                      >
                        −
                      </button>
                      <span className="w-6 text-center font-bold">{it.quantity}</span>
                      <button
                        onClick={() => cartStore.updateQty(it.lineId, it.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-display text-lg text-gold-gradient">
                      {formatSoles(calcLinePrice(it))}
                    </span>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {/* Totals */}
        <div className="mt-6 bg-card rounded-2xl p-5 border border-border/50 space-y-2 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>{formatSoles(total)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Delivery</span>
            <span>{formatSoles(DELIVERY_FEE)}</span>
          </div>
          <div className="border-t border-border pt-3 mt-3 flex justify-between items-baseline">
            <span className="font-display text-xl tracking-wide">TOTAL</span>
            <span className="font-display text-3xl text-gold-gradient">{formatSoles(grand)}</span>
          </div>
        </div>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 p-4 bg-background/90 backdrop-blur-xl border-t border-border z-30">
        <div className="max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => {
              if (!user) {
                navigate({ to: "/auth" });
                return;
              }
              alert("Próxima fase: dirección + método de pago + confirmación.");
            }}
            className="w-full bg-gold-gradient text-background font-bold text-lg py-4 rounded-full shadow-gold hover:scale-[1.01] active:scale-[0.99] transition-transform flex items-center justify-center gap-2"
          >
            <Flame className="w-5 h-5" />
            {user ? "REALIZAR PEDIDO" : "INICIA SESIÓN PARA PEDIR"} · {formatSoles(grand)}
          </button>
          {!user && (
            <p className="text-center text-xs text-muted-foreground mt-2">
              Necesitas una cuenta para confirmar el pedido
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
