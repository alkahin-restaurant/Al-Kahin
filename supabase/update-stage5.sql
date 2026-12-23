-- الإحصائيات: أرقام مجمّعة فقط (بدون أسماء أو أرقام ناس)، للكاشير وصاحب الموقع
create or replace function get_stats(m date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a timestamp := date_trunc('month', m); b timestamp := date_trunc('month', m) + interval '1 month'; r jsonb;
begin
  if not exists (select 1 from admins where user_id = auth.uid()) then raise exception 'denied'; end if;
  with o as (select *, created_at at time zone 'Africa/Khartoum' as t from orders),
       mo as (select * from o where t >= a and t < b),
       d as (select * from mo where status = 'delivered')
  select jsonb_build_object(
    'orders', (select count(*) from d),
    'sales', (select coalesce(sum(total), 0) from d),
    'fees', (select coalesce(sum(delivery_fee), 0) from d),
    'cancelled', (select count(*) from mo where status = 'cancelled'),
    'new_customers', (select count(*) from (select phone, min(t) f from o where status = 'delivered' group by phone) x where f >= a and f < b),
    'days', (select coalesce(jsonb_agg(jsonb_build_array(k, n) order by k), '[]'::jsonb) from (select extract(day from t)::int k, count(*) n from d group by 1) x),
    'hours', (select coalesce(jsonb_agg(jsonb_build_array(k, n) order by k), '[]'::jsonb) from (select extract(hour from t)::int k, count(*) n from d group by 1) x),
    'best', (select coalesce(jsonb_agg(jsonb_build_array(name, q) order by q desc), '[]'::jsonb)
             from (select i.name, sum(i.qty) q from order_items i join d on d.id = i.order_id group by i.name order by q desc limit 8) x)
  ) into r;
  return r;
end $$;
revoke execute on function get_stats(date) from public, anon;
grant execute on function get_stats(date) to authenticated;
