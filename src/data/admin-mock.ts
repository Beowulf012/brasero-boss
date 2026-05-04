// Mock data para el panel de administración (v1 sin backend)
export type OrderStatus = "nuevo" | "cocina" | "listo" | "camino" | "entregado" | "cancelado";

export type AdminOrder = {
  id: string;
  code: string;
  customer: string;
  phone: string;
  address: string;
  items: { name: string; qty: number; notes?: string }[];
  total: number;
  status: OrderStatus;
  createdAt: string; // ISO
  rider?: string;
  payment: "efectivo" | "tarjeta" | "yape";
};

export const MOCK_ORDERS: AdminOrder[] = [
  {
    id: "o1",
    code: "#TB-1042",
    customer: "Camila Rojas",
    phone: "+51 998 112 334",
    address: "Av. Pardo 542, Miraflores",
    items: [
      { name: "Triple Fuego", qty: 1, notes: "sin cebolla" },
      { name: "Truffle Brasa", qty: 1 },
    ],
    total: 78,
    status: "nuevo",
    createdAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    payment: "yape",
  },
  {
    id: "o2",
    code: "#TB-1041",
    customer: "Diego Tapia",
    phone: "+51 977 221 005",
    address: "Calle Berlín 220, Miraflores",
    items: [{ name: "Extrema", qty: 2 }],
    total: 64,
    status: "cocina",
    createdAt: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
    payment: "tarjeta",
  },
  {
    id: "o3",
    code: "#TB-1040",
    customer: "Lucía Mendoza",
    phone: "+51 999 884 117",
    address: "Av. La Mar 1100, San Isidro",
    items: [{ name: "La Clásica", qty: 3 }],
    total: 72,
    status: "camino",
    createdAt: new Date(Date.now() - 1000 * 60 * 22).toISOString(),
    rider: "Marco V.",
    payment: "efectivo",
  },
  {
    id: "o4",
    code: "#TB-1039",
    customer: "Renato Paredes",
    phone: "+51 994 776 553",
    address: "Av. Petit Thouars 4500, Lince",
    items: [
      { name: "Triple Fuego", qty: 1 },
      { name: "La Clásica", qty: 1 },
    ],
    total: 58,
    status: "entregado",
    createdAt: new Date(Date.now() - 1000 * 60 * 65).toISOString(),
    rider: "Sofía L.",
    payment: "yape",
  },
];

export type Rider = {
  id: string;
  name: string;
  phone: string;
  status: "disponible" | "en-ruta" | "offline";
  rating: number;
  todayDeliveries: number;
  vehicle: "moto" | "bici";
};

export const MOCK_RIDERS: Rider[] = [
  { id: "r1", name: "Marco V.", phone: "+51 998 111 222", status: "en-ruta", rating: 4.9, todayDeliveries: 7, vehicle: "moto" },
  { id: "r2", name: "Sofía L.", phone: "+51 977 333 444", status: "disponible", rating: 4.8, todayDeliveries: 5, vehicle: "moto" },
  { id: "r3", name: "Luis K.", phone: "+51 955 222 919", status: "disponible", rating: 4.7, todayDeliveries: 3, vehicle: "bici" },
  { id: "r4", name: "Andrea P.", phone: "+51 944 818 110", status: "offline", rating: 4.95, todayDeliveries: 0, vehicle: "moto" },
];

export type Coupon = {
  id: string;
  code: string;
  type: "porcentaje" | "monto" | "envio";
  value: number;
  uses: number;
  active: boolean;
};

export const MOCK_COUPONS: Coupon[] = [
  { id: "c1", code: "BRASA10", type: "porcentaje", value: 10, uses: 142, active: true },
  { id: "c2", code: "ENVIOGRATIS", type: "envio", value: 0, uses: 87, active: true },
  { id: "c3", code: "VUELVE15", type: "monto", value: 15, uses: 31, active: false },
];

export const TODAY_METRICS = {
  revenue: 2840,
  orders: 47,
  avgTicket: 60.4,
  newCustomers: 9,
  cancelRate: 4.2,
  avgPrepMin: 12,
  avgDeliveryMin: 18,
};

export const STATUS_FLOW: OrderStatus[] = ["nuevo", "cocina", "listo", "camino", "entregado"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  nuevo: "Nuevo",
  cocina: "En cocina",
  listo: "Listo",
  camino: "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  nuevo: "bg-primary/20 text-primary border-primary/40",
  cocina: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  listo: "bg-blue-500/20 text-blue-300 border-blue-500/40",
  camino: "bg-purple-500/20 text-purple-300 border-purple-500/40",
  entregado: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  cancelado: "bg-destructive/20 text-destructive border-destructive/40",
};
