// اتصال الكاشير: دخول Supabase والطلبات. بدون مفاتيح .env يشتغل تجريبيا على طلبات نفس المتصفح.
import { online, loadAll, demoStore, DEMO_KEY, demoRatings, RATINGS_KEY, demoCount, phoneKey, SB_URL, KEY } from './api'
// جلسة المندوب منفصلة عن جلسة الكاشير
const SKEY = { '#rider': 'kahin_rider', '#builder': 'kahin_builder' }[location.hash] || 'kahin_cashier', OKEY = 'kahin_orders', RKEY = 'kahin_riders'
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch {} }
let session = read(SKEY, null)
export const loggedIn = () => !!session
export const logout = () => { session = null; write(SKEY, null) }

const auth = async (type, body) => {
  const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=${type}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok) { const b = await r.json().catch(() => ({}))
    throw Object.assign(new Error('auth'), { status: r.status, detail: [r.status, b.error_code, b.msg || b.error_description || b.message].filter(Boolean).join(' · ') }) }
  const j = await r.json()
  session = { access: j.access_token, refresh: j.refresh_token, uid: j.user?.id }; write(SKEY, session)
}
const req = async (path, opt = {}, retry = true) => {
  const r = await fetch(SB_URL + '/rest/v1/' + path, { ...opt, headers: { apikey: KEY, Authorization: 'Bearer ' + session?.access, 'Content-Type': 'application/json', Prefer: 'return=representation' } })
  if (r.status === 401 && retry && session) {
    try { await auth('refresh_token', { refresh_token: session.refresh }) }
    catch (e) { if (e.status >= 400 && e.status < 500) { logout(); throw new Error('expired') } throw e }
    return req(path, opt, false)
  }
  if (!r.ok) { const b = await r.json().catch(() => ({}))
    throw Object.assign(new Error(r.status), { status: r.status, detail: [r.status, b.code, b.message].filter(Boolean).join(' · ') }) }
  const text = await r.text() // دوال المندوب ما بترجع شيء
  return text ? JSON.parse(text) : null
}

export async function login(email, password, role = 'cashier') {
  if (!online) { session = { demo: true }; write(SKEY, session); return }
  await auth('password', { email, password })
  const me = await req('admins?select=role')
  if (!me.some(a => a.role === role)) { logout(); throw new Error('wrong_role') }
}

const DEMO = ['new', 'preparing', 'out_for_delivery', 'delivered']
const fromDemo = o => ({ id: o.id, status: o.cancelled ? 'cancelled' : (o.cs || DEMO[o.status]), at: o.at, name: o.name, phone: o.phone, addr: o.addr, note: o.note,
  lat: o.loc?.lat, lng: o.loc?.lng, fee: o.fee, total: o.total, items: o.items.map(i => ({ name: i.name, q: i.q, price: i.price, note: i.note })),
  pickup: !!o.pickup, rider_id: o.rider_id ?? null, cash: o.cash ?? null, settled: !!o.settled, deliveredAt: o.deliveredAt,
  payment: o.payment || 'cash', ref: o.ref || null, paid: !!o.paid, scheduled: o.scheduled || null })
const fromDb = o => ({ id: o.id, token: o.token, status: o.status, at: Date.parse(o.created_at), name: o.customer_name, phone: o.phone, addr: o.address_note, note: o.notes,
  lat: o.lat, lng: o.lng, fee: +o.delivery_fee, total: +o.total, items: o.order_items.map(i => ({ name: i.name, q: i.qty, price: +i.price, note: i.note })),
  pickup: o.pickup, rider_id: o.rider_id, cash: o.cash_collected == null ? null : +o.cash_collected, settled: o.cash_settled, deliveredAt: o.delivered_at && Date.parse(o.delivered_at),
  payment: o.payment_method || 'cash', ref: o.payment_ref, paid: !!o.paid_at, scheduled: o.scheduled_for ? Date.parse(o.scheduled_for) : null })

// ---------- المنيو والإعدادات ----------
export async function loadAdmin() {
  if (!online) { const { its, ...st } = demoStore(); return { cats: (await loadAll()).cats, its, st } }
  const [cats, its, st] = await Promise.all([req('categories?select=id,name&order=sort'), req('menu_items?select=*&order=category_id,sort,id'), req('restaurant_settings?select=*&id=eq.1')])
  return { cats, its, st: st[0] }
}
const saveDemo = change => { const d = demoStore(); change(d); localStorage.setItem(DEMO_KEY, JSON.stringify(d)) }
export async function saveSettings(patch) {
  if (!online) return saveDemo(d => Object.assign(d, patch))
  const rows = await req('restaurant_settings?id=eq.1', { method: 'PATCH', body: JSON.stringify(patch) })
  if (!rows.length) throw new Error('denied')
}
export async function saveItem(id, patch) {
  if (!online) return saveDemo(d => { d.its = id ? d.its.map(i => i.id === id ? { ...i, ...patch } : i) : [...d.its, { id: Date.now(), popular: false, sold_out: false, hidden: false, image_key: null, ...patch }] })
  const rows = await req(id ? `menu_items?id=eq.${id}` : 'menu_items', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(patch) })
  if (!rows.length) throw new Error('denied')
}
// تصغير الصورة قبل الرفع عشان النت البطيء
export async function uploadPhoto(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 700 / Math.max(img.width, img.height))
  const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) })
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height)
  if (!online) return cv.toDataURL('image/jpeg', .75)
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .8))
  await req('admins?select=role') // يجدد الجلسة لو انتهت
  const name = crypto.randomUUID() + '.jpg'
  const r = await fetch(`${SB_URL}/storage/v1/object/menu/${name}`, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + session.access, 'Content-Type': 'image/jpeg' }, body: blob })
  if (!r.ok) throw new Error('upload')
  return `${SB_URL}/storage/v1/object/public/menu/${name}`
}

// الطلبات الشغالة كلها + طلبات اليوم المنتهية
export async function fetchOrders() {
  if (!online) return read(OKEY, []).map(fromDemo)
  const d = new Date(); d.setHours(0, 0, 0, 0)
  const rows = await req(`orders?select=*,order_items(*)&or=(status.in.(new,confirmed,preparing,out_for_delivery),created_at.gte.${d.toISOString()},delivered_at.gte.${d.toISOString()})&order=created_at.desc&limit=200`)
  return rows.map(fromDb)
}

const STEP = { new: 0, confirmed: 1, preparing: 1, out_for_delivery: 2, delivered: 3 }
const patchDemo = (ids, patch) => write(OKEY, read(OKEY, []).map(x => ids.includes(x.id) ? { ...x, ...patch } : x))
export async function setStatus(o, to) {
  if (!online) {
    patchDemo([o.id], to === 'cancelled' ? { cancelled: true } : { cs: to, status: STEP[to], ...(to === 'delivered' && { deliveredAt: Date.now(), ...(o.rider_id && { cash: o.payment === 'bankak' ? 0 : o.total, settled: o.payment === 'bankak' }) }) })
    return
  }
  // الشرط على الحالة القديمة يمنع الكتابة فوق تغيير من جهاز تاني
  const rows = await req(`orders?id=eq.${o.id}&status=eq.${o.status}`, { method: 'PATCH', body: JSON.stringify({ status: to, ...(to === 'delivered' && { delivered_at: new Date().toISOString(), ...(o.rider_id && { cash_collected: o.total }) }) }) })
  if (!rows.length) throw new Error('changed')
}

// تحويل بنكك: confirm تأكيد، reject رقم غلط، cash تحويل لكاش
export async function confirmPayment(o, action) {
  if (!online) return patchDemo([o.id], action === 'confirm' ? { paid: true } : action === 'reject' ? { ref: null } : { payment: 'cash', ref: null })
  await req('rpc/confirm_payment', { method: 'POST', body: JSON.stringify({ p_id: o.id, action }) })
}

// ---------- المناديب (من جهة الكاشير) ----------
const demoRiders = () => read(RKEY, [{ user_id: 'r1', name: 'مندوب تجريبي', phone: '0900000001', active: true }])
export async function loadRiders() {
  if (!online) return { riders: demoRiders(), owed: read(OKEY, []).map(fromDemo).filter(o => o.status === 'delivered' && o.rider_id && !o.settled) }
  const [riders, rows] = await Promise.all([req('riders?select=*&order=name'),
    req('orders?select=id,rider_id,total,cash_collected&status=eq.delivered&cash_settled=is.false&rider_id=not.is.null')])
  return { riders, owed: rows.map(o => ({ id: o.id, rider_id: o.rider_id, total: +o.total, cash: o.cash_collected == null ? null : +o.cash_collected })) }
}
export async function saveRider(id, data) {
  if (!online) { const all = demoRiders(); return write(RKEY, id ? all.map(r => r.user_id === id ? { ...r, ...data } : r) : [...all, { user_id: 'r' + Date.now(), active: true, ...data }]) }
  const rows = await req(id ? `riders?user_id=eq.${id}` : 'riders', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(data) })
  if (!rows.length) throw new Error('denied')
}
export async function assignRider(o, rider_id) {
  if (!online) return patchDemo([o.id], { rider_id })
  const rows = await req(`orders?id=eq.${o.id}&status=eq.${o.status}`, { method: 'PATCH', body: JSON.stringify({ rider_id }) })
  if (!rows.length) throw new Error('changed')
}
// نسوّي الطلبات المعروضة بس، عشان طلب وصل قبل شوية ما يتحسب بالغلط
export async function settle(ids) {
  if (!online) return patchDemo(ids, { settled: true })
  await req(`orders?id=in.(${ids.join(',')})&status=eq.delivered`, { method: 'PATCH', body: JSON.stringify({ cash_settled: true, settled_at: new Date().toISOString() }) })
}

// ---------- صفحة المندوب ----------
export async function riderLogin(email, password, demoId) {
  if (!online) { session = { demo: true, uid: demoId }; write(SKEY, session); return }
  await auth('password', { email, password })
  const me = await req(`riders?select=active&user_id=eq.${session.uid}`)
  if (!me[0]?.active) { logout(); throw new Error('not_rider') }
}
export const demoRiderList = () => demoRiders().filter(r => r.active)
const CACHE = 'kahin_rider_orders'
// آخر نسخة محفوظة عشان المندوب يشوف طلباته حتى لو النت قطع
export const cachedRiderOrders = () => { const c = read(CACHE, null); return c && c.uid === session?.uid ? c.list : null }
export async function riderOrders() {
  const d = new Date(); d.setHours(0, 0, 0, 0)
  const list = !online
    ? read(OKEY, []).map(fromDemo).filter(o => o.rider_id === session.uid && (['confirmed', 'preparing', 'out_for_delivery'].includes(o.status) || (o.status === 'delivered' && o.deliveredAt >= +d)))
    : (await req(`orders?select=*,order_items(*)&rider_id=eq.${session.uid}&or=(status.in.(confirmed,preparing,out_for_delivery),and(status.eq.delivered,delivered_at.gte.${d.toISOString()}))&order=created_at`)).map(fromDb)
  write(CACHE, { uid: session.uid, list })
  return list
}
export async function riderTake(o) {
  if (!online) return patchDemo([o.id], { cs: 'out_for_delivery', status: 2 })
  await req('rpc/rider_take', { method: 'POST', body: JSON.stringify({ oid: o.id }) })
}
export async function riderDeliver(o, amount) {
  if (!online) return patchDemo([o.id], { cs: 'delivered', status: 3, cash: o.payment === 'bankak' ? 0 : amount, settled: o.payment === 'bankak', deliveredAt: Date.now() })
  await req('rpc/rider_mark_delivered', { method: 'POST', body: JSON.stringify({ oid: o.id, amount }) })
}

// ---------- الإحصائيات ----------
export async function getStats(month) {
  if (online) return req('rpc/get_stats', { method: 'POST', body: JSON.stringify({ m: month + '-01' }) })
  const all = read(OKEY, []).map(fromDemo), inM = t => new Date(t).toLocaleDateString('en-CA').startsWith(month)
  const del = all.filter(o => o.status === 'delivered'), d = del.filter(o => inM(o.at))
  const count = (list, key, val = () => 1) => Object.entries(list.reduce((a, x) => (a[key(x)] = (a[key(x)] || 0) + val(x), a), {}))
  const first = {}; del.forEach(o => first[o.phone] = Math.min(o.at, first[o.phone] ?? Infinity))
  return { orders: d.length, sales: d.reduce((a, o) => a + o.total, 0), fees: d.reduce((a, o) => a + o.fee, 0),
    cancelled: all.filter(o => o.status === 'cancelled' && inM(o.at)).length, new_customers: Object.values(first).filter(inM).length,
    days: count(d, o => new Date(o.at).getDate()).map(([k, n]) => [+k, n]), hours: count(d, o => new Date(o.at).getHours()).map(([k, n]) => [+k, n]),
    best: count(d.flatMap(o => o.items), i => i.name, i => i.q).sort((a, b) => b[1] - a[1]).slice(0, 8) }
}

// ---------- التقييمات ونقاط الولاء (الكاشير) ----------
export async function loadRatings() {
  if (!online) { const orders = read(OKEY, []); return demoRatings().map(r => ({ ...r, phone: orders.find(o => o.id === r.order_id)?.phone })) }
  const rows = await req('ratings?select=*,orders(phone)&order=created_at.desc&limit=200')
  return rows.map(r => ({ ...r, at: Date.parse(r.created_at), phone: r.orders?.phone }))
}
export async function saveRating(id, patch) {
  if (!online) return write(RATINGS_KEY, demoRatings().map(r => r.order_id === id ? { ...r, ...patch } : r))
  const rows = await req(`ratings?order_id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
  if (!rows.length) throw new Error('denied')
}
// ترتيب الطلب الجاي لكل رقم = الواصلة + 1
export async function nextCounts(phones) {
  const out = {}
  await Promise.all([...new Set(phones)].map(async p => { out[phoneKey(p)] = 1 + (online ? await req('rpc/loyalty', { method: 'POST', body: JSON.stringify({ ph: p }) }) : demoCount(p)) }))
  return out
}
