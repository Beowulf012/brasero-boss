import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Minus } from "lucide-react";
import { useState, useMemo } from "react";
import type { Product } from "@/data/menu";
import { formatSoles } from "@/data/menu";
import { cartStore } from "@/lib/cart-store";
import { toast } from "sonner";

type Props = {
  product: Product | null;
  onClose: () => void;
};

export function ProductSheet({ product, onClose }: Props) {
  const [removed, setRemoved] = useState<string[]>([]);
  const [toppings, setToppings] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [qty, setQty] = useState(1);

  const reset = () => {
    setRemoved([]);
    setToppings([]);
    setNotes("");
    setQty(1);
  };

  const total = useMemo(() => {
    if (!product) return 0;
    const t = product.toppings.filter((x) => toppings.includes(x.id)).reduce((s, x) => s + x.price, 0);
    return (product.price + t) * qty;
  }, [product, toppings, qty]);

  const handleAdd = () => {
    if (!product) return;
    cartStore.add({
      productId: product.id,
      name: product.name,
      image: product.image,
      basePrice: product.price,
      quantity: qty,
      removedIngredients: removed,
      toppings: product.toppings.filter((t) => toppings.includes(t.id)),
      notes: notes.trim().slice(0, 200),
    });
    toast.success(`${product.name} agregado al pedido 🔥`);
    reset();
    onClose();
  };

  return (
    <AnimatePresence
      onExitComplete={reset}
    >
      {product && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[92vh] bg-card rounded-t-3xl shadow-deep flex flex-col"
          >
            <div className="relative">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-56 sm:h-72 object-cover rounded-t-3xl"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent rounded-t-3xl" />
              <button
                onClick={onClose}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-background/70 backdrop-blur flex items-center justify-center hover:bg-background transition-colors"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 pb-32 -mt-6 relative">
              <h2 className="font-display text-4xl tracking-wide">{product.name}</h2>
              <p className="mt-2 text-muted-foreground text-sm">{product.description}</p>

              {/* Ingredients */}
              <section className="mt-6">
                <h3 className="font-display text-lg tracking-wider text-muted-foreground mb-3">QUITAR INGREDIENTES</h3>
                <div className="flex flex-wrap gap-2">
                  {product.ingredients
                    .filter((i) => i.removable)
                    .map((ing) => {
                      const isRemoved = removed.includes(ing.id);
                      return (
                        <button
                          key={ing.id}
                          type="button"
                          onClick={() =>
                            setRemoved((r) => (isRemoved ? r.filter((x) => x !== ing.id) : [...r, ing.id]))
                          }
                          className={`px-3 py-2 rounded-full text-sm border transition-all ${
                            isRemoved
                              ? "bg-destructive/15 border-destructive/40 text-destructive line-through"
                              : "bg-secondary border-border hover:border-primary/40"
                          }`}
                        >
                          {ing.name}
                        </button>
                      );
                    })}
                </div>
              </section>

              {/* Toppings */}
              <section className="mt-6">
                <h3 className="font-display text-lg tracking-wider text-muted-foreground mb-3">AÑADIR TOPPINGS</h3>
                <div className="space-y-2">
                  {product.toppings.map((t) => {
                    const checked = toppings.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                          checked ? "border-primary/60 bg-primary/5" : "border-border hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setToppings((s) => (checked ? s.filter((x) => x !== t.id) : [...s, t.id]))
                            }
                            className="w-5 h-5 accent-primary"
                          />
                          <span className="font-medium">{t.name}</span>
                        </div>
                        <span className="text-primary font-semibold">+ {formatSoles(t.price)}</span>
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* Notes */}
              <section className="mt-6">
                <h3 className="font-display text-lg tracking-wider text-muted-foreground mb-3">NOTAS ESPECIALES</h3>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value.slice(0, 200))}
                  placeholder="Ej: Pan extra tostado, sin sal..."
                  rows={3}
                  className="w-full p-3 rounded-xl bg-input border border-border focus:border-primary outline-none resize-none text-sm"
                />
                <p className="text-xs text-muted-foreground mt-1 text-right">{notes.length}/200</p>
              </section>
            </div>

            {/* Footer */}
            <div className="absolute bottom-0 inset-x-0 p-4 bg-card border-t border-border flex items-center gap-3">
              <div className="flex items-center bg-secondary rounded-full">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center hover:text-primary"
                  aria-label="Restar"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-10 flex items-center justify-center hover:text-primary"
                  aria-label="Sumar"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 bg-gold-gradient text-background font-bold py-3.5 rounded-full shadow-gold hover:scale-[1.02] active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
              >
                <span>AGREGAR</span>
                <span className="opacity-80">·</span>
                <span>{formatSoles(total)}</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
