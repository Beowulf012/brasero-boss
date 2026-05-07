import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { ProductSheet } from "@/components/ProductSheet";
import { WeekBurgerBanner } from "@/components/WeekBurgerBanner";
import { PRODUCTS, type Product, type Allergen } from "@/data/menu";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/menu")({
  head: () => ({
    meta: [
      { title: "Menú — TRES BRASEROS" },
      { name: "description", content: "Smash burgers premium. Personaliza tu pedido y recíbelo en casa." },
    ],
  }),
  component: MenuPage,
});

const ALLERGENS: { id: Allergen; label: string }[] = [
  { id: "gluten", label: "Sin gluten" },
  { id: "lacteos", label: "Sin lácteos" },
  { id: "huevo", label: "Sin huevo" },
];

function MenuPage() {
  const [active, setActive] = useState<Product | null>(null);
  const [query, setQuery] = useState("");
  const [excludeAllergens, setExcludeAllergens] = useState<Allergen[]>([]);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);

  useEffect(() => {
    Promise.all([
      supabase.from("products").select("id,name,description,price,image_url,kind,is_available,is_burger_of_week,allergens,menu_categories(slug)").order("sort_order"),
      supabase.from("product_ingredients").select("id,product_id,name,removable,sort_order").order("sort_order"),
      supabase.from("toppings").select("id,name,price,is_active").eq("is_active", true).order("name"),
    ]).then(([productRes, ingredientRes, toppingRes]) => {
        const data = productRes.data;
        if (!data?.length) return;
        const ingredients = ingredientRes.data ?? [];
        const toppings = (toppingRes.data ?? []).map((t) => ({ id: t.id, name: t.name, price: Number(t.price) }));
        const mapped = data.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          price: Number(p.price),
          image: p.image_url || PRODUCTS[0].image,
          category: p.is_burger_of_week ? "semana" : ((p.menu_categories as { slug?: string } | null)?.slug || (p.kind === "combo" ? "combos" : "hamburguesas")),
          available: p.is_available,
          allergens: (p.allergens ?? []) as Allergen[],
          ingredients: ingredients.filter((i) => i.product_id === p.id).map((i) => ({ id: i.id, name: i.name, removable: i.removable })),
          toppings,
        })) satisfies Product[];
        setProducts(mapped);
      });
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => p.category !== "semana").filter((p) => {
      const matchQ = p.name.toLowerCase().includes(query.toLowerCase());
      const matchA = excludeAllergens.every((a) => !p.allergens.includes(a));
      return matchQ && matchA;
    });
  }, [products, query, excludeAllergens]);

  const weekProduct = products.find((p) => p.category === "semana");

  return (
    <main className="bg-fire-gradient min-h-screen pb-16">
      <div className="max-w-6xl mx-auto px-4 pt-6 sm:pt-10">
        {/* Hero */}
        <div className="mb-8">
          <p className="text-xs tracking-[0.3em] text-primary font-bold mb-2">EL MENÚ</p>
          <h1 className="font-display text-5xl sm:text-7xl tracking-wider leading-none">
            BRASA. CARNE.
            <br />
            <span className="text-gold-gradient">FUEGO.</span>
          </h1>
          <p className="mt-3 text-muted-foreground max-w-md">
            Smash burgers hechas al momento, a la brasa. Sin atajos.
          </p>
        </div>

        {/* Burger of the week */}
        {weekProduct && (
          <div className="mb-10">
            <WeekBurgerBanner product={weekProduct} onSelect={() => setActive(weekProduct)} />
          </div>
        )}

        {/* Search + filters */}
        <div className="mb-6 space-y-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en el menú..."
              className="w-full pl-11 pr-10 py-3 rounded-full bg-card border border-border focus:border-primary outline-none text-sm"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-secondary flex items-center justify-center"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map((a) => {
              const active = excludeAllergens.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() =>
                    setExcludeAllergens((s) =>
                      active ? s.filter((x) => x !== a.id) : [...s, a.id]
                    )
                  }
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card border-border text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  {a.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section title */}
        <h2 className="font-display text-3xl tracking-wide mt-10 mb-4">HAMBURGUESAS</h2>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} onClick={() => setActive(p)} />
          ))}
          {filtered.length === 0 && (
            <p className="text-muted-foreground text-sm col-span-full text-center py-10">
              No encontramos nada con esos filtros 🔍
            </p>
          )}
        </div>
      </div>

      <ProductSheet product={active} onClose={() => setActive(null)} />
    </main>
  );
}
