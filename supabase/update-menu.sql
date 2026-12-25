-- المنيو الكامل + موقع المطعم + رسوم التوصيل. شغّله في SQL Editor.
-- مناسب سواء شغّلت الملف القديم أو لا. لو شغّلته تاني ما بمسح تعديلاتك.
-- تنبيه: كثير من الأسعار تقريبية، راجعها من صفحة الكاشير.
do $$
declare r record; cid bigint; mid bigint;
begin
  if exists (select 1 from menu_items where name = 'بيتزا بالحمة') then return; end if;

  update menu_items set hidden = true where name in
    ('أقاشي','كبدة','برجر لحم','بيتزا دجاج','فطيرة شامية','مانجو','مياه معدنية','شاورما دجاج');
  update menu_items set name = 'بيتزا هوت دوق' where name = 'بيتزا هوت دوق عائلية';
  update restaurant_settings set special_item_id = null, special_price = null,
    lat = 15.750028, lng = 32.586250, delivery_method = 'distance', delivery_base = 0, delivery_per_km = 10000 where id = 1;

  for r in select * from (values
    ('بيتزا', 'بيتزا الكاهن مكس', 35000, 'pizzaMix', true, 1, '[{"name": "صغيرة", "price": 0, "size": true}, {"name": "وسط", "price": 5000, "size": true}, {"name": "كبيرة", "price": 15000, "size": true}, {"name": "عائلية", "price": 20000, "size": true}]'),
    ('بيتزا', 'بيتزا بالفراخ', 35000, 'pizzaChicken', true, 2, '[{"name": "صغيرة", "price": 0, "size": true}, {"name": "وسط", "price": 5000, "size": true}, {"name": "كبيرة", "price": 15000, "size": true}, {"name": "عائلية", "price": 20000, "size": true}]'),
    ('بيتزا', 'بيتزا بالحمة', 35000, 'pizzaMeat', false, 3, '[{"name": "صغيرة", "price": 0, "size": true}, {"name": "وسط", "price": 5000, "size": true}, {"name": "كبيرة", "price": 15000, "size": true}, {"name": "عائلية", "price": 20000, "size": true}]'),
    ('بيتزا', 'بيتزا هوت دوق', 35000, 'pizzaHotdog', false, 4, '[{"name": "صغيرة", "price": 0, "size": true}, {"name": "وسط", "price": 5000, "size": true}, {"name": "كبيرة", "price": 15000, "size": true}, {"name": "عائلية", "price": 20000, "size": true}]'),
    ('سندوتشات', 'شاورما عادي', 8000, 'shawarmaRegular', true, 5, '[]'),
    ('سندوتشات', 'شاورما جامبو', 12000, 'shawarmaJumbo', false, 6, '[]'),
    ('سندوتشات', 'كرسبي', 10000, 'crispy', false, 7, '[]'),
    ('سندوتشات', 'أقاشي عادي', 7000, 'agashiRegular', false, 8, '[]'),
    ('سندوتشات', 'أقاشي جامبو', 10000, 'agashiJumbo', false, 9, '[]'),
    ('مشويات', 'ربع مشوي', 15000, 'grillQuarter', false, 10, '[]'),
    ('مشويات', 'نص مشوي', 30000, 'grillHalf', false, 11, '[]'),
    ('مشويات', 'كيلو مشوي', 55000, 'grill', false, 12, '[]'),
    ('عصائر', 'منقة سادة', 5000, 'mango', false, 13, '[]'),
    ('عصائر', 'منقة باللبن', 7000, 'mangoMilk', false, 14, '[]'),
    ('عصائر', 'فراولة باللبن', 10000, 'strawberry', false, 15, '[]'),
    ('عصائر', 'برتقال', 5000, 'orange', true, 16, '[]'),
    ('عصائر', 'ليمون بالنعناع', 3000, 'lemon', false, 17, '[]'),
    ('عصائر', 'موز باللبن', 5000, 'banana', false, 18, '[]'),
    ('عصائر', 'جوافة باللبن', 5000, 'guava', false, 19, '[]')
  ) v(cat, name, price, img, pop, ord, opts) loop
    select id into cid from categories where name = r.cat limit 1;
    if cid is null then
      insert into categories (name, sort) values (r.cat, r.ord) returning id into cid;
    end if;
    select id into mid from menu_items where name = r.name limit 1;
    if mid is null then
      insert into menu_items (category_id, name, price, image_key, popular, sort, options)
      values (cid, r.name, r.price, r.img, r.pop, r.ord, r.opts::jsonb);
    else
      update menu_items set category_id = cid, price = r.price, image_key = r.img, image_url = null, description = '',
        popular = r.pop, sort = r.ord, options = r.opts::jsonb, hidden = false, sold_out = false where id = mid;
    end if;
  end loop;

  -- ترتيب الأقسام، وحذف الأقسام ما بنعرضها من الواجهة لو فاضية
  update categories set sort = array_position(array['بيتزا', 'سندوتشات', 'مشويات', 'عصائر'], name) where name in ('بيتزا', 'سندوتشات', 'مشويات', 'عصائر');
  delete from categories c where name not in ('بيتزا', 'سندوتشات', 'مشويات', 'عصائر')
    and not exists (select 1 from menu_items m where m.category_id = c.id);
end $$;

select c.name as "القسم", m.name as "الصنف", m.price as "السعر"
from menu_items m join categories c on c.id = m.category_id where not m.hidden order by c.sort, m.sort;
