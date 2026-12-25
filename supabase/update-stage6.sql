-- ---------- التقييم ونقاط الولاء ----------
create table if not exists ratings (
  order_id bigint primary key references orders(id) on delete cascade,  -- تقييم واحد لكل طلب
  stars int not null check (stars between 1 and 5),
  comment text,
  approved boolean not null default false,   -- ما يظهر للناس إلا بموافقة الكاشير
  created_at timestamptz not null default now()
);
alter table ratings enable row level security;
revoke all on ratings from anon;
drop policy if exists "ratings cashier" on ratings;
create policy "ratings cashier" on ratings for all to authenticated using (is_cashier()) with check (is_cashier());

create or replace function rate_order(t uuid, s int, c text) returns void
language plpgsql security definer set search_path = public as $$
declare oid bigint;
begin
  select id into oid from orders where token = t and status = 'delivered';
  if oid is null then raise exception 'cannot_rate'; end if;
  if s is null or s not between 1 and 5 then raise exception 'bad_stars'; end if;
  insert into ratings (order_id, stars, comment) values (oid, s, nullif(left(btrim(coalesce(c, '')), 200), ''))
  on conflict (order_id) do nothing;
end $$;

-- للزوار: المتوسط والتعليقات الموافق عليها فقط، بدون أسماء
create or replace function public_reviews() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'avg', (select round(avg(stars), 1) from ratings), 'count', (select count(*) from ratings),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('stars', stars, 'text', comment))
       from (select * from ratings where approved and comment is not null order by created_at desc limit 6) x), '[]'::jsonb))
$$;

-- عدد الطلبات الواصلة لرقم (آخر ٩ خانات عشان 09 و 249 يتحسبوا واحد). بيرجع عدد بس
create or replace function loyalty(ph text) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from orders
  where status = 'delivered' and length(regexp_replace(ph, '\D', '', 'g')) >= 9
    and right(regexp_replace(phone, '\D', '', 'g'), 9) = right(regexp_replace(ph, '\D', '', 'g'), 9)
$$;

create or replace function get_order(t uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', o.id, 'status', o.status, 'created_at', o.created_at,
    'rated', exists (select 1 from ratings r where r.order_id = o.id),
    'name', o.customer_name, 'fee', o.delivery_fee, 'total', o.total,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
              'id', i.menu_item_id, 'name', i.name, 'price', i.price, 'q', i.qty, 'note', i.note) order by i.id)
             from order_items i where i.order_id = o.id), '[]'::jsonb))
  from orders o where o.token = t
$$;
grant execute on function rate_order(uuid, int, text), public_reviews(), loyalty(text), get_order(uuid) to anon, authenticated;
