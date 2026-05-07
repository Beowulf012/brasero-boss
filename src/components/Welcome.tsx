import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { Flame } from "lucide-react";

export function Welcome() {
  return (
    <main className="min-h-screen bg-fire-gradient relative overflow-hidden flex items-center justify-center px-6">
      <Link
        to="/personal"
        className="absolute right-4 top-4 z-20 rounded-full border border-border bg-card/70 px-4 py-2 text-xs font-bold uppercase tracking-wider text-foreground/80 backdrop-blur transition-colors hover:border-primary/50 hover:text-primary sm:right-6 sm:top-6"
      >
        Acceso a personal
      </Link>

      {/* Embers background */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-primary"
            initial={{
              x: Math.random() * 100 + "%",
              y: "100%",
              opacity: 0,
            }}
            animate={{
              y: "-10%",
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: 3 + Math.random() * 4,
              delay: Math.random() * 5,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-md w-full text-center">
        <motion.div
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", damping: 12, delay: 0.2 }}
          className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gold-gradient shadow-gold mb-8"
        >
          <Flame className="w-12 h-12 text-background" strokeWidth={2.5} />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="font-display text-6xl sm:text-7xl tracking-wider leading-none"
        >
          TRES
          <br />
          <span className="text-gold-gradient">BRASEROS</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="mt-4 text-muted-foreground tracking-widest text-sm uppercase"
        >
          Smash burgers · A la brasa
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="mt-12 space-y-3"
        >
          <Link
            to="/menu"
            className="block w-full bg-gold-gradient text-background font-bold text-lg tracking-wide py-4 rounded-xl shadow-gold hover:scale-[1.02] active:scale-[0.98] transition-transform"
          >
            VER MENÚ
          </Link>
          <Link
            to="/auth"
            className="block w-full border border-border text-foreground/80 py-3 rounded-xl hover:bg-secondary transition-colors text-sm tracking-wide"
          >
            INICIAR SESIÓN / REGISTRARSE COMO CLIENTE
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
