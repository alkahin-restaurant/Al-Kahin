import { items, categories } from './menu'
import { settings as S } from './settings'
// الاتصال بـ Supabase بدون مكتبات (fetch فقط) عشان الموقع يبقى خفيف على النت البطيء.
// بدون المفاتيح في ملف .env الموقع يشتغل بالبيانات التجريبية.
// ننضف الرابط والمفتاح من المسافات ومن /rest/v1 لو اتنسخت بالغلط
export const SB_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/(rest\/v1)?\/*$/, '')
export const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
// سبب الخطأ بكلام مفهوم. fetch بيرمي TypeError بس لما ما يقدر يوصل للسيرفر
export const why = e => e?.name === 'TypeError' ? 'ما قدرنا نوصل لـ Supabase (النت، أو المشروع متوقف، أو الرابط غلط).' : `السيرفر رفض (${e?.detail || e?.message}).`
const fail = (r, j) => Object.assign(new Error(j?.message || r.status), { status: r.status, detail: [r.status, j?.code, j?.message].filter(Boolean).join(' · ') })
export const online = !!(SB_URL && KEY)
// مفتاح anon القديم بيتبعت كمان في Authorization. مفتاح publishable الجديد (sb_) بيتبعت في apikey بس
const H = { apikey: KEY, ...(!KEY.startsWith('sb_') && { Authorization: 'Bearer ' + KEY }), 'Content-Type': 'application/json' }
const get = async p => { const r = await fetch(SB_URL + '/rest/v1/' + p, { headers: H }); if (!r.ok) throw fail(r, await r.json().catch(() => null)); return r.json() }
const rpc = async (n, b) => { const r = await fetch(SB_URL + '/rest/v1/rpc/' + n, { method: 'POST', headers: H, body: JSON.stringify(b) })
  const j = await r.json().catch(() => null); if (!r.ok) throw fail(r, j); return j }
// المنيو التجريبي بنفس شكل قاعدة البيانات، وتعديلات الكاشير بتتحفظ في المتصفح
export const DEMO_KEY = 'kahin_menu'
const KEYS = ['shawarma', 'okashi', 'kebda', 'burger', 'pizza', 'fatira', 'lemon', 'mango', 'water']
const demoCats = categories.map(c => ({ ...c }))
const demoItems = items.map(i => ({ id: i.id, category_id: i.cat, name: i.name, description: i.desc, price: i.price, image_key: i.key, image_url: null, popular: !!i.popular, sold_out: false, hidden: false, options: i.options || [] }))
export const demoStore = () => { let d = {}; try { d = JSON.parse(localStorage.getItem(DEMO_KEY)) || {} } catch {}
  return { its: d.its || demoItems, is_open: d.is_open ?? true, special_item_id: d.special_item_id ?? null, special_price: d.special_price ?? null } }
const MENU_CACHE = 'kahin_menu_cache'
export const loadAll = async () => {
  if (!online) { const { its, ...st } = demoStore()
    return { cats: demoCats, its: its.filter(i => !i.hidden), st: { ...st, lat: S.restaurant.lat, lng: S.restaurant.lng, delivery_base: S.delivery.base, delivery_per_km: S.delivery.perKm, delivery_max_km: S.delivery.maxKm } } }
  // آخر منيو وصلنا بنحفظه، عشان يظهر لو النت قطع. بيانات عامة بس، ما فيها طلبات
  try {
    const [cats, its, st] = await Promise.all([
      get('categories?select=id,name&order=sort'), get('menu_items?select=*&order=category_id,sort'), get('restaurant_settings?select=*&id=eq.1')])
    const menu = { cats, its, st: st[0] }
    try { localStorage.setItem(MENU_CACHE, JSON.stringify(menu)) } catch {}
    return menu
  } catch (e) {
    let saved = null
    try { saved = JSON.parse(localStorage.getItem(MENU_CACHE)) } catch {}
    if (!saved) throw e
    return { ...saved, stale: why(e) }
  } }
export const placeOrder = p => rpc('place_order', { p })
export const getOrder = t => rpc('get_order', { t })
export const submitPayment = (t, ref) => rpc('submit_payment', { t, ref })
// رسائل الأخطاء من السيرفر
export const ERR = { offline: 'الطلب من الموقع ما متاح هسي. كلّمنا في الواتساب.', closed: 'المطعم مقفول الآن.', out_of_range: 'ما بنوصّل للمكان ده.', item_unavailable: 'في صنف في سلتك نفد. ارجع للمنيو وعدّل الطلب.',
  too_many: 'طلبات كتيرة بنفس الرقم. جرّب بعد شوية.', bad_phone: 'رقم الهاتف غير صحيح.', bad_name: 'اكتب اسمك.', bad_location: 'حدّد موقعك على الخريطة.',
  bad_time: 'الوقت المختار ما متاح. اختار وقت تاني.', bad_payment: 'طريقة الدفع غير صحيحة.',
  bad_ref: 'رقم العملية غير صحيح.', dup_ref: 'رقم العملية ده مستعمل قبل كده.', cannot_pay: 'الطلب ده ما بيقبل رقم عملية. حدّث الصفحة.',
  bad_items: 'السلة فيها خلل. ارجع للمنيو.', bad_options: 'خيارات صنف اتغيرت. امسحه من السلة وضيفه تاني.', bad_qty: 'كمية غير صحيحة.' }

// ---------- التقييم والولاء ----------
export const REWARD_EVERY = 10
const local = k => { try { return JSON.parse(localStorage.getItem(k)) || [] } catch { return [] } }
export const RATINGS_KEY = 'kahin_ratings'
export const demoRatings = () => local(RATINGS_KEY)
export const phoneKey = p => String(p).replace(/\D/g, '').slice(-9)
export const demoCount = ph => local('kahin_orders').filter(o => o.status === 3 && !o.cancelled && phoneKey(o.phone) === phoneKey(ph)).length
export const loyalty = async ph => online ? rpc('loyalty', { ph }) : demoCount(ph)
export const rateOrder = async (o, stars, comment) => {
  if (online) return rpc('rate_order', { t: o.token, s: stars, c: comment })
  const all = demoRatings()
  if (!all.some(r => r.order_id === o.id)) localStorage.setItem(RATINGS_KEY, JSON.stringify([{ order_id: o.id, stars, comment: comment.trim() || null, approved: false, at: Date.now() }, ...all]))
}
export const publicReviews = async () => {
  if (online) return rpc('public_reviews', {})
  const all = demoRatings()
  return { count: all.length, avg: all.length ? all.reduce((a, r) => a + r.stars, 0) / all.length : null, comments: all.filter(r => r.approved && r.comment).slice(0, 6).map(r => ({ stars: r.stars, text: r.comment })) }
}
