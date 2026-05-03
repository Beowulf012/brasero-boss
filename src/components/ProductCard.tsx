import { motion } from "framer-motion";
import { Flame, Beef } from "lucide-react";
import type { Product } from "@/data/menu";
import { formatSoles } from "@/data/menu";

type Props = {
  product: Product;
  onClick: () => void;
  featured?: boolean;
};

export function ProductCard({ product, onClick, featured }: Props) {
  const unavailable = !product.available;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={unavailable}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      className={`group relative text-left rounded-2xl overflow-hidden bg-card shadow-deep border border-border/50 transition-all ${
        featured ? "sm:col-span-2" : ""
      } ${unavailable ? "opacity-60" : "hover:border-primary/40"}`}
    >
      <div className={`relative ${featured ? "aspect-[16/10]" : "aspect-[4/3]"} overflow-hidden`}>
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />

        {unavailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
            <span className="font-display text-3xl tracking-widest text-destructive">AGOTADO</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex gap-2">
          {product.spicy && (
            <span className="text-xs px-2 py-1 rounded-full bg-destructive/90 text-destructive-foreground font-semibold flex items-center gap-1">
              <Flame className="w-3 h-3" /> Picante
            </span>
          )}
          {product.proteinExtra && (
            <span className="text-xs px-2 py-1 rounded-full bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1">
              <Beef className="w-3 h-3" /> Proteína+
            </span>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-2xl tracking-wide leading-none">{product.name}</h3>
          <span className="font-display text-2xl text-gold-gradient leading-none whitespace-nowrap">
            {formatSoles(product.price)}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{product.description}</p>
      </div>
    </motion.button>
  );
}
