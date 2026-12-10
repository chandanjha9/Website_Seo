-- Public read policies use "… OR is_staff()/has_permission()". Anonymous visitors must be able to
-- evaluate those helpers; they return false when there is no auth.uid(), so this grants no access.
grant execute on function public.is_staff(), public.has_permission(text), public.is_super_admin() to anon;
