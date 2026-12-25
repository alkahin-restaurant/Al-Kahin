-- يربط الصور الجديدة بالأصناف. آمن تشغّله أكتر من مرة، وما بغيّر الأسعار.
update menu_items set image_key = case
    when name in ('ربع مشوي','نص مشوي','كيلو مشوي') then 'grill'
    when name = 'كرسبي' then 'crispy'
    when name = 'موز باللبن' then 'banana'
    else 'guava' end
where name in ('ربع مشوي','نص مشوي','كيلو مشوي','كرسبي','موز باللبن','جوافة باللبن');
