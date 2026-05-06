import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { BURGER_OF_THE_WEEK, WEEK_AVAILABLE, type Product } from "@/data/menu";

type Props = { onSelect: () => void; product?: Product };

export function WeekBurgerBanner({ onSelect, product }: Props) {
  if (!WEEK_AVAILABLE) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-6 bg-card/50 text-center">
        <p className="font-display text-2xl tracking-wide">NO TE PIERDAS LA PRÓXIMA</p>
        <p className="text-gold-gradient font-display text-3xl tracking-wider mt-1">BURGER DE LA SEMANA</p>
        <p className="text-xs text-muted-foreground tracking-widest mt-2">EDICIÓN LIMITADA</p>
      </div>
    );
  }

  const p = product ?? BURGER_OF_THE_WEEK;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className="relative w-full text-left rounded-2xl overflow-hidden shadow-ember border border-primary/30 group"
    >
      <div className="relative aspect-[16/9] sm:aspect-[21/9]">
        <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
      </div>
      <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10 max-w-lg">
        <div className="flex items-center gap-2 text-primary mb-2">
          <Flame className="w-4 h-4 animate-pulse" />
          <span className="text-xs tracking-[0.3em] font-bold">AÚN DISPONIBLE</span>
        </div>
        <h2 className="font-display text-4xl sm:text-6xl leading-none">
          <span className="text-gold-gradient">{p.name}</span>
        </h2>
        <p className="font-display text-xl sm:text-2xl tracking-wider mt-1 text-foreground/80">
          BURGER DE LA SEMANA
        </p>
        <p className="text-sm text-muted-foreground mt-3 max-w-sm hidden sm:block">{p.description}</p>
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">
          PEDIR AHORA →
        </span>
      </div>
    </motion.button>
  );
}
