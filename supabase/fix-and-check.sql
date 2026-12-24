-- شغّله في Supabase > SQL Editor. ما بمسح أي بيانات، وممكن تشغّله أكتر من مرة.

-- ---------- صلاحيات Data API ----------
-- Supabase ما بقى يدّي الجداول الجديدة صلاحيات تلقائيا. الحماية الفعلية لسه في RLS.
grant usage on schema public to anon, authenticated, service_role;
grant select on restaurant_settings, categories, menu_items to anon;
grant select, insert, update, delete on restaurant_settings, categories, menu_items, riders, orders, order_items, ratings to authenticated;
grant select on admins to authenticated;
grant all on restaurant_settings, categories, menu_items, admins, riders, orders, order_items, ratings to service_role;

notify pgrst, 'reload schema';

-- تقرير الفحص: أي سطر فيه false محتاج إصلاح
select 'دالة الطلب place_order موجودة' as "الفحص", to_regprocedure('place_order(jsonb)') is not null as "تمام"
union all select 'تحديث الاستلام من المطعم (المرحلة ٧)', exists (select 1 from information_schema.columns where table_schema='public' and table_name='orders' and column_name='pickup')
union all select 'المنيو فيه أصناف', exists (select 1 from menu_items where not hidden)
union all select 'في حساب كاشير', exists (select 1 from admins where role='cashier')
union all select 'المطعم مفتوح (is_open)', (select is_open from restaurant_settings where id=1);
