-- الدفع ببنكك + الطلب لوقت لاحق.
-- شغّله في SQL Editor قبل نشر الموقع الجديد. لو شغّلته مرتين ما بيضر.
begin;

alter table orders add column if not exists payment_method text not null default 'cash';
alter table orders add column if not exists payment_ref text;
alter table orders add column if not exists payment_ref_at timestamptz;
alter table orders add column if not exists paid_at timestamptz;
alter table orders add column if not exists scheduled_for timestamptz;
alter table orders drop constraint if exists orders_payment_method_check;
alter table orders add constraint orders_payment_method_check check (payment_method in ('cash','bankak'));
-- رقم العملية ما بيتكرر، عشان نفس التحويل ما يتستعمل مرتين
create unique index if not exists orders_payment_ref_key on orders (payment_ref) where payment_ref is not null;

create or replace function public.place_order(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare
  s restaurant_settings; it jsonb; mi menu_items; q int; z jsonb;
  nm text; ph text; la double precision; ln double precision; h int; pick boolean;
  km double precision; fee numeric := 0; food numeric := 0; oid bigint; tok uuid;
  chosen text[]; extra numeric; found_n int; sizes_n int; unit numeric; lines jsonb := '[]'::jsonb;
  pay text; sched timestamptz;
begin
  select * into s from restaurant_settings where id = 1;
  -- زر القفل بتاع الكاشير بيوقف كل الطلبات، حتى المؤجلة
  if not s.is_open then raise exception 'closed'; end if;

  begin sched := nullif(p->>'scheduled_for','')::timestamptz;
  exception when others then raise exception 'bad_time'; end;
  -- الطلب المؤجل: اليوم أو بكرة، وبعد ٢٠ دقيقة على الأقل
  if sched is not null and (sched < now() + interval '20 minutes'
     or (sched at time zone 'Africa/Khartoum')::date > (now() at time zone 'Africa/Khartoum')::date + 1)
    then raise exception 'bad_time'; end if;
  h := extract(hour from coalesce(sched, now()) at time zone 'Africa/Khartoum');
  if not (case when s.open_hour < s.close_hour then h >= s.open_hour and h < s.close_hour
               else h >= s.open_hour or h < s.close_hour end)
    then raise exception '%', case when sched is null then 'closed' else 'bad_time' end; end if;

  pay := coalesce(nullif(p->>'payment',''), 'cash');
  if pay not in ('cash','bankak') then raise exception 'bad_payment'; end if;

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

  insert into orders (customer_name, phone, address_note, lat, lng, notes, food_total, delivery_fee, total, pickup, payment_method, scheduled_for)
  values (nm, ph, left(btrim(coalesce(p->>'address_note','')), 200), la, ln,
          left(btrim(coalesce(p->>'notes','')), 200), food, fee, food + fee, pick, pay, sched)
  returning id, token into oid, tok;

  insert into order_items (order_id, menu_item_id, name, price, qty, note, options)
  select oid, (l->>'id')::bigint, l->>'name', (l->>'price')::numeric, (l->>'q')::int, l->>'note', l->'opts'
  from jsonb_array_elements(lines) l;

  return jsonb_build_object('id', oid, 'token', tok, 'fee', fee, 'food_total', food, 'total', food + fee,
                            'payment', pay, 'scheduled_for', sched);
end $function$;

create or replace function public.get_order(t uuid)
returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  select jsonb_build_object(
    'id', o.id, 'status', o.status, 'created_at', o.created_at, 'pickup', o.pickup,
    'rated', exists (select 1 from ratings r where r.order_id = o.id),
    'name', o.customer_name, 'fee', o.delivery_fee, 'total', o.total,
    'payment', o.payment_method, 'payment_ref', o.payment_ref, 'paid', o.paid_at is not null, 'scheduled_for', o.scheduled_for,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
              'id', i.menu_item_id, 'name', i.name, 'price', i.price, 'q', i.qty, 'note', i.note, 'opts', i.options) order by i.id)
             from order_items i where i.order_id = o.id), '[]'::jsonb))
  from orders o where o.token = t
$function$;

-- الزبون يرسل رقم العملية (بالرابط السري بتاع طلبه بس)
create or replace function public.submit_payment(t uuid, ref text)
returns void language plpgsql security definer set search_path to 'public'
as $function$
declare r text;
begin
  r := upper(regexp_replace(translate(coalesce(ref,''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9A-Za-z]', '', 'g'));
  if char_length(r) not between 4 and 40 then raise exception 'bad_ref'; end if;
  update orders o set payment_ref = r, payment_ref_at = now()
   where o.token = t and o.payment_method = 'bankak' and o.paid_at is null and o.status <> 'cancelled';
  if not found then raise exception 'cannot_pay'; end if;
exception when unique_violation then raise exception 'dup_ref';
end $function$;

-- الكاشير بس: confirm تأكيد التحويل، reject رقم غلط، cash تحويل الطلب لكاش
create or replace function public.confirm_payment(p_id bigint, action text)
returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  if not exists (select 1 from admins a where a.user_id = auth.uid() and a.role = 'cashier')
    then raise exception 'denied'; end if;
  if action = 'confirm' then
    update orders set paid_at = now()
     where id = p_id and payment_method = 'bankak' and payment_ref is not null and paid_at is null and status <> 'cancelled';
  elsif action = 'reject' then
    update orders set payment_ref = null, payment_ref_at = null where id = p_id and payment_method = 'bankak' and paid_at is null;
  elsif action = 'cash' then
    update orders set payment_method = 'cash', payment_ref = null, payment_ref_at = null where id = p_id and paid_at is null;
  else raise exception 'bad_action';
  end if;
  if not found then raise exception 'changed'; end if;
end $function$;

revoke all on function public.confirm_payment(bigint, text) from public, anon;
grant execute on function public.confirm_payment(bigint, text) to authenticated;
grant execute on function public.submit_payment(uuid, text) to anon, authenticated;

-- طلب بنكك ما يتحضر قبل تأكيد التحويل، والمندوب ما عليه كاش فيه
create or replace function public.orders_payment_guard()
returns trigger language plpgsql as $function$
begin
  if new.payment_method = 'bankak' then
    if new.status is distinct from old.status and new.status in ('preparing','out_for_delivery','delivered') and new.paid_at is null
      then raise exception 'unpaid'; end if;
    if new.status = 'delivered' then new.cash_collected := 0; new.cash_settled := true; end if;
  end if;
  return new;
end $function$;
drop trigger if exists orders_payment_guard on orders;
create trigger orders_payment_guard before update on orders for each row execute function public.orders_payment_guard();

commit;
