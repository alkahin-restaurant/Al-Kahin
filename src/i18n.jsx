import { useSyncExternalStore } from 'react'
import { items } from './menu'
// أي نص عربي جديد في صفحات الزبون أضف ترجمته هنا: عربي=English
const D=`اطلب الآن=Order now
الرئيسية=Home
المنيو=Menu
السلة=Cart
استلمنا طلبك=We got your order
نجهّز طلبك=Preparing your order
في الطريق ليك=On the way
وصل طلبك=Delivered
جاهز للاستلام=Ready for pickup
استلمته=Picked up
الكاشير حيتصل بيك لتأكيد الطلب=The cashier will call to confirm.
المطعم حيتصل بيك لتأكيد الطلب=We will call to confirm.
المطبخ بجهّز أكلك هسي=The kitchen is cooking your food.
المندوب خرج بطلبك. جهّز الكاش=Your rider is out. Have cash ready.
بالهناء والعافية! شكرا لطلبك=Enjoy your meal! Thanks for ordering.
طلبك جاهز، تعال استلمه=Your order is ready for pickup.
الأكثر طلبا=Popular
🔥 الأكثر طلبا=🔥 Popular
نفد=Sold out
اختار=Choose
أضف=Add
مقفول=Closed
طلبك الأخير #=Last order #
تابع=Track
اطلب تاني=Reorder
أضف للسلة=Add to cart
فتّش على وجبة=Search for a meal…
بحث=Search
نتائج البحث=Search results
ما لقينا “=Nothing found for “
” في المنيو=” on the menu.
رجوع للمنيو=Back to menu
للاستفسار=Questions?
السلة فاضية=Cart is empty
سلتك=Your cart
سلتك فاضية. اختار وجبتك وضيفها=Your cart is empty. Pick a meal.
تصفّح المنيو=Browse menu
ملاحظة (مثلا: بدون بصل=Note (e.g. no onions)
الطلبات=Items
التوصيل=Delivery
استلام من المطعم=Pickup
حسب موقعك=Depends on location
الإجمالي بدون التوصيل=Total before delivery
إتمام الطلب=Checkout
المطعم مقفول الآن=We are closed now
بياناتك=Your details
الاسم=Name
رقم الهاتف=Phone number
توصيل=Delivery
استلام=Pickup
موقع التوصيل=Delivery location
وصف المكان (اختياري=Place description (optional)
ملاحظات للطلب (اختياري=Order notes (optional)
طلبك=Your order
بعد تحديد موقعك=After you set your location
الإجمالي عند الاستلام=Total on delivery
جاري الإرسال=Sending…
أرسل الطلب=Place order
اكتب اسمك ورقمك=Enter your name and number.
اكتب اسمك ورقمك وحدّد موقعك على الخريطة=Enter name, number and map location.
طلب رقم=Order number
الإجمالي=Total
كاش عند الاستلام=Cash on delivery
كاش للمندوب=Cash to rider
اطلب تاني نفس الطلب=Order the same again
عرض اليوم=Today's deal
حدّد موقعي=Use my location
أو اضغط على الخريطة، وتقدر تسحب الدبوس لمكانك بالظبط=Or tap the map and drag the pin.
كيف كان طلبك=How was your order?
تعليق (اختياري=Comment (optional)
أرسل التقييم=Send rating
شكرا على تقييمك=Thanks for your rating!
شاورما=Shawarma
بيتزا=Pizza
عصائر=Juices
بيتزا الكاهن مكس=Al Kahin mix pizza
بيتزا بالفراخ=Chicken pizza
بيتزا هوت دوق=Hot dog pizza
بيتزا بالحمة=Meat pizza
كبيرة=Large
سندوتشات=Sandwiches
مشويات=Grills
شاورما عادي=Regular shawarma
شاورما جامبو=Jumbo shawarma
كرسبي=Crispy
أقاشي عادي=Regular agashi
أقاشي جامبو=Jumbo agashi
ربع مشوي=Quarter grill
نص مشوي=Half grill
كيلو مشوي=One kilo grill
منقة سادة=Mango juice
منقة باللبن=Mango milk
ليمون بالنعناع=Mint lemonade
جوافة باللبن=Guava milk
موز باللبن=Banana milk
برتقال=Orange juice
فراولة باللبن=Strawberry milk
صغيرة=Small
وسط=Medium
عائلية=Family
واتساب=WhatsApp
· للاستفسار=· Contact
🛵 توصيل=🛵 Delivery
🛍️ استلام=🛍️ Pickup
(كاش عند الاستلام=(cash on delivery)
كلّم المطعم في واتساب=WhatsApp the restaurant
للعرض فقط: تقدّم الحالة ←=Demo only: advance status
الكاهن=Al Kahin
بحري، الكدرو، جنوب آخر محطة=Bahri, Al Kadaro, south of the last station
يوميا من 8 صباحا إلى 11 مساء=Daily, 8 AM to 11 PM
مشاوي وكبدة=Grills & liver
برجر وبيتزا وفطاير=Burgers, pizza & pastries
مشروبات=Drinks
ثبّت تطبيق الكاهن=Install the Al Kahin app
أيقونة في شاشة تلفونك، وتطلب أسرع=An icon on your phone, and faster ordering.
من زر المشاركة اختار «إضافة إلى الشاشة الرئيسية»=Tap Share, then “Add to Home Screen”.
ثبّت=Install
وقت الطلب=When
هسي=Now
وقت لاحق=Later
طريقة الدفع=Payment
💵 كاش=💵 Cash
📱 بنكك=📱 Bankak
أرسل الطلب أول، وبعدها حنديك رقم الحساب ورقم الطلب عشان تحوّل=Send the order first, then we show the account and order number for your transfer.
الإجمالي=Total
(بنكك=(Bankak)
✓ تم تأكيد التحويل. طلبك مدفوع=✓ Transfer confirmed. Your order is paid.
استلمنا رقم العملية=We got your transaction number
الكاشير بيتأكد منه في كشف الحساب قبل التحضير=The cashier checks it against the bank statement before cooking.
عدّل الرقم=Edit number
ادفع ببنكك=Pay with Bankak
المبلغ=Amount
رقم الحساب=Account number
باسم=Name
انسخ رقم الحساب=Copy account number
تم النسخ=Copied
اكتب رقم الطلب في تعليق التحويل=Write this order number in the transfer comment
رقم العملية=Transaction number
أرسل رقم العملية=Send transaction number
⏰ طلبك محجوز لوقت=⏰ Your order is booked for
المندوب خرج بطلبك=Your rider is out.
طلبك محجوز. حنجهزه في وقته=Your order is booked. We will cook it on time.
المطعم مقفول الآن. نفتح يوميا الساعة=We are closed. We open daily at
ممكن تطلب هسي لوقت لاحق=You can still order for later.
المطعم مقفول مؤقتا=Temporarily closed
الوقت المختار ما متاح. اختار وقت تاني=That time is not available. Pick another.
رقم العملية غير صحيح=Invalid transaction number.
رقم العملية ده مستعمل قبل كده=This transaction number was already used.
إغلاق=Close
متابعة الطلب=Track your order
جاري تحميل طلبك=Loading your order…
ما لقينا الطلب ده=We could not find this order.
ما قدرنا نحمّل طلبك. اتأكد من النت=Could not load your order. Check your connection.
حاول تاني=Try again
رقم الهاتف غير صحيح. مثال: 0912345678=Invalid phone number. Example: 0912345678`
const key=s=>s.trim().replace(/[).:؟!… ]+$/,'')
const EN=Object.fromEntries(D.split('\n').map(l=>l.split('=')))
// الترجمة بالاسم، ما برقم الصنف
'تضيف موية معاك:Add water|+ أضف:+ Add|أو اكتب ملاحظتك هنا:Or type your note here|بدون بصل:No onion|بدون شطة:No chili|زيادة شطة:Extra chili|بدون مخلل:No pickles|بدون زيتون:No olives|محمرة زيادة:Well done|مستوية شديد:Well cooked|بدون سكر:No sugar|سكر خفيف:Less sugar|بدون تلج:No ice|باردة:Cold|مياه معدنية:Mineral water|مشروبات:Drinks|بيتزا الكاهن مكس:Al Kahin mix pizza|بيتزا بالفراخ:Chicken pizza|بيتزا بالحمة:Meat pizza|بيتزا هوت دوق:Hot dog pizza|شاورما عادي:Regular shawarma|شاورما جامبو:Jumbo shawarma|كرسبي:Crispy chicken|أقاشي عادي:Regular agashi|أقاشي جامبو:Jumbo agashi|ربع مشوي:Quarter grill|نص مشوي:Half grill|كيلو مشوي:1 kg grill|منقة سادة:Mango juice|منقة باللبن:Mango with milk|فراولة باللبن:Strawberry with milk|برتقال:Orange juice|ليمون بالنعناع:Mint lemonade|موز باللبن:Banana with milk|جوافة باللبن:Guava with milk'.split('|').forEach(p=>{const[a,e]=p.split(':');EN[a]=e})
const tr=s=>{const k=key(s);const v=EN[k]??k.replace(/^السلة \((.+)$/,'Cart ($1)').replace(/ م$/,' PM').replace(/ ص$/,' AM').replace(/^أضف للسلة ·/,'Add to cart ·').replace(/الكاهن · للاستفسار/,'Al Kahin · Contact').replace(/بيتزا|شاورما|مشاوي|برجر|الكاهن/g,w=>s.includes('●')?{'بيتزا':'Pizza','شاورما':'Shawarma','مشاوي':'Grills','برجر':'Burgers','الكاهن':'Al Kahin'}[w]:w)
  const out=(v===k?s:s.match(/^\s*/)[0]+v+s.match(/\s*$/)[0]).replace(/جاهز خلال (.+) دقيقة تقريباً\.?/,'Ready in about $1 min').replace(/دقيقة/g,'min').replace(/ج\.س\.?/g,'SDG').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/٬/g,',');return out}
let lang='ar';try{lang=localStorage.getItem('lang')||'ar'}catch{}
const subs=new Set()
function put(o,p){const c=o[p];if(c==null)return;const m=o['__'+p]
  if(lang==='en'){if(m&&m[1]===c)return;const e=tr(c);if(e!==c){o['__'+p]=[c,e];o[p]=e}}else if(m&&m[1]===c)o[p]=m[0]}
const attrs=['placeholder','ariaLabel']
function walk(n){if(n.nodeType===3)put(n,'nodeValue');else if(n.nodeType===1){attrs.forEach(a=>put(n,a));n.childNodes.forEach(walk)}}
function apply(){const h=document.documentElement;h.lang=lang;h.dir=lang==='en'?'ltr':'rtl';walk(document.body)}
export function startI18n(){new MutationObserver(ms=>ms.forEach(m=>{if(m.type==='childList')m.addedNodes.forEach(walk);else if(m.type==='attributes')attrs.forEach(a=>put(m.target,a));else walk(m.target)}))
  .observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label']});apply()}
export function toggleLang(){lang=lang==='en'?'ar':'en';try{localStorage.setItem('lang',lang)}catch{}apply();subs.forEach(f=>f())}
export const useLang=()=>useSyncExternalStore(f=>{subs.add(f);return()=>subs.delete(f)},()=>lang)
export function LangBtn(){const l=useLang();return <button className="lang" onClick={toggleLang}>{l==='en'?'عربي':'English'}</button>}
