// بيانات تجريبية. في المرحلة القادمة تجي من Supabase.
// popular: علامة الأكثر طلبا. soldOut: نفد (يخفي زر الإضافة).
// imgs: صورة أو أكثر للصنف (لو أكثر من صورة تتبدّل تلقائيا). fit:'contain' للصور بخلفية شفافة.
import burger from './assets/burger.png'
import pizza from './assets/pizza.jpg'
import fatira from './assets/fatira.jpg'
import okashi from './assets/okashi.jpg'
import kebda from './assets/kebda.jpg'
import sh1 from './assets/shawarma1.jpg'
import sh2 from './assets/shawarma2.jpg'
export const categories = [
  { id: 'shawarma', name: 'شاورما' },
  { id: 'grill', name: 'مشاوي وكبدة' },
  { id: 'fast', name: 'برجر وبيتزا وفطاير' },
  { id: 'drinks', name: 'مشروبات' },
]
export const items = [
  { id: 1, cat: 'shawarma', name: 'شاورما دجاج', desc: 'شاورما مقرمشة في خبز صاج مع بطاطس ومخلل وثومية.', price: 4500, icon: '🌯', imgs: [sh1, sh2], popular: true },
  { id: 2, cat: 'grill', name: 'أقاشي', desc: 'أصابع لحم مشوية مع سلطة وصلصة البيت.', price: 9000, icon: '🍢', imgs: [okashi] },
  { id: 3, cat: 'grill', name: 'كبدة', desc: 'كبدة مطهية بالبصل والتوابل على الطريقة السودانية.', price: 6000, icon: '🥘', imgs: [kebda] },
  { id: 4, cat: 'fast', name: 'برجر لحم', desc: 'لحم بقري مشوي، جبنة شيدر، خس وطماطم وبصل.', price: 5500, icon: '🍔', imgs: [burger], fit: 'contain', popular: true },
  { id: 5, cat: 'fast', name: 'بيتزا دجاج', desc: 'دجاج متبّل، موزاريلا، بصل أحمر وكزبرة.', price: 8500, icon: '🍕', imgs: [pizza], popular: true },
  { id: 6, cat: 'fast', name: 'فطيرة شامية', desc: 'فطيرة مخبوزة بالفرن محشوة بالجبن والدجاج.', price: 4000, icon: '🥟', imgs: [fatira] },
  { id: 7, cat: 'drinks', name: 'ليمون بالنعناع', desc: 'عصير طازج، حبّة باردة.', price: 2000, icon: '🍋', imgs: [] },
  { id: 8, cat: 'drinks', name: 'مانجو', desc: 'مانجو طبيعي بدون إضافات.', price: 2500, icon: '🥭', imgs: [], soldOut: true },
  { id: 9, cat: 'drinks', name: 'مياه معدنية', desc: 'قارورة صغيرة.', price: 500, icon: '💧', imgs: [] },
]

// الصور والأيقونات المدمجة: ترتبط بحقل image_key في قاعدة البيانات
export const art = {
  shawarma: { imgs: [sh1, sh2], icon: '🌯' }, okashi: { imgs: [okashi], icon: '🍢' }, kebda: { imgs: [kebda], icon: '🥘' },
  burger: { imgs: [burger], icon: '🍔', fit: 'contain' }, pizza: { imgs: [pizza], icon: '🍕' }, fatira: { imgs: [fatira], icon: '🥟' },
  lemon: { icon: '🍋' }, mango: { icon: '🥭' }, water: { icon: '💧' },
}
// يستبدل المنيو التجريبي بالمنيو الحقيقي من قاعدة البيانات
export function applyMenu(cats, its, st) {
  categories.splice(0, categories.length, ...cats.map(c => ({ id: c.id, name: c.name })))
  items.splice(0, items.length, ...its.map(i => { const a = art[i.image_key] || {}
    const deal = st?.special_item_id === i.id && st.special_price != null
    return { id: i.id, cat: i.category_id, name: i.name, desc: i.description, price: Number(deal ? st.special_price : i.price), deal, oldPrice: Number(i.price), icon: a.icon || '🍽️',
      imgs: i.image_url ? [i.image_url] : (a.imgs || []), fit: a.fit, popular: i.popular, soldOut: i.sold_out, options: i.options || [] } }))
}
