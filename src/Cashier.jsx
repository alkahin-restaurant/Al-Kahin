import { useState, useEffect, useRef, useCallback } from 'react'
import { settings as S } from './settings'
import { online, phoneKey, REWARD_EVERY, why } from './api'
import { login, logout, loggedIn, fetchOrders, setStatus, loadAdmin, saveSettings, loadRiders, assignRider, nextCounts, confirmPayment } from './cashierApi'
import { whenLabel } from './when'
import MenuAdmin from './MenuAdmin'
import Riders from './Riders'
import Stats from './Stats'
import Ratings from './Ratings'
import './cashier.css'
const fmt = n => Number(n).toLocaleString('en-US') + ' ' + S.currency
const NAME = { new: 'جديد', confirmed: 'مؤكد', preparing: 'في التحضير', out_for_delivery: 'في الطريق', delivered: 'وصل', cancelled: 'ملغي' }
const NEXT = { new: ['confirmed', 'تأكيد الطلب'], confirmed: ['preparing', 'بدأ التحضير'], preparing: ['out_for_delivery', 'خرج للتوصيل'], out_for_delivery: ['delivered', 'تم التوصيل'] }
const TABS = [['new', 'جديدة', ['new']], ['work', 'شغالة', ['confirmed', 'preparing', 'out_for_delivery']], ['done', 'منتهية اليوم', ['delivered', 'cancelled']]]

// رسالة واتساب جاهزة للزبون حسب حالة الطلب
const WA = {
  confirmed: 'تم تأكيد طلبك، حيصلك خلال نص ساعة تقريبا.',
  preparing: 'طلبك قيد التحضير.',
  out_for_delivery: 'طلبك في الطريق ليك. جهّز الكاش.',
  cancelled: 'نعتذر، تم إلغاء طلبك.',
  delivered: 'شكرا لطلبك! قيّم أكلك من الرابط.',
}
const intl = p => { const d = p.replace(/\D/g, ''); return d.startsWith('00') ? d.slice(2) : d.startsWith('0') ? '249' + d.slice(1) : d }
const waLink = o => {
  const track = o.token ? `\n${o.status === 'delivered' ? 'التقييم' : 'تابع طلبك'}: ${location.origin}${location.pathname}#order-${o.token}` : ''
  return `https://wa.me/${intl(o.phone)}?text=${encodeURIComponent(`${S.name}: طلب رقم ${o.id}\n${waText(o)}${track}`)}`
}

// الاستلام من المطعم بيمشي بنفس الحالات بأسماء مختلفة
const PNAME = { ...NAME, out_for_delivery: 'جاهز', delivered: 'استلمه' }
const PNEXT = { ...NEXT, preparing: ['out_for_delivery', 'جاهز للاستلام'], out_for_delivery: ['delivered', 'استلمه الزبون'] }
const waText = o => o.scheduled && o.status === 'confirmed' ? `تم تأكيد طلبك لوقت ${whenLabel(o.scheduled)}.` : o.payment === 'bankak' && !o.pickup && o.status === 'out_for_delivery' ? 'طلبك في الطريق ليك.' : o.pickup && o.status === 'out_for_delivery' ? 'طلبك جاهز، تعال استلمه.' : o.pickup && o.status === 'confirmed' ? 'تم تأكيد طلبك.' : WA[o.status]

function beep(ctx) {
  [0, .25, .5].forEach(t => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.value = 880; o.connect(g); g.connect(ctx.destination)
    g.gain.setValueAtTime(.4, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t + .2)
    o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .2)
  })
}

export default function Cashier() {
  const [inside, setInside] = useState(loggedIn)
  return inside ? <Board onOut={() => { logout(); setInside(false) }} /> : <Login onIn={() => setInside(true)} />
}

function Login({ onIn }) {
  const [email, setEmail] = useState(''), [pass, setPass] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const send = async e => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await login(email.trim(), pass); onIn() }
    catch (x) { setErr(x.message === 'wrong_role' ? 'الحساب ده ما حساب كاشير.' : x.detail?.includes('invalid_credentials') ? 'الإيميل أو كلمة السر غلط.' : why(x)); setBusy(false) }
  }
  return <form className="page cl" onSubmit={send}>
    <h1 className="ph">دخول الكاشير</h1>
    <div className="box">
      {online ? <>
        <label>الإيميل<input type="email" dir="ltr" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" /></label>
        <label>كلمة السر<input type="password" dir="ltr" required value={pass} onChange={e => setPass(e.target.value)} autoComplete="current-password" /></label>
      </> : <p className="hint">وضع تجريبي: قاعدة البيانات ما مربوطة، فبتشوف الطلبات المرسلة من نفس المتصفح بس.</p>}
    </div>
    <button className="cta" disabled={busy}>{busy ? 'جاري الدخول…' : 'دخول'}</button>
    {err && <p className="feebox bad">{err}</p>}
  </form>
}

function Board({ onOut }) {
  const [orders, setOrders] = useState(null), [tab, setTab] = useState('new'), [err, setErr] = useState(''), [msg, setMsg] = useState('')
  const [sound, setSound] = useState(false), [busy, setBusy] = useState(null)
  const [page, setPage] = useState('orders'), [admin, setAdmin] = useState(null)
  const reload = useCallback(() => loadAdmin().then(setAdmin).catch(e => setMsg('ما قدرنا نحمّل المنيو. ' + why(e))), [])
  useEffect(() => { reload() }, [reload])
  const toggleOpen = async () => {
    const next = !admin.st.is_open
    if (!next && !confirm('تقفل المطعم؟ الزبائن ما حيقدروا يطلبوا.')) return
    try { await saveSettings({ is_open: next }) } catch { setMsg('ما اتحفظ التغيير. جرّب تاني.') }
    reload()
  }
  const [team, setTeam] = useState({ riders: [], owed: [] })
  const [slip, setSlip] = useState(null)
  useEffect(() => { if (slip) window.print() }, [slip])
  const [counts, setCounts] = useState({})
  // المكافأة: نحسبها للطلبات الشغالة بس، ولو فشلت ما توقف صفحة الطلبات
  const phones = (orders ?? []).filter(o => !['delivered', 'cancelled'].includes(o.status)).map(o => o.phone).sort().join()
  useEffect(() => { if (phones) nextCounts(phones.split(',')).then(setCounts).catch(() => {}) }, [phones])
  const ctx = useRef(null), known = useRef(new Set())
  const load = useCallback(async () => {
    try { setOrders(await fetchOrders()); setTeam(await loadRiders()); setErr('') }
    catch (e) { e.message === 'expired' ? onOut() : setErr('الطلبات الجديدة ممكن ما تظهر! ' + why(e)) }
  }, [onOut])
  useEffect(() => { load(); const t = setInterval(load, 7000); window.addEventListener('storage', load); return () => { clearInterval(t); window.removeEventListener('storage', load) } }, [])

  const fresh = orders?.filter(o => o.status === 'new') ?? []
  const enable = () => { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx.current ??= new C(); ctx.current.resume(); beep(ctx.current); setSound(true) }
  // صوت فوري لكل طلب جديد
  useEffect(() => { const added = fresh.filter(o => !known.current.has(o.id)); added.forEach(o => known.current.add(o.id)); if (added.length && sound) beep(ctx.current) }, [orders])
  // يتكرر الصوت طالما في طلب ما اتأكد
  useEffect(() => {
    document.title = fresh.length ? `(${fresh.length}) طلب جديد` : 'الكاشير'
    if (!sound || !fresh.length) return
    const t = setInterval(() => beep(ctx.current), 8000); return () => clearInterval(t)
  }, [sound, fresh.length])

  const move = async (o, to) => {
    if (to === 'cancelled' && !confirm(`تلغي الطلب رقم ${o.id}؟`)) return
    setBusy(o.id); setMsg('')
    try { await setStatus(o, to) } catch (e) { setMsg(e.message === 'changed' ? 'الطلب اتغيّر من جهاز تاني. شوف حالته الجديدة.' : 'ما اتحفظ التغيير. جرّب تاني.') }
    await load(); setBusy(null)
    // ننتقل لتبويب الطلبات الشغالة عشان زر الواتساب يكون قدام الكاشير
    if (to !== 'delivered' && to !== 'cancelled') setTab('work')
  }
  const assign = async (o, id) => {
    setBusy(o.id); setMsg('')
    try { await assignRider(o, id || null) } catch { setMsg('ما اتعيّن المندوب. جرّب تاني.') }
    await load(); setBusy(null)
  }
  const pay = async (o, action) => {
    setBusy(o.id); setMsg('')
    try { await confirmPayment(o, action) } catch { setMsg('ما اتحفظ. ممكن الطلب اتغيّر، شوف حالته وجرّب تاني.') }
    await load(); setBusy(null)
  }
  const payHelp = o => `https://wa.me/${intl(o.phone)}?text=${encodeURIComponent(`${S.name}: طلب رقم ${o.id}\nمحتاجين رقم عملية بنكك الصحيح عشان نبدأ التحضير.${o.token ? `\n${location.origin}${location.pathname}#order-${o.token}` : ''}`)}`
  const inTab = keys => (orders ?? []).filter(o => keys.includes(o.status))
  const list = inTab(TABS.find(t => t[0] === tab)[2]); if (tab !== 'done') list.sort((a, b) => (a.scheduled || a.at) - (b.scheduled || b.at))

  return <div className="cashier">
    <header className="chead"><b>{S.name} · الكاشير</b><span>{admin && <button className={'openbtn ' + (admin.st.is_open ? 'on' : 'off')} onClick={toggleOpen}>{admin.st.is_open ? '🟢 مفتوح' : '🔴 مقفول'}</button>} <button className="ghost sm" onClick={onOut}>خروج</button></span></header>
    <nav className="ctabs pages">{[['orders', 'الطلبات' + (fresh.length ? ` (${fresh.length.toLocaleString('en-US')})` : '')], ['menu', 'المنيو'], ['riders', 'المناديب'], ['stats', 'الإحصائيات'], ['ratings', 'التقييم']].map(([k, n]) => <button key={k} className={page === k ? 'on' : ''} onClick={() => setPage(k)}>{n}</button>)}</nav>
    {!sound && <button className="soundbtn" onClick={enable}>🔔 اضغط هنا لتشغيل صوت الطلبات</button>}
    {err && <p className="feebox bad" role="alert">{err}</p>}
    {msg && <p className="feebox bad" role="alert">{msg}</p>}
    {page === 'ratings' ? <Ratings /> : page === 'stats' ? <Stats /> : page === 'riders' ? <Riders team={team} reload={load} /> : page === 'menu' ? (admin ? <MenuAdmin data={admin} reload={reload} /> : <p className="cempty">جاري التحميل…</p>) : <>
    <nav className="ctabs">{TABS.map(([k, n, s]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{n} ({inTab(s).length.toLocaleString('en-US')})</button>)}</nav>
    {orders === null ? <p className="cempty">جاري التحميل…</p> : !list.length ? <p className="cempty">ما في طلبات هنا.</p> :
      <div className="clist">{list.map(o => <article key={o.id} className={'ord ' + o.status}>
        <div className="ohead"><b>#{o.id.toLocaleString('en-US',{useGrouping:false})}</b><span>{(o.pickup ? PNAME : NAME)[o.status]}{o.pickup && ' · 🛍️ استلام'}</span><time>{new Date(o.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</time></div>
        {o.scheduled && <p className="sched">⏰ مؤجل: <b>{whenLabel(o.scheduled)}</b></p>}
        {o.payment === 'bankak' && o.status !== 'cancelled' && <div className={'paycard' + (o.paid ? ' ok' : '')}>
          {o.paid ? <b>✓ مدفوع ببنكك · <bdi>{o.ref}</bdi></b> : <>
            {o.ref ? <><p>رقم العملية: <b><bdi>{o.ref}</bdi></b></p>
              <p>طابقه في كشف الحساب: {fmt(o.total)}، ورقم الطلب {o.id} في التعليق.</p>
              <button className="cta" disabled={busy === o.id} onClick={() => pay(o, 'confirm')}>تأكدت من التحويل</button>
              <button className="ghost sm" disabled={busy === o.id} onClick={() => pay(o, 'reject')}>الرقم غلط</button></>
              : <p><b>بنكك: منتظرين رقم العملية من الزبون.</b></p>}
            <a className="ghost sm" href={payHelp(o)} target="_blank" rel="noreferrer">كلّم الزبون</a>
            <button className="ghost sm" disabled={busy === o.id} onClick={() => confirm(`تحوّل الطلب رقم ${o.id} لكاش؟`) && pay(o, 'cash')}>حوّلها كاش</button></>}
        </div>}
        <ul>{o.items.map((i, k) => <li key={k}>{i.q.toLocaleString('en-US')} × {i.name}{i.note && <em> ({i.note})</em>}</li>)}</ul>
        {!['delivered', 'cancelled'].includes(o.status) && counts[phoneKey(o.phone)] % REWARD_EVERY === 0 && <p className="owner mbox">🎁 ده طلبه رقم {counts[phoneKey(o.phone)].toLocaleString('en-US')}: يستاهل هدية. اتصل بالرقم وأكد قبل ما تديها.</p>}
        {o.note && <p className="onote">ملاحظة: {o.note}</p>}
        <p>{o.name} · <a dir="ltr" href={'tel:' + o.phone}>{o.phone}</a></p>
        {!o.pickup && <p>{o.addr || 'بدون وصف للمكان'}{o.lat != null && <> · <a href={`https://www.google.com/maps?q=${o.lat},${o.lng}`} target="_blank" rel="noreferrer">الخريطة</a></>}</p>}
        <div className="sum"><span>التوصيل</span><b>{fmt(o.fee)}</b></div>
        <div className="sum tot"><span>الإجمالي</span><b>{fmt(o.total)}</b></div>
        {!o.pickup && ['confirmed', 'preparing', 'out_for_delivery'].includes(o.status) && <label className="assign">المندوب
          <select value={o.rider_id || ''} disabled={busy === o.id} onChange={e => assign(o, e.target.value)}><option value="">بدون مندوب</option>
            {team.riders.filter(r => r.active || r.user_id === o.rider_id).map(r => <option key={r.user_id} value={r.user_id}>{r.name}</option>)}</select></label>}
        {o.status === 'delivered' && o.rider_id && <p>المندوب: {team.riders.find(r => r.user_id === o.rider_id)?.name}{o.cash != null && o.cash !== o.total && <em> · استلم {fmt(o.cash)}</em>}</p>}
        <button className="ghost sm" onClick={() => setSlip({ ...o })}>🖨️ طباعة</button>
        {WA[o.status] && (o.status !== 'delivered' || o.token) && <a className="cta wa2 cwa" href={waLink(o)} target="_blank" rel="noreferrer">بلّغ الزبون في واتساب</a>}
        {NEXT[o.status] && <>
          {o.payment === 'bankak' && !o.paid && NEXT[o.status][0] !== 'confirmed' ? <p className="hint">أكّد التحويل أول عشان تبدأ التحضير.</p>
            : <button className="cta" disabled={busy === o.id} onClick={() => move(o, NEXT[o.status][0])}>{(o.pickup ? PNEXT : NEXT)[o.status][1]}</button>}
          <button className="ghost cancel" disabled={busy === o.id} onClick={() => move(o, 'cancelled')}>إلغاء الطلب</button></>}
      </article>)}</div>}
    </>}
    {slip && <div className="slip">
      <h2>{S.name}</h2><h3>طلب رقم {slip.id}</h3>
      <p>{new Date(slip.at).toLocaleString('en-US')}</p><hr />
      {slip.items.map((i, k) => <p key={k}><b>{i.q} × {i.name}</b>{i.note && <><br />({i.note})</>}</p>)}
      {slip.note && <p>ملاحظة: {slip.note}</p>}
      {slip.scheduled && <p><b>مؤجل: {whenLabel(slip.scheduled)}</b></p>}
      <p><b>{slip.payment !== 'bankak' ? 'الدفع: كاش' : slip.paid ? 'مدفوع ببنكك' : 'بنكك: ما اتأكد'}</b></p><hr />
      <p>{slip.name} · <span dir="ltr">{slip.phone}</span></p>{slip.addr && <p>{slip.addr}</p>}
      <p>{slip.pickup ? 'استلام من المطعم' : 'التوصيل: ' + fmt(slip.fee)}</p><p><b>الإجمالي: {fmt(slip.total)}</b></p>
    </div>}
  </div>
}
