// بيانات المنيو التجريبية. الأسعار والأصناف تتحدث من لوحة الإدارة عند ربط قاعدة البيانات.
import burger from './assets/burger.png'
import pizza from './assets/pizza.jpg'
import fatira from './assets/fatira.jpg'
import okashi from './assets/okashi.jpg'
import kebda from './assets/kebda.jpg'
import sh1 from './assets/shawarma1.jpg'
import sh2 from './assets/shawarma2.jpg'
import mango from './assets/juice-mango.jpg'
import strawberry from './assets/juice-strawberry.jpg'
import orange from './assets/juice-orange.jpg'
import lemon from './assets/juice-lemon.jpg'
import grill from './assets/grill.jpg'
import banana from './assets/banana.jpg'
import guava from './assets/guava.jpg'
import crispy from './assets/crispy.jpg'
import grillQuarter from './assets/grill-quarter.jpg'
import grillHalf from './assets/grill-half.jpg'
import agashiRegular from './assets/agashi-regular.jpg'
import agashiJumbo from './assets/agashi-jumbo.jpg'
import pizzaMix from './assets/pizza-mix.jpg'
import pizzaHotdog from './assets/pizza-hotdog.jpg'
import pizzaMeat from './assets/pizza-meat.jpg'
import pizzaChicken from './assets/pizza-chicken.jpg'
import mangoMilk from './assets/mango-milk.jpg'
import shawarmaRegular from './assets/shawarma-regular.jpg'
import shawarmaJumbo from './assets/shawarma-jumbo.jpg'
import water from './assets/water.jpg'

export const categories = [
  { id: 'pizza', name: 'بيتزا' },
  { id: 'sand', name: 'سندوتشات' },
  { id: 'grill', name: 'مشويات' },
  { id: 'juice', name: 'مشروبات' },
]

const size = (name, price) => ({ name, price, size: true }) // سعر الحجم = الزيادة على السعر الأساسي
const sizes = [size('صغيرة', 0), size('وسط', 5000), size('كبيرة', 15000), size('عائلية', 20000)]
// ملاحظة: كثير من الأسعار تقريبية، راجعها
export const items = [
  { id: 1, cat: 'pizza', key: "pizzaMix", name: 'بيتزا الكاهن مكس', desc: '', price: 35000, icon: '🍕', imgs: [pizzaMix], popular: true, options: sizes },
  { id: 2, cat: 'pizza', key: "pizzaChicken", name: 'بيتزا بالفراخ', desc: '', price: 35000, icon: '🍕', imgs: [pizzaChicken], popular: true, options: sizes },
  { id: 3, cat: 'pizza', key: "pizzaMeat", name: 'بيتزا بالحمة', desc: '', price: 35000, icon: '🍕', imgs: [pizzaMeat], options: sizes },
  { id: 4, cat: 'pizza', key: "pizzaHotdog", name: 'بيتزا هوت دوق', desc: '', price: 35000, icon: '🍕', imgs: [pizzaHotdog], options: sizes },
  { id: 5, cat: 'sand', key: "shawarmaRegular", name: 'شاورما عادي', desc: '', price: 8000, icon: '🌯', imgs: [shawarmaRegular], popular: true },
  { id: 6, cat: 'sand', key: "shawarmaJumbo", name: 'شاورما جامبو', desc: '', price: 12000, icon: '🌯', imgs: [shawarmaJumbo] },
  { id: 7, cat: 'sand', key: "crispy", name: 'كرسبي', desc: '', price: 10000, icon: '🍗', imgs: [crispy] },
  { id: 8, cat: 'sand', key: "agashiRegular", name: 'أقاشي عادي', desc: '', price: 7000, icon: '🍢', imgs: [agashiRegular] },
  { id: 9, cat: 'sand', key: "agashiJumbo", name: 'أقاشي جامبو', desc: '', price: 10000, icon: '🍢', imgs: [agashiJumbo] },
  { id: 10, cat: 'grill', key: "grillQuarter", name: 'ربع مشوي', desc: '', price: 15000, icon: '🍗', imgs: [grillQuarter] },
  { id: 11, cat: 'grill', key: "grillHalf", name: 'نص مشوي', desc: '', price: 30000, icon: '🍗', imgs: [grillHalf] },
  { id: 12, cat: 'grill', key: "grill", name: 'كيلو مشوي', desc: '', price: 55000, icon: '🍗', imgs: [grill] },
  { id: 13, cat: 'juice', key: "mango", name: 'منقة سادة', desc: '', price: 5000, icon: '🥭', imgs: [mango] },
  { id: 14, cat: 'juice', key: "mangoMilk", name: 'منقة باللبن', desc: '', price: 7000, icon: '🥭', imgs: [mangoMilk] },
  { id: 15, cat: 'juice', key: "strawberry", name: 'فراولة باللبن', desc: '', price: 10000, icon: '🍓', imgs: [strawberry] },
  { id: 16, cat: 'juice', key: "orange", name: 'برتقال', desc: '', price: 5000, icon: '🍊', imgs: [orange], popular: true },
  { id: 17, cat: 'juice', key: "lemon", name: 'ليمون بالنعناع', desc: '', price: 3000, icon: '🍋', imgs: [lemon] },
  { id: 18, cat: 'juice', key: "banana", name: 'موز باللبن', desc: '', price: 5000, icon: '🍌', imgs: [banana] },
  { id: 19, cat: 'juice', key: "guava", name: 'جوافة باللبن', desc: '', price: 5000, icon: '🥤', imgs: [guava] },
  { id: 20, cat: 'juice', key: "water", name: 'مياه معدنية', desc: '', price: 3000, icon: '💧', imgs: [water] },
]

// الصور والأيقونات المدمجة: ترتبط بحقل image_key في قاعدة البيانات
export const art = {
  shawarma: { imgs: [sh1, sh2], icon: '🌯' }, okashi: { imgs: [okashi], icon: '🍢' }, kebda: { imgs: [kebda], icon: '🥘' },
  burger: { imgs: [burger], icon: '🍔', fit: 'contain' }, pizza: { imgs: [pizza], icon: '🍕' }, fatira: { imgs: [fatira], icon: '🥟' },
  banana: { imgs: [banana], icon: '🍌' }, orange: { imgs: [orange], icon: '🍊' }, strawberry: { imgs: [strawberry], icon: '🍓' }, lemon: { imgs: [lemon], icon: '🍋' }, mango: { imgs: [mango], icon: '🥭' }, water: { imgs: [water], icon: '💧' }, pizzaChicken: { imgs: [pizzaChicken], icon: '🍽️' }, mangoMilk: { imgs: [mangoMilk], icon: '🍽️' }, shawarmaRegular: { imgs: [shawarmaRegular], icon: '🍽️' }, shawarmaJumbo: { imgs: [shawarmaJumbo], icon: '🍽️' }, pizzaMix: { imgs: [pizzaMix], icon: '🍕' }, pizzaHotdog: { imgs: [pizzaHotdog], icon: '🍕' }, pizzaMeat: { imgs: [pizzaMeat], icon: '🍕' }, grillQuarter: { imgs: [grillQuarter], icon: '🍽️' }, grillHalf: { imgs: [grillHalf], icon: '🍽️' }, agashiRegular: { imgs: [agashiRegular], icon: '🍽️' }, agashiJumbo: { imgs: [agashiJumbo], icon: '🍽️' }, guava: { imgs: [guava], icon: '🥤' }, grill: { imgs: [grill], icon: '🍗' }, crispy: { imgs: [crispy], icon: '🍗' },
}

const byName = {
  'مياه معدنية': 'water',
  'أقاشي جامبو': 'agashiJumbo',
  'أقاشي عادي': 'agashiRegular',
  'بيتزا الكاهن مكس': 'pizzaMix',
  'بيتزا بالفراخ': 'pizzaChicken',
  'بيتزا بالحمة': 'pizzaMeat',
  'بيتزا باللحمة': 'pizzaMeat',
  'بيتزا هوت دوق': 'pizzaHotdog',
  'شاورما عادي': 'shawarmaRegular',
  'شاورما جامبو': 'shawarmaJumbo',
  'منقة باللبن': 'mangoMilk',
  'منقة سادة': 'mango',
  'كرسبي': 'crispy',
  'ربع مشوي': 'grillQuarter',
  'نص مشوي': 'grillHalf',
  'كيلو مشوي': 'grill',
  'موز باللبن': 'banana',
  'جوافة باللبن': 'guava',
  'فراولة باللبن': 'strawberry',
  'برتقال': 'orange',
  'ليمون بالنعناع': 'lemon',
}

// صورة صف من جدول المنيو (للوحة الإدارة)
export const imgFor = i => i.image_url || (art[byName[i.name?.trim()]] || art[i.image_key])?.imgs?.[0]

// يستبدل المنيو التجريبي بالمنيو الحقيقي من قاعدة البيانات
export function applyMenu(cats, its, st) {
  categories.splice(0, categories.length, ...cats.map(c => ({ id: c.id, name: c.name })))
  items.splice(0, items.length, ...its.map(i => { const a = art[byName[i.name?.trim()]] || art[i.image_key] || {}
    const deal = st?.special_item_id === i.id && st.special_price != null
    return { id: i.id, cat: i.category_id, name: i.name, desc: i.description, price: Number(deal ? st.special_price : i.price), deal, oldPrice: Number(i.price), icon: a.icon || '🍽️',
      imgs: i.image_url ? [i.image_url] : (a.imgs || []), fit: a.fit, popular: i.popular, soldOut: i.sold_out, options: i.options || [] } }))
}
