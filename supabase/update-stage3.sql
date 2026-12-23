-- لقاعدة بيانات قديمة: شغّل update-stage2.sql أولا ثم الملف ده
-- عرض اليوم: صنف واحد بسعر خاص (null = مافي عرض)
alter table restaurant_settings
  add column if not exists special_item_id bigint references menu_items(id) on delete set null,
  add column if not exists special_price numeric check (special_price >= 0);

-- صور المنيو: الكل يشوفها، والكاشير بس يرفع
insert into storage.buckets (id, name, public) values ('menu', 'menu', true) on conflict (id) do nothing;
drop policy if exists "menu photos cashier" on storage.objects;
create policy "menu photos cashier" on storage.objects for all to authenticated
  using (bucket_id = 'menu' and public.is_cashier()) with check (bucket_id = 'menu' and public.is_cashier());

create or replace function place_order(p jsonb) returns jsonb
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
