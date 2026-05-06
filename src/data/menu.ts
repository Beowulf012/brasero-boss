import burgerTriple from "@/assets/burger-triple.jpg";
import burgerExtrema from "@/assets/burger-extrema.jpg";
import burgerWeek from "@/assets/burger-week.jpg";

export type Allergen = "gluten" | "lacteos" | "huevo" | "nueces" | "soya";

export type Topping = {
  id: string;
  name: string;
  price: number;
};

export type Ingredient = {
  id: string;
  name: string;
  removable: boolean;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: "hamburguesas" | "combos" | "semana" | "bebidas" | string;
  available: boolean;
  spicy?: boolean;
  proteinExtra?: boolean;
  allergens: Allergen[];
  ingredients: Ingredient[];
  toppings: Topping[];
};

export const TOPPINGS_BASE: Topping[] = [
  { id: "queso-extra", name: "Queso extra", price: 4 },
  { id: "tocino", name: "Tocino crocante", price: 6 },
  { id: "huevo", name: "Huevo frito", price: 4 },
  { id: "jalapenos", name: "Jalapeños", price: 3 },
  { id: "cebolla-caram", name: "Cebolla caramelizada", price: 3 },
  { id: "carne-extra", name: "Carne extra (smash)", price: 9 },
];

const baseIngredients = (extra: Ingredient[] = []): Ingredient[] => [
  { id: "pan", name: "Pan brioche", removable: false },
  { id: "carne", name: "Carne smash", removable: false },
  { id: "queso", name: "Queso americano", removable: true },
  { id: "lechuga", name: "Lechuga", removable: true },
  { id: "tomate", name: "Tomate", removable: true },
  { id: "cebolla", name: "Cebolla", removable: true },
  { id: "salsa", name: "Salsa de la casa", removable: true },
  ...extra,
];

export const PRODUCTS: Product[] = [
  {
    id: "burger-week",
    name: "Truffle Brasa",
    description: "Edición limitada. Carne smash, queso azul cremoso, rúcula fresca y mayonesa de trufa sobre brioche tostado.",
    price: 39,
    image: burgerWeek,
    category: "semana",
    available: true,
    allergens: ["gluten", "lacteos", "huevo"],
    ingredients: baseIngredients([
      { id: "rucula", name: "Rúcula", removable: true },
      { id: "trufa", name: "Mayo de trufa", removable: true },
      { id: "azul", name: "Queso azul", removable: true },
    ]),
    toppings: TOPPINGS_BASE,
  },
  {
    id: "triple-fuego",
    name: "Triple Fuego",
    description: "Tres carnes smash, triple queso americano fundido y cebolla caramelizada. Para los que no se rinden.",
    price: 32,
    image: burgerTriple,
    category: "hamburguesas",
    available: true,
    proteinExtra: true,
    allergens: ["gluten", "lacteos"],
    ingredients: baseIngredients([
      { id: "cebolla-c", name: "Cebolla caramelizada", removable: true },
    ]),
    toppings: TOPPINGS_BASE,
  },
  {
    id: "extrema",
    name: "Extrema",
    description: "Doble carne smash, tocino crocante, huevo frito, jalapeños y queso cheddar. Brutal.",
    price: 29,
    image: burgerExtrema,
    category: "hamburguesas",
    available: true,
    spicy: true,
    proteinExtra: true,
    allergens: ["gluten", "lacteos", "huevo"],
    ingredients: baseIngredients([
      { id: "tocino-i", name: "Tocino", removable: true },
      { id: "huevo-i", name: "Huevo frito", removable: true },
      { id: "jala-i", name: "Jalapeños", removable: true },
    ]),
    toppings: TOPPINGS_BASE,
  },
  {
    id: "clasica",
    name: "La Clásica",
    description: "Carne smash, doble queso americano, lechuga, tomate y nuestra salsa secreta. Pura tradición brasera.",
    price: 22,
    image: burgerTriple,
    category: "hamburguesas",
    available: true,
    allergens: ["gluten", "lacteos"],
    ingredients: baseIngredients(),
    toppings: TOPPINGS_BASE,
  },
];

export const BURGER_OF_THE_WEEK = PRODUCTS.find((p) => p.category === "semana")!;
export const WEEK_AVAILABLE = true; // mock - admin controlado en futuras fases

export const formatSoles = (n: number) => `S/ ${n.toFixed(2)}`;
