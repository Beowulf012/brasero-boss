
-- ORDERS
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_code text,
  ADD COLUMN IF NOT EXISTS customer_email text,
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz,
  ADD COLUMN IF NOT EXISTS picked_up_at timestamptz,
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz;

CREATE OR REPLACE FUNCTION public.set_order_delivery_code()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.delivery_code IS NULL THEN
    NEW.delivery_code := lpad((floor(random()*10000))::int::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_delivery_code ON public.orders;
CREATE TRIGGER trg_orders_delivery_code
BEFORE INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_order_delivery_code();

-- COUPONS
ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS is_favorite boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS min_order_count integer,
  ADD COLUMN IF NOT EXISTS store_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS customer_id uuid;

-- STAFF realtime location
ALTER TABLE public.staff_members
  ADD COLUMN IF NOT EXISTS current_lat numeric,
  ADD COLUMN IF NOT EXISTS current_lng numeric,
  ADD COLUMN IF NOT EXISTS location_updated_at timestamptz;

-- PROFILES blocked flag
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_blocked boolean NOT NULL DEFAULT false;

-- Allow customer to see only delivery_code on own orders is already covered by SELECT policy.
-- Allow assigned rider to update their staff row location
DROP POLICY IF EXISTS "Staff: own update location" ON public.staff_members;
CREATE POLICY "Staff: own update location" ON public.staff_members
FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.staff_members;
