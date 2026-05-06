CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION private.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('super_admin', 'admin', 'gerente', 'cocina', 'repartidor')
  )
$$;

CREATE OR REPLACE FUNCTION private.is_super_admin(_user_id uuid)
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

GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_staff(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_super_admin(uuid) TO authenticated;

DROP POLICY IF EXISTS "Profiles: staff select all" ON public.profiles;
CREATE POLICY "Profiles: staff select all" ON public.profiles
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Roles: super admin select all" ON public.user_roles;
CREATE POLICY "Roles: super admin select all" ON public.user_roles
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Roles: super admin manage" ON public.user_roles;
CREATE POLICY "Roles: super admin manage" ON public.user_roles
  FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (private.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Stores: public active read" ON public.stores;
CREATE POLICY "Stores: public active read" ON public.stores FOR SELECT USING (is_active = true OR private.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Stores: admin manage" ON public.stores;
CREATE POLICY "Stores: admin manage" ON public.stores FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente')) WITH CHECK (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Categories: public active read" ON public.menu_categories;
CREATE POLICY "Categories: public active read" ON public.menu_categories FOR SELECT USING (is_active = true OR private.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Categories: admin manage" ON public.menu_categories;
CREATE POLICY "Categories: admin manage" ON public.menu_categories FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente')) WITH CHECK (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Products: public available read" ON public.products;
CREATE POLICY "Products: public available read" ON public.products FOR SELECT USING (is_available = true OR private.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Products: admin manage" ON public.products;
CREATE POLICY "Products: admin manage" ON public.products FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente')) WITH CHECK (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Ingredients: admin manage" ON public.product_ingredients;
CREATE POLICY "Ingredients: admin manage" ON public.product_ingredients FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente')) WITH CHECK (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Toppings: public active read" ON public.toppings;
CREATE POLICY "Toppings: public active read" ON public.toppings FOR SELECT USING (is_active = true OR private.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Toppings: admin manage" ON public.toppings;
CREATE POLICY "Toppings: admin manage" ON public.toppings FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente')) WITH CHECK (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Product toppings: admin manage" ON public.product_toppings;
CREATE POLICY "Product toppings: admin manage" ON public.product_toppings FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente')) WITH CHECK (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Coupons: customers read active global" ON public.coupons;
CREATE POLICY "Coupons: customers read active global" ON public.coupons FOR SELECT USING ((is_active = true AND apply_to_all_customers = true AND valid_until >= now()) OR private.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Coupons: admin manage" ON public.coupons;
CREATE POLICY "Coupons: admin manage" ON public.coupons FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente')) WITH CHECK (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Staff: staff read" ON public.staff_members;
CREATE POLICY "Staff: staff read" ON public.staff_members FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Staff: super admin manage" ON public.staff_members;
CREATE POLICY "Staff: super admin manage" ON public.staff_members FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente')) WITH CHECK (private.has_role(auth.uid(), 'super_admin') OR private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'gerente'));

DROP POLICY IF EXISTS "Addresses: staff read" ON public.customer_addresses;
CREATE POLICY "Addresses: staff read" ON public.customer_addresses FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Orders: own or staff read" ON public.orders;
CREATE POLICY "Orders: own or staff read" ON public.orders FOR SELECT TO authenticated USING (customer_id = auth.uid() OR private.is_staff(auth.uid()));
DROP POLICY IF EXISTS "Orders: staff update" ON public.orders;
CREATE POLICY "Orders: staff update" ON public.orders FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Order items: own or staff read" ON public.order_items;
CREATE POLICY "Order items: own or staff read" ON public.order_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.customer_id = auth.uid() OR private.is_staff(auth.uid()))));
DROP POLICY IF EXISTS "Order items: staff update" ON public.order_items;
CREATE POLICY "Order items: staff update" ON public.order_items FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.is_super_admin(uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_super_admin_role_changes() FROM authenticated;