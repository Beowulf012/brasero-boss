GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = 'super_admin'
  )
$$;

GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, anon;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'super_admin'::public.app_role
FROM public.profiles
WHERE lower(email) = 'christopher.blas.palacios@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

CREATE OR REPLACE FUNCTION public.prevent_super_admin_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_email text;
BEGIN
  SELECT lower(email) INTO target_email FROM public.profiles WHERE id = COALESCE(OLD.user_id, NEW.user_id);

  IF target_email = 'christopher.blas.palacios@gmail.com' AND COALESCE(OLD.role, NEW.role) = 'super_admin' THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'El dueño principal no puede perder el rol super_admin';
    END IF;

    IF TG_OP = 'UPDATE' AND (NEW.user_id <> OLD.user_id OR NEW.role <> OLD.role) THEN
      RAISE EXCEPTION 'El rol super_admin del dueño principal no puede editarse';
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS protect_owner_super_admin_role ON public.user_roles;
CREATE TRIGGER protect_owner_super_admin_role
BEFORE UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.prevent_super_admin_role_changes();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'product_kind') THEN
    CREATE TYPE public.product_kind AS ENUM ('single', 'combo');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'coupon_type') THEN
    CREATE TYPE public.coupon_type AS ENUM ('porcentaje', 'monto', 'envio');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'staff_status') THEN
    CREATE TYPE public.staff_status AS ENUM ('activo', 'inactivo', 'suspendido');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE public.order_status AS ENUM ('pendiente_aprobacion', 'aprobado', 'cocina', 'listo', 'asignado', 'camino', 'entregado', 'cancelado');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method') THEN
    CREATE TYPE public.payment_method AS ENUM ('efectivo', 'tarjeta', 'yape', 'plin', 'online');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  address text,
  city text NOT NULL DEFAULT 'Lima',
  country text NOT NULL DEFAULT 'Perú',
  currency text NOT NULL DEFAULT 'PEN',
  latitude numeric,
  longitude numeric,
  delivery_area jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  is_open boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.menu_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, slug)
);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.menu_categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL DEFAULT 0,
  image_url text,
  kind public.product_kind NOT NULL DEFAULT 'single',
  is_available boolean NOT NULL DEFAULT true,
  is_burger_of_week boolean NOT NULL DEFAULT false,
  allergens text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name text NOT NULL,
  removable boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.toppings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_toppings (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  topping_id uuid NOT NULL REFERENCES public.toppings(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, topping_id)
);

CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  type public.coupon_type NOT NULL,
  value numeric(10,2) NOT NULL DEFAULT 0,
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz NOT NULL,
  apply_to_all_customers boolean NOT NULL DEFAULT false,
  max_uses integer,
  uses integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  employee_number text NOT NULL UNIQUE,
  dni text NOT NULL UNIQUE,
  full_name text NOT NULL,
  phone text NOT NULL,
  photo_url text,
  role public.app_role NOT NULL,
  permissions text[] NOT NULL DEFAULT '{}',
  status public.staff_status NOT NULL DEFAULT 'activo',
  can_take_orders boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  label text NOT NULL,
  recipient_name text,
  phone text,
  address text NOT NULL,
  reference text,
  latitude numeric,
  longitude numeric,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  customer_id uuid,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  delivery_address text NOT NULL,
  delivery_latitude numeric,
  delivery_longitude numeric,
  status public.order_status NOT NULL DEFAULT 'pendiente_aprobacion',
  payment public.payment_method NOT NULL DEFAULT 'efectivo',
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  discount numeric(10,2) NOT NULL DEFAULT 0,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL DEFAULT 0,
  coupon_code text,
  assigned_rider_id uuid REFERENCES public.staff_members(id) ON DELETE SET NULL,
  approved_by uuid,
  approved_at timestamptz,
  printed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  toppings jsonb NOT NULL DEFAULT '[]'::jsonb,
  removed_ingredients text[] NOT NULL DEFAULT '{}',
  notes text,
  line_total numeric(10,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.toppings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_toppings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Stores: public active read" ON public.stores;
CREATE POLICY "Stores: public active read" ON public.stores FOR SELECT USING (is_active = true OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Stores: admin manage" ON public.stores;
CREATE POLICY "Stores: admin manage" ON public.stores FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente')) WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Categories: public active read" ON public.menu_categories;
CREATE POLICY "Categories: public active read" ON public.menu_categories FOR SELECT USING (is_active = true OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Categories: admin manage" ON public.menu_categories;
CREATE POLICY "Categories: admin manage" ON public.menu_categories FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente')) WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Products: public available read" ON public.products;
CREATE POLICY "Products: public available read" ON public.products FOR SELECT USING (is_available = true OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Products: admin manage" ON public.products;
CREATE POLICY "Products: admin manage" ON public.products FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente')) WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Ingredients: public read via product" ON public.product_ingredients;
CREATE POLICY "Ingredients: public read via product" ON public.product_ingredients FOR SELECT USING (true);
DROP POLICY IF EXISTS "Ingredients: admin manage" ON public.product_ingredients;
CREATE POLICY "Ingredients: admin manage" ON public.product_ingredients FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente')) WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Toppings: public active read" ON public.toppings;
CREATE POLICY "Toppings: public active read" ON public.toppings FOR SELECT USING (is_active = true OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Toppings: admin manage" ON public.toppings;
CREATE POLICY "Toppings: admin manage" ON public.toppings FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente')) WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Product toppings: public read" ON public.product_toppings;
CREATE POLICY "Product toppings: public read" ON public.product_toppings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Product toppings: admin manage" ON public.product_toppings;
CREATE POLICY "Product toppings: admin manage" ON public.product_toppings FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente')) WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Coupons: customers read active global" ON public.coupons;
CREATE POLICY "Coupons: customers read active global" ON public.coupons FOR SELECT USING ((is_active = true AND apply_to_all_customers = true AND valid_until >= now()) OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Coupons: admin manage" ON public.coupons;
CREATE POLICY "Coupons: admin manage" ON public.coupons FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente')) WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Staff: staff read" ON public.staff_members;
CREATE POLICY "Staff: staff read" ON public.staff_members FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Staff: super admin manage" ON public.staff_members;
CREATE POLICY "Staff: super admin manage" ON public.staff_members FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente')) WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Addresses: own manage" ON public.customer_addresses;
CREATE POLICY "Addresses: own manage" ON public.customer_addresses FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Addresses: staff read" ON public.customer_addresses;
CREATE POLICY "Addresses: staff read" ON public.customer_addresses FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Orders: own or staff read" ON public.orders;
CREATE POLICY "Orders: own or staff read" ON public.orders FOR SELECT TO authenticated USING (customer_id = auth.uid() OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Orders: customer create own" ON public.orders;
CREATE POLICY "Orders: customer create own" ON public.orders FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid());
DROP POLICY IF EXISTS "Orders: staff update" ON public.orders;
CREATE POLICY "Orders: staff update" ON public.orders FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Order items: own or staff read" ON public.order_items;
CREATE POLICY "Order items: own or staff read" ON public.order_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.customer_id = auth.uid() OR public.is_staff(auth.uid()))));
DROP POLICY IF EXISTS "Order items: customer create own" ON public.order_items;
CREATE POLICY "Order items: customer create own" ON public.order_items FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()));
DROP POLICY IF EXISTS "Order items: staff update" ON public.order_items;
CREATE POLICY "Order items: staff update" ON public.order_items FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE INDEX IF NOT EXISTS idx_products_store_category ON public.products(store_id, category_id);
CREATE INDEX IF NOT EXISTS idx_products_week ON public.products(is_burger_of_week) WHERE is_burger_of_week = true;
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_rider ON public.orders(assigned_rider_id);
CREATE INDEX IF NOT EXISTS idx_staff_store_role ON public.staff_members(store_id, role);

DROP TRIGGER IF EXISTS stores_updated_at ON public.stores;
CREATE TRIGGER stores_updated_at BEFORE UPDATE ON public.stores FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS menu_categories_updated_at ON public.menu_categories;
CREATE TRIGGER menu_categories_updated_at BEFORE UPDATE ON public.menu_categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS products_updated_at ON public.products;
CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS toppings_updated_at ON public.toppings;
CREATE TRIGGER toppings_updated_at BEFORE UPDATE ON public.toppings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS coupons_updated_at ON public.coupons;
CREATE TRIGGER coupons_updated_at BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS staff_members_updated_at ON public.staff_members;
CREATE TRIGGER staff_members_updated_at BEFORE UPDATE ON public.staff_members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS customer_addresses_updated_at ON public.customer_addresses;
CREATE TRIGGER customer_addresses_updated_at BEFORE UPDATE ON public.customer_addresses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS orders_updated_at ON public.orders;
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.stores (name, phone, address, city, country, currency)
VALUES ('TRES BRASEROS - Sede Principal', '+51 999 000 000', 'Lima, Perú', 'Lima', 'Perú', 'PEN')
ON CONFLICT DO NOTHING;