-- يربط كل الصور الجديدة بالأصناف. آمن تشغّله أكتر من مرة، وما بغيّر الأسعار.
update menu_items set image_key = case name
    when 'ربع مشوي' then 'grillQuarter'
    when 'نص مشوي' then 'grillHalf'
    when 'كيلو مشوي' then 'grill'
    when 'كرسبي' then 'crispy'
    when 'موز باللبن' then 'banana'
    when 'جوافة باللبن' then 'guava'
    when 'بيتزا بالفراخ' then 'pizzaChicken'
    when 'منقة باللبن' then 'mangoMilk'
    when 'شاورما عادي' then 'shawarmaRegular'
    when 'شاورما جامبو' then 'shawarmaJumbo'
    when 'بيتزا الكاهن مكس' then 'pizzaMix'
    when 'بيتزا هوت دوق' then 'pizzaHotdog'
    when 'بيتزا بالحمة' then 'pizzaMeat'
    when 'أقاشي عادي' then 'agashiRegular'
    when 'أقاشي جامبو' then 'agashiJumbo'
    else image_key end
where name in ('أقاشي جامبو','أقاشي عادي','بيتزا الكاهن مكس','بيتزا هوت دوق','بيتزا بالحمة','ربع مشوي','نص مشوي','كيلو مشوي','كرسبي','موز باللبن','جوافة باللبن','بيتزا بالفراخ','منقة باللبن','شاورما عادي','شاورما جامبو');
