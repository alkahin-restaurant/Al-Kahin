-- إضافة المياه المعدنية (شغّله مرة واحدة). غيّر السعر لو داير.
update categories set name = 'مشروبات' where name = 'عصائر';
insert into menu_items (category_id, name, price, image_key, sort)
select id, 'مياه معدنية', 3000, 'water', 20 from categories
where name = 'مشروبات' and not exists (select 1 from menu_items where name = 'مياه معدنية');
update menu_items set price = 3000 where name = 'مياه معدنية';
