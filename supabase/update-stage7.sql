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
