-- =====================================================================
-- نظام طلب المطاعم: قاعدة البيانات والأمان (Supabase / PostgreSQL)
-- شغّله مرة واحدة على مشروع Supabase جديد: SQL Editor > New query > Run
-- كل مطعم له مشروع Supabase خاص به.
-- =====================================================================

create type order_status as enum
  ('new','confirmed','preparing','out_for_delivery','delivered','cancelled');

-- ---------- الجداول ----------
-- إعدادات المطعم (صف واحد فقط)
create table restaurant_settings (
  id int primary key default 1 check (id = 1),
  name text not null default 'الكاهن',
  is_open boolean not null default true,          -- مفتاح فتح/قفل المطعم (الكاشير)
  lat double precision not null default 15.733,   -- مكان المطعم
  lng double precision not null default 32.556,
  delivery_base numeric not null default 1000,    -- رسوم أساسية
  delivery_per_km numeric not null default 600,   -- سعر الكيلومتر
  delivery_max_km numeric not null default 10,    -- أقصى مسافة نوصّل ليها
  open_hour int not null default 8 check (open_hour between 0 and 23),    -- ساعة الفتح (توقيت السودان)
  close_hour int not null default 23 check (close_hour between 1 and 24)  -- ساعة القفل
);
insert into restaurant_settings default values;

create table categories (
  id bigint generated always as identity primary key,
  name text not null,
  sort int not null default 0
);

create table menu_items (
  id bigint generated always as identity primary key,
  category_id bigint not null references categories(id) on delete restrict,
  name text not null,
  description text not null default '',
  price numeric not null check (price >= 0),
  image_key text,            -- اسم صورة مدمجة في الموقع (مؤقتا)
  image_url text,            -- رابط صورة مرفوعة (من إدارة المنيو لاحقا)
  popular boolean not null default false,
  sold_out boolean not null default false,
  hidden boolean not null default false,
  sort int not null default 0
);

-- الكاشير (role = cashier) وصاحب الموقع (role = builder) يضافون يدويا. شوف README
create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'cashier' check (role in ('cashier','builder'))
);

create table riders (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  active boolean not null default true
);

create table orders (
  id bigint generated always as identity primary key,
  token uuid not null unique default gen_random_uuid(),  -- رابط متابعة الطلب للزبون (سري)
  status order_status not null default 'new',
  customer_name text not null,
  phone text not null,
  address_note text,
  lat double precision not null,
  lng double precision not null,
  notes text,
  food_total numeric not null,
  delivery_fee numeric not null,
  total numeric not null,
  rider_id uuid references riders(user_id),
  cash_collected numeric,
  delivered_at timestamptz,
  cash_settled boolean not null default false,           -- المندوب سلّم الكاش للكاشير
  settled_at timestamptz,
  created_at timestamptz not null default now()
);
create index orders_created_idx on orders (created_at desc);
create index orders_rider_idx on orders (rider_id);
create index orders_phone_idx on orders (phone, created_at desc);

create table order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references orders(id) on delete cascade,
  menu_item_id bigint references menu_items(id) on delete set null,
  name text not null,        -- نسخة من الاسم والسعر وقت الطلب
  price numeric not null,
  qty int not null check (qty between 1 and 50),
  note text
);
create index order_items_order_idx on order_items (order_id);

-- ---------- دوال مساعدة ----------
create function is_cashier() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins where user_id = auth.uid() and role = 'cashier') $$;

-- ---------- الأمان (Row Level Security) ----------
alter table restaurant_settings enable row level security;
alter table categories          enable row level security;
alter table menu_items          enable row level security;
alter table admins              enable row level security;
alter table riders              enable row level security;
alter table orders              enable row level security;
alter table order_items         enable row level security;

-- الزبون (بدون حساب): يقرأ المنيو والإعدادات فقط. لا يقرأ ولا يكتب في الطلبات مباشرة.
revoke all on orders, order_items, riders, admins from anon;
revoke insert, update, delete on restaurant_settings, categories, menu_items from anon;

create policy "settings read"   on restaurant_settings for select to anon, authenticated using (true);
create policy "settings cashier" on restaurant_settings for update to authenticated using (is_cashier()) with check (is_cashier());

create policy "categories read"   on categories for select to anon, authenticated using (true);
create policy "categories cashier" on categories for all to authenticated using (is_cashier()) with check (is_cashier());

create policy "menu read"   on menu_items for select to anon, authenticated using (not hidden);
create policy "menu cashier" on menu_items for all to authenticated using (is_cashier()) with check (is_cashier());

create policy "admin sees self" on admins for select to authenticated using (user_id = auth.uid());

create policy "riders cashier" on riders for all to authenticated using (is_cashier()) with check (is_cashier());
create policy "rider sees self" on riders for select to authenticated using (user_id = auth.uid());

create policy "orders cashier" on orders for all to authenticated using (is_cashier()) with check (is_cashier());
create policy "rider own orders" on orders for select to authenticated using (rider_id = auth.uid());

create policy "items cashier" on order_items for all to authenticated using (is_cashier()) with check (is_cashier());
create policy "rider own items" on order_items for select to authenticated
  using (exists (select 1 from orders o where o.id = order_id and o.rider_id = auth.uid()));

-- ---------- دوال الزبون (تتحقق من كل شيء في السيرفر) ----------
-- إنشاء طلب: السعر والتوصيل يتحسبون هنا من قاعدة البيانات، ما بنصدّق أرقام الموقع.
create function place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s restaurant_settings; it jsonb; mi menu_items; q int;
  nm text; ph text; la double precision; ln double precision;
  h int; km double precision; fee numeric; food numeric := 0; oid bigint; tok uuid;
begin
  select * into s from restaurant_settings where id = 1;
  if not s.is_open then raise exception 'closed'; end if;
  h := extract(hour from now() at time zone 'Africa/Khartoum');
  -- لو ساعة القفل أصغر من الفتح معناها الدوام بيعدي نص الليل
  if not (case when s.open_hour < s.close_hour then h >= s.open_hour and h < s.close_hour
               else h >= s.open_hour or h < s.close_hour end)
    then raise exception 'closed'; end if;

  nm := btrim(coalesce(p->>'name',''));
  ph := regexp_replace(coalesce(p->>'phone',''), '\s', '', 'g');
  if char_length(nm) not between 2 and 60 then raise exception 'bad_name'; end if;
  if ph !~ '^\+?[0-9]{9,14}$' then raise exception 'bad_phone'; end if;

  la := (p->>'lat')::double precision;  ln := (p->>'lng')::double precision;
  if la is null or ln is null or la not between -90 and 90 or ln not between -180 and 180
    then raise exception 'bad_location'; end if;

  if jsonb_typeof(p->'items') is distinct from 'array'
     or jsonb_array_length(p->'items') not between 1 and 30
    then raise exception 'bad_items'; end if;

  if (select count(*) from orders where phone = ph and created_at > now() - interval '10 minutes') >= 5
    then raise exception 'too_many'; end if;

  km := 6371 * 2 * asin(sqrt(
          power(sin(radians(la - s.lat) / 2), 2)
        + cos(radians(s.lat)) * cos(radians(la)) * power(sin(radians(ln - s.lng) / 2), 2)));
  if km > s.delivery_max_km then raise exception 'out_of_range'; end if;
  fee := round((s.delivery_base + s.delivery_per_km * km::numeric) / 100) * 100;

  for it in select value from jsonb_array_elements(p->'items') loop
    select * into mi from menu_items
      where id = (it->>'id')::bigint and not hidden and not sold_out;
    if not found then raise exception 'item_unavailable'; end if;
    q := (it->>'q')::int;
    if q not between 1 and 50 then raise exception 'bad_qty'; end if;
    food := food + case when mi.id = s.special_item_id and s.special_price is not null then s.special_price else mi.price end * q;
  end loop;

  insert into orders (customer_name, phone, address_note, lat, lng, notes, food_total, delivery_fee, total)
  values (nm, ph, left(btrim(coalesce(p->>'address_note','')), 200), la, ln,
          left(btrim(coalesce(p->>'notes','')), 200), food, fee, food + fee)
  returning id, token into oid, tok;

  insert into order_items (order_id, menu_item_id, name, price, qty, note)
  select oid, m.id, m.name,
         case when m.id = s.special_item_id and s.special_price is not null then s.special_price else m.price end, (i.value->>'q')::int, nullif(left(btrim(coalesce(i.value->>'note','')), 80), '')
  from jsonb_array_elements(p->'items') i
  join menu_items m on m.id = (i.value->>'id')::bigint;

  return jsonb_build_object('id', oid, 'token', tok, 'fee', fee, 'food_total', food, 'total', food + fee);
end $$;

-- متابعة الطلب بالرابط السري (token). ما بترجع رقم الهاتف.
create function get_order(t uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', o.id, 'status', o.status, 'created_at', o.created_at,
    'name', o.customer_name, 'fee', o.delivery_fee, 'total', o.total,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
              'id', i.menu_item_id, 'name', i.name, 'price', i.price, 'q', i.qty, 'note', i.note) order by i.id)
             from order_items i where i.order_id = o.id), '[]'::jsonb))
  from orders o where o.token = t
$$;

-- ---------- دوال المندوب (يغيّر طلباته هو بس، وبحقول محدّدة) ----------
create function rider_take(oid bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from riders where user_id = auth.uid() and active) then raise exception 'not_rider'; end if;
  update orders set status = 'out_for_delivery'
   where id = oid and rider_id = auth.uid() and status in ('confirmed','preparing');
  if not found then raise exception 'cannot_take'; end if;
end $$;

create function rider_mark_delivered(oid bigint, amount numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from riders where user_id = auth.uid() and active) then raise exception 'not_rider'; end if;
  if amount is null or amount < 0 then raise exception 'bad_amount'; end if;
  update orders set status = 'delivered', cash_collected = amount, delivered_at = now()
   where id = oid and rider_id = auth.uid() and status = 'out_for_delivery';
  if not found then raise exception 'cannot_deliver'; end if;
end $$;

revoke execute on function rider_take(bigint), rider_mark_delivered(bigint, numeric), is_cashier() from public, anon;
grant  execute on function rider_take(bigint), rider_mark_delivered(bigint, numeric), is_cashier() to authenticated;
grant  execute on function place_order(jsonb), get_order(uuid) to anon, authenticated;

-- تحديثات مباشرة لصفحة الكاشير (RLS يطبّق عليها: بس الكاشير يشوف)
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table orders;
  end if;
end $$;

-- عرض اليوم: صنف واحد بسعر خاص (null = مافي عرض)
alter table restaurant_settings
  add column if not exists special_item_id bigint references menu_items(id) on delete set null,
  add column if not exists special_price numeric check (special_price >= 0);

-- صور المنيو: الكل يشوفها، والكاشير بس يرفع
insert into storage.buckets (id, name, public) values ('menu', 'menu', true) on conflict (id) do nothing;
drop policy if exists "menu photos cashier" on storage.objects;
create policy "menu photos cashier" on storage.objects for all to authenticated
  using (bucket_id = 'menu' and public.is_cashier()) with check (bucket_id = 'menu' and public.is_cashier());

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

-- خيارات الأصناف، الاستلام من المطعم، ومناطق التوصيل
alter table menu_items add column if not exists options jsonb not null default '[]'::jsonb;  -- [{"name":"كبير","price":1000,"size":true}]
alter table order_items add column if not exists options jsonb not null default '[]'::jsonb;
alter table orders add column if not exists pickup boolean not null default false;
alter table orders alter column lat drop not null, alter column lng drop not null;
alter table restaurant_settings
  add column if not exists delivery_method text not null default 'distance' check (delivery_method in ('distance','zones')),
  add column if not exists zones jsonb not null default
    '[{"name":"بحري","fee":1500,"lat":15.64,"lng":32.53,"radiusKm":6},{"name":"أم درمان","fee":3000,"lat":15.64,"lng":32.48,"radiusKm":8}]'::jsonb;

create or replace function place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s restaurant_settings; it jsonb; mi menu_items; q int; z jsonb;
  nm text; ph text; la double precision; ln double precision; h int; pick boolean;
  km double precision; fee numeric := 0; food numeric := 0; oid bigint; tok uuid;
  chosen text[]; extra numeric; found_n int; sizes_n int; unit numeric; lines jsonb := '[]'::jsonb;
begin
  select * into s from restaurant_settings where id = 1;
  if not s.is_open then raise exception 'closed'; end if;
  h := extract(hour from now() at time zone 'Africa/Khartoum');
  if not (case when s.open_hour < s.close_hour then h >= s.open_hour and h < s.close_hour
               else h >= s.open_hour or h < s.close_hour end)
    then raise exception 'closed'; end if;

  nm := btrim(coalesce(p->>'name',''));
  ph := regexp_replace(coalesce(p->>'phone',''), '\s', '', 'g');
  if char_length(nm) not between 2 and 60 then raise exception 'bad_name'; end if;
  if ph !~ '^\+?[0-9]{9,14}$' then raise exception 'bad_phone'; end if;
  if jsonb_typeof(p->'items') is distinct from 'array'
     or jsonb_array_length(p->'items') not between 1 and 30
    then raise exception 'bad_items'; end if;
  if (select count(*) from orders where phone = ph and created_at > now() - interval '10 minutes') >= 5
    then raise exception 'too_many'; end if;

  pick := coalesce((p->>'pickup')::boolean, false);
  if not pick then
    la := (p->>'lat')::double precision;  ln := (p->>'lng')::double precision;
    if la is null or ln is null or la not between -90 and 90 or ln not between -180 and 180
      then raise exception 'bad_location'; end if;
    if s.delivery_method = 'zones' then
      select e.value into z from jsonb_array_elements(s.zones) with ordinality e
       where 6371 * 2 * asin(sqrt(power(sin(radians(la - (e.value->>'lat')::float8) / 2), 2)
             + cos(radians((e.value->>'lat')::float8)) * cos(radians(la)) * power(sin(radians(ln - (e.value->>'lng')::float8) / 2), 2)))
             <= (e.value->>'radiusKm')::float8
       order by e.ordinality limit 1;
      if z is null then raise exception 'out_of_range'; end if;
      fee := (z->>'fee')::numeric;
    else
      km := 6371 * 2 * asin(sqrt(power(sin(radians(la - s.lat) / 2), 2)
            + cos(radians(s.lat)) * cos(radians(la)) * power(sin(radians(ln - s.lng) / 2), 2)));
      if km > s.delivery_max_km then raise exception 'out_of_range'; end if;
      fee := round((s.delivery_base + s.delivery_per_km * km::numeric) / 100) * 100;
    end if;
  end if;

  for it in select value from jsonb_array_elements(p->'items') loop
    select * into mi from menu_items where id = (it->>'id')::bigint and not hidden and not sold_out;
    if not found then raise exception 'item_unavailable'; end if;
    q := (it->>'q')::int;
    if q is null or q not between 1 and 50 then raise exception 'bad_qty'; end if;
    chosen := array(select jsonb_array_elements_text(coalesce(it->'opts', '[]'::jsonb)));
    select coalesce(sum((o->>'price')::numeric), 0), count(*), count(*) filter (where (o->>'size')::boolean)
      into extra, found_n, sizes_n
      from jsonb_array_elements(mi.options) o where o->>'name' = any(chosen);
    -- كل خيار لازم يكون موجود، ولو الصنف عنده أحجام لازم حجم واحد بالظبط
    if found_n <> cardinality(chosen)
       or sizes_n <> (case when exists (select 1 from jsonb_array_elements(mi.options) o where (o->>'size')::boolean) then 1 else 0 end)
      then raise exception 'bad_options'; end if;
    unit := (case when mi.id = s.special_item_id and s.special_price is not null then s.special_price else mi.price end) + extra;
    food := food + unit * q;
    lines := lines || jsonb_build_object('id', mi.id, 'price', unit, 'q', q, 'opts', to_jsonb(chosen),
      'name', mi.name || case when cardinality(chosen) > 0 then ' (' || array_to_string(chosen, '، ') || ')' else '' end,
      'note', nullif(left(btrim(coalesce(it->>'note','')), 80), ''));
  end loop;

  insert into orders (customer_name, phone, address_note, lat, lng, notes, food_total, delivery_fee, total, pickup)
  values (nm, ph, left(btrim(coalesce(p->>'address_note','')), 200), la, ln,
          left(btrim(coalesce(p->>'notes','')), 200), food, fee, food + fee, pick)
  returning id, token into oid, tok;

  insert into order_items (order_id, menu_item_id, name, price, qty, note, options)
  select oid, (l->>'id')::bigint, l->>'name', (l->>'price')::numeric, (l->>'q')::int, l->>'note', l->'opts'
  from jsonb_array_elements(lines) l;

  return jsonb_build_object('id', oid, 'token', tok, 'fee', fee, 'food_total', food, 'total', food + fee);
end $$;

create or replace function get_order(t uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', o.id, 'status', o.status, 'created_at', o.created_at, 'pickup', o.pickup,
    'rated', exists (select 1 from ratings r where r.order_id = o.id),
    'name', o.customer_name, 'fee', o.delivery_fee, 'total', o.total,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
              'id', i.menu_item_id, 'name', i.name, 'price', i.price, 'q', i.qty, 'note', i.note, 'opts', i.options) order by i.id)
             from order_items i where i.order_id = o.id), '[]'::jsonb))
  from orders o where o.token = t
$$;

-- ---------- بيانات أولية: منيو الكاهن التجريبي ----------
insert into categories (name, sort) values
  ('شاورما',1),('مشاوي وكبدة',2),('برجر وبيتزا وفطاير',3),('مشروبات',4);
insert into menu_items (category_id, name, description, price, image_key, popular, sold_out, sort) values
  (1,'شاورما دجاج','شاورما مقرمشة في خبز صاج مع بطاطس ومخلل وثومية.',8000,'shawarma',true,false,1),
  (2,'أقاشي','أصابع لحم مشوية مع سلطة وصلصة البيت.',7000,'okashi',false,false,1),
  (2,'كبدة','كبدة مطهية بالبصل والتوابل على الطريقة السودانية.',12000,'kebda',false,false,2),
  (3,'برجر لحم','لحم بقري مشوي، جبنة شيدر، خس وطماطم وبصل.',10000,'burger',true,false,1),
  (3,'بيتزا دجاج','دجاج متبّل، موزاريلا، بصل أحمر وكزبرة.',8500,'pizza',true,false,2),
  (3,'فطيرة شامية','فطيرة مخبوزة بالفرن محشوة بالجبن والدجاج.',4000,'fatira',false,false,3),
  (4,'ليمون بالنعناع','عصير طازج، حبّة باردة.',2000,'lemon',false,false,1),
  (4,'مانجو','مانجو طبيعي بدون إضافات.',2500,'mango',false,false,2),
  (4,'مياه معدنية','قارورة صغيرة.',500,'water',false,false,3);

-- ---------- صلاحيات Data API ----------
-- Supabase ما بقى يدّي الجداول الجديدة صلاحيات تلقائيا. الحماية الفعلية لسه في RLS.
grant usage on schema public to anon, authenticated, service_role;
grant select on restaurant_settings, categories, menu_items to anon;
grant select, insert, update, delete on restaurant_settings, categories, menu_items, riders, orders, order_items, ratings to authenticated;
grant select on admins to authenticated;
grant all on restaurant_settings, categories, menu_items, admins, riders, orders, order_items, ratings to service_role;
