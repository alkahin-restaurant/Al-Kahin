import { useState, useEffect, useRef, useCallback } from 'react'
import { siWhatsapp } from 'simple-icons'
import { settings as S } from './settings'
import { online, phoneKey, REWARD_EVERY, why } from './api'
import { login, logout, loggedIn, fetchOrders, setStatus, loadAdmin, saveSettings, loadRiders, assignRider, nextCounts, confirmPayment } from './cashierApi'
import { whenLabel, serverNow, syncTime } from './when'
import MenuAdmin from './MenuAdmin'
import Riders from './Riders'
import Stats from './Stats'
import Ratings from './Ratings'
import Icon from './AdminIcon'
import './cashier.css'
import './admin.css'

const num = n => Number(n).toLocaleString('en-US')
const fmt = n => num(n) + ' ' + S.currency
const idOf = o => o.id.toLocaleString('en-US', { useGrouping: false })
const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const NAME = { new: 'جديد', confirmed: 'مؤكد', preparing: 'في التحضير', out_for_delivery: 'في الطريق', delivered: 'وصل', cancelled: 'ملغي' }
const NEXT = { new: ['confirmed', 'تأكيد الطلب'], confirmed: ['preparing', 'بدأ التحضير'], preparing: ['out_for_delivery', 'خرج للتوصيل'], out_for_delivery: ['delivered', 'تم التوصيل'] }
// الاستلام من المطعم بيمشي بنفس الحالات بأسماء مختلفة
const PNAME = { ...NAME, out_for_delivery: 'جاهز', delivered: 'استلمه' }
const PNEXT = { ...NEXT, preparing: ['out_for_delivery', 'جاهز للاستلام'], out_for_delivery: ['delivered', 'استلمه الزبون'] }

const COLS = [
  { key: 'new', title: 'جديدة', short: 'جديدة', statuses: ['new'], empty: 'مافي طلبات جديدة.' },
  { key: 'kitchen', title: 'في المطبخ', short: 'المطبخ', statuses: ['confirmed', 'preparing'], empty: 'المطبخ فاضي.' },
  { key: 'road', title: 'طالعة وجاهزة', short: 'طالعة', statuses: ['out_for_delivery'], empty: 'مافي طلبات طالعة.' },
]
const ACTIVE = COLS.flatMap(c => c.statuses)
const NAV = [['orders', 'الطلبات'], ['menu', 'المنيو'], ['riders', 'المناديب'], ['stats', 'الإحصائيات'], ['ratings', 'التقييم']]

// رسالة واتساب جاهزة للزبون حسب حالة الطلب
const WA = {
  confirmed: 'تم تأكيد طلبك، حيصلك خلال نص ساعة تقريبا.',
  preparing: 'طلبك قيد التحضير.',
  out_for_delivery: 'طلبك في الطريق ليك. جهّز الكاش.',
  cancelled: 'نعتذر، تم إلغاء طلبك.',
  delivered: 'شكرا لطلبك! قيّم أكلك من الرابط.',
}
const intl = p => { const d = p.replace(/\D/g, ''); return d.startsWith('00') ? d.slice(2) : d.startsWith('0') ? '249' + d.slice(1) : /^[19]\d{8}$/.test(d) ? '249' + d : d }
const waText = o => o.scheduled && o.status === 'confirmed' ? `تم تأكيد طلبك لوقت ${whenLabel(o.scheduled)}.` : o.payment === 'bankak' && !o.pickup && o.status === 'out_for_delivery' ? 'طلبك في الطريق ليك.' : o.pickup && o.status === 'out_for_delivery' ? 'طلبك جاهز، تعال استلمه.' : o.pickup && o.status === 'confirmed' ? 'تم تأكيد طلبك.' : WA[o.status]
const track = o => o.token ? `${location.origin}${location.pathname}#order-${o.token}` : ''
const waUrl = (o, text) => `https://wa.me/${intl(o.phone)}?text=${encodeURIComponent(`${S.name}: طلب رقم ${o.id}\n${text}`)}`
const waLink = o => waUrl(o, waText(o) + (o.token ? `\n${o.status === 'delivered' ? 'التقييم' : 'تابع طلبك'}: ${track(o)}` : ''))
const payHelp = o => waUrl(o, 'محتاجين رقم عملية بنكك الصحيح عشان نبدأ التحضير.' + (o.token ? `\n${track(o)}` : ''))
const WaIcon = () => <svg className="adm-wa" viewBox="0 0 24 24" aria-hidden="true"><path d={siWhatsapp.path} /></svg>

// عداد التذكرة: أخضر، بعدين أصفر، بعدين أحمر
const dur = m => m < 60 ? `${m} د` : m < 1440 ? `${Math.floor(m / 60)} س${m % 60 ? ` ${m % 60} د` : ''}` : `${Math.floor(m / 1440)} يوم`
function timing(o, now) {
  if (o.scheduled) {
    const left = Math.round((o.scheduled - now) / 60000)
    if (left > S.eta.prepMin + 10) return { tone: 'later', text: `موعده بعد ${dur(left)}` }
    return left >= 0 ? { tone: 'warn', text: `باقي على موعده ${dur(left)}` } : { tone: 'late', text: `فات موعده بـ ${dur(-left)}` }
  }
  const mins = Math.max(0, Math.floor((now - o.at) / 60000))
  const limit = S.lateAfter[o.status === 'new' ? 'new' : o.status === 'out_for_delivery' ? 'road' : 'kitchen']
  return { tone: mins >= limit ? 'late' : mins >= limit * .6 ? 'warn' : 'ok', text: `منتظر ${dur(mins)}` }
}

function beep(ctx) {
  [0, .25, .5].forEach(t => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.value = 880; o.connect(g); g.connect(ctx.destination)
    g.gain.setValueAtTime(.4, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t + .2)
    o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .2)
  })
}

// لون الخلفية للصفحة كلها طول ما لوحة الإدارة مفتوحة
export function useAdminBody() {
  useEffect(() => { document.body.classList.add('adm-body'); return () => document.body.classList.remove('adm-body') }, [])
}

export default function Cashier() {
  const [inside, setInside] = useState(loggedIn)
  useAdminBody()
  return inside ? <Board onOut={() => { logout(); setInside(false) }} /> : <Login onIn={() => setInside(true)} />
}

function Login({ onIn }) {
  const [email, setEmail] = useState(''), [pass, setPass] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const send = async e => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await login(email.trim(), pass); onIn() }
    catch (x) { setErr(x.message === 'wrong_role' ? 'الحساب ده ما حساب كاشير.' : x.detail?.includes('invalid_credentials') ? 'الإيميل أو كلمة السر غلط.' : why(x)); setBusy(false) }
  }
  return <div className="adm adm-solo"><form className="adm-login" onSubmit={send}>
    <img src={S.logo} alt="" />
    <h1>دخول الكاشير</h1>
    {online ? <>
      <label>الإيميل<input type="email" dir="ltr" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" /></label>
      <label>كلمة السر<input type="password" dir="ltr" required value={pass} onChange={e => setPass(e.target.value)} autoComplete="current-password" /></label>
    </> : <p className="hint">وضع تجريبي: قاعدة البيانات ما مربوطة، فبتشوف الطلبات المرسلة من نفس المتصفح بس.</p>}
    <button className="cta wide" disabled={busy}>{busy ? 'جاري الدخول…' : 'دخول'}</button>
    {err && <p className="feebox bad" role="alert">{err}</p>}
  </form></div>
}

function Board({ onOut }) {
  const [orders, setOrders] = useState(null), [tab, setTab] = useState('new'), [err, setErr] = useState(''), [msg, setMsg] = useState('')
  const [sound, setSound] = useState(false), [busy, setBusy] = useState(null)
  const [page, setPage] = useState('orders'), [admin, setAdmin] = useState(null)
  const [now, setNow] = useState(serverNow)
  useEffect(() => { const tick = () => setNow(serverNow()); syncTime().then(tick); const t = setInterval(tick, 15000); return () => clearInterval(t) }, [])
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
  const phones = (orders ?? []).filter(o => ACTIVE.includes(o.status)).map(o => o.phone).sort().join()
  useEffect(() => { if (phones) nextCounts(phones.split(',')).then(setCounts).catch(() => {}) }, [phones])
  const ctx = useRef(null), known = useRef(new Set())
  const load = useCallback(async () => {
    try { setOrders(await fetchOrders()); setTeam(await loadRiders()); setErr('') }
    catch (e) { e.message === 'expired' ? onOut() : setErr('الطلبات الجديدة ممكن ما تظهر! ' + why(e)) }
  }, [onOut])
  useEffect(() => { load(); const t = setInterval(load, 7000); window.addEventListener('storage', load); return () => { clearInterval(t); window.removeEventListener('storage', load) } }, [])

  const all = orders ?? []
  const fresh = all.filter(o => o.status === 'new')
  const enable = () => { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx.current ??= new C(); ctx.current.resume(); beep(ctx.current); setSound(true) }
  // صوت فوري لكل طلب جديد
  useEffect(() => { const added = fresh.filter(o => !known.current.has(o.id)); added.forEach(o => known.current.add(o.id)); if (added.length && sound) beep(ctx.current) }, [orders])
  // يتكرر الصوت طالما في طلب ما اتأكد
  useEffect(() => {
    document.title = fresh.length ? `(${fresh.length}) طلب جديد` : 'الكاشير'
    if (!sound || !fresh.length) return
    const t = setInterval(() => beep(ctx.current), 8000); return () => clearInterval(t)
  }, [sound, fresh.length])

  const run = async (o, fn, fail) => {
    setBusy(o.id); setMsg('')
    try { await fn() } catch (e) { setMsg(typeof fail === 'function' ? fail(e) : fail) }
    await load(); setBusy(null)
  }
  const move = async (o, to) => {
    if (to === 'cancelled') {
      // تنبيه القروش: لو الزبون حوّل ببنكك لازم يتردّوا ليه
      const money = o.payment !== 'bankak' ? '' : o.paid ? `\nالزبون دفع ${fmt(o.total)} ببنكك. لازم ترجّع ليه القروش.`
        : o.ref ? '\nالزبون رسل رقم عملية. اتأكد من كشف الحساب، ولو القروش وصلت رجّعها ليه.' : ''
      if (!confirm(`تلغي الطلب رقم ${o.id}؟${money}`)) return
    }
    await run(o, () => setStatus(o, to), e => e.message === 'changed' ? 'الطلب اتغيّر من جهاز تاني. شوف حالته الجديدة.' : 'ما اتحفظ التغيير. جرّب تاني.')
    // في التلفون ننتقل مع الطلب، عشان زر الواتساب يكون قدام الكاشير
    const col = COLS.find(c => c.statuses.includes(to)); if (col) setTab(col.key)
  }
  const assign = (o, id) => run(o, () => assignRider(o, id || null), 'ما اتعيّن المندوب. جرّب تاني.')
  const pay = (o, action) => run(o, () => confirmPayment(o, action), 'ما اتحفظ. ممكن الطلب اتغيّر، شوف حالته وجرّب تاني.')

  const today = new Date(now).setHours(0, 0, 0, 0)
  const done = all.filter(o => ['delivered', 'cancelled'].includes(o.status)).sort((a, b) => b.at - a.at)
  const sold = done.filter(o => o.status === 'delivered' && (o.deliveredAt || o.at) >= today)
  const working = all.filter(o => ['confirmed', 'preparing', 'out_for_delivery'].includes(o.status)).length
  const unpaid = all.filter(o => ACTIVE.includes(o.status) && o.payment === 'bankak' && !o.paid).length
  const inCol = c => all.filter(o => c.statuses.includes(o.status)).sort((a, b) => (a.scheduled || a.at) - (b.scheduled || b.at))

  const ticket = o => {
    const t = timing(o, now), bk = o.payment === 'bankak', waiting = bk && !o.paid
    const next = NEXT[o.status], label = (o.pickup ? PNEXT : NEXT)[o.status]?.[1]
    const nth = counts[phoneKey(o.phone)], off = busy === o.id
    return <article key={o.id} className={`tk tone-${t.tone}${o.status === 'new' ? ' is-new' : ''}`}>
      <div className="tk-time"><b>{t.text}</b><span>{(o.pickup ? PNAME : NAME)[o.status]}</span></div>
      <div className="tk-body">
        <div className="tk-head"><b className="tk-no">#{idOf(o)}</b>
          <div><b>{o.pickup ? 'استلام' : 'توصيل'}</b><time>{clock(o.at)}</time></div></div>
        <div className="tk-tags">
          <span className={'tag ' + (!bk ? 'cash' : o.paid ? 'paid' : 'unpaid')}>{!bk ? 'كاش' : o.paid ? 'مدفوع ببنكك' : 'بنكك ما اتأكد'}</span>
          {o.scheduled && <span className="tag sched">الموعد {whenLabel(o.scheduled)}</span>}
        </div>
        <ul className="tk-items">{o.items.map((i, k) => <li key={k}><b>{num(i.q)}×</b><span>{i.name}{i.note && <em>{i.note}</em>}</span></li>)}</ul>
        {o.note && <p className="tk-note">{o.note}</p>}
        {nth % REWARD_EVERY === 0 && <p className="tk-gift">ده طلبه رقم {num(nth)}، يستاهل هدية. اتصل بالرقم وأكد قبل ما تديها.</p>}
        <div className="tk-who"><b>{o.name}</b><a dir="ltr" href={'tel:' + o.phone}><Icon n="phone" />{o.phone}</a>
          {!o.pickup && <p>{o.addr || 'بدون وصف للمكان'}{o.lat != null && <a href={`https://www.google.com/maps?q=${o.lat},${o.lng}`} target="_blank" rel="noreferrer"><Icon n="pin" />الخريطة</a>}</p>}</div>
        {!o.pickup && ['confirmed', 'preparing', 'out_for_delivery'].includes(o.status) && <label className="tk-rider">المندوب
          <select value={o.rider_id || ''} disabled={off} onChange={e => assign(o, e.target.value)}><option value="">لسه ما اتحدد</option>
            {team.riders.filter(r => r.active || r.user_id === o.rider_id).map(r => <option key={r.user_id} value={r.user_id}>{r.name}</option>)}</select></label>}
        <div className="tk-total"><span>الإجمالي{!o.pickup && <small>منها توصيل {fmt(o.fee)}</small>}</span><b>{fmt(o.total)}</b></div>
        {waiting && <div className="tk-bank">
          {o.ref ? <>
            <div className="tk-ref"><span>رقم العملية</span><bdi>{o.ref}</bdi></div>
            <p>طابقه في كشف الحساب: المبلغ {fmt(o.total)}، ورقم الطلب {idOf(o)} في التعليق.</p>
            <button className="act pay" disabled={off} onClick={() => pay(o, 'confirm')}>تأكدت من التحويل</button>
          </> : <p>منتظرين رقم العملية من الزبون.</p>}
          <div className="tk-links">
            {o.ref && <button disabled={off} onClick={() => pay(o, 'reject')}>الرقم غلط</button>}
            <a href={payHelp(o)} target="_blank" rel="noreferrer">كلّم الزبون</a>
            <button disabled={off} onClick={() => confirm(`تحوّل الطلب رقم ${o.id} لكاش؟`) && pay(o, 'cash')}>حوّلها كاش</button>
          </div>
        </div>}
        {next && !(waiting && next[0] !== 'confirmed') && <button className={'act' + (waiting && o.ref ? ' second' : '')} disabled={off} onClick={() => move(o, next[0])}>{label}</button>}
        <div className="tk-more">
          {WA[o.status] && <a href={waLink(o)} target="_blank" rel="noreferrer"><WaIcon />واتساب</a>}
          <button onClick={() => setSlip({ ...o })}><Icon n="print" />طباعة</button>
          <button className="danger" disabled={off} onClick={() => move(o, 'cancelled')}>إلغاء</button>
        </div>
      </div>
    </article>
  }

  const isOpen = admin?.st.is_open
  return <>
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand"><img src={S.logo} alt="" /><b>{S.name}<small>الكاشير</small></b></div>
        <nav className="adm-nav">{NAV.map(([k, n]) => <button key={k} className={page === k ? 'on' : ''} aria-current={page === k ? 'page' : undefined} onClick={() => { setPage(k); window.scrollTo(0, 0) }}>
          <Icon n={k} /><span>{n}</span>{k === 'orders' && fresh.length > 0 && <em>{num(fresh.length)}</em>}</button>)}</nav>
        <div className="adm-controls">
          {admin && <button className={'adm-switch' + (isOpen ? ' on' : '')} role="switch" aria-checked={isOpen} onClick={toggleOpen}><i /><span>{isOpen ? 'مفتوح' : 'مقفول'}</span></button>}
          <button className={'adm-icon' + (sound ? ' on' : '')} onClick={enable} title="صوت الطلبات" aria-label={sound ? 'الصوت شغال' : 'شغّل الصوت'}><Icon n="bell" /><span>{sound ? 'الصوت شغال' : 'شغّل الصوت'}</span></button>
          <button className="adm-icon" onClick={onOut} aria-label="خروج"><Icon n="logout" /><span>خروج</span></button>
        </div>
      </aside>

      <main className="adm-main">
        {err && <p className="feebox bad" role="alert">{err}</p>}
        {msg && <p className="feebox bad" role="alert">{msg}</p>}
        {page !== 'orders' ? <div className={'adm-page pg-' + page}>
          <h1>{NAV.find(n => n[0] === page)[1]}</h1>
          {page === 'ratings' ? <Ratings /> : page === 'stats' ? <Stats /> : page === 'riders' ? <Riders team={team} reload={load} /> : admin ? <MenuAdmin data={admin} reload={reload} /> : <p className="cempty">جاري التحميل…</p>}
        </div> : <>
          {!sound && <button className="adm-alarm" onClick={enable}><Icon n="bell" />الصوت طافي. اضغط عشان تسمع الطلبات الجديدة.</button>}
          <div className="adm-figures">
            <div className={fresh.length ? 'hot' : ''}><b>{num(fresh.length)}</b><span>منتظرة تأكيد</span></div>
            <div><b>{num(working)}</b><span>شغالة</span></div>
            <div className="money"><b>{fmt(sold.reduce((a, o) => a + o.total, 0))}</b><span>مبيعات اليوم من {num(sold.length)} طلب</span></div>
            <div className={unpaid ? 'warn' : ''}><b>{num(unpaid)}</b><span>تحويلات ما اتأكدت</span></div>
          </div>
          <div className="adm-views">
            <button className={'wide-only' + (tab !== 'done' ? ' on' : '')} onClick={() => setTab('new')}>الشغالة</button>
            {COLS.map(c => <button key={c.key} className={'narrow-only' + (tab === c.key ? ' on' : '')} onClick={() => setTab(c.key)}>{c.short}<em>{num(inCol(c).length)}</em></button>)}
            <button className={tab === 'done' ? 'on' : ''} onClick={() => setTab('done')}>المنتهية<em>{num(done.length)}</em></button>
          </div>
          {orders === null ? <p className="cempty">جاري التحميل…</p> : tab === 'done' ? (!done.length ? <p className="cempty">لسه ما انتهى طلب اليوم.</p> :
            <ul className="adm-done">{done.map(o => <li key={o.id} className={o.status}>
              <b className="tk-no">#{idOf(o)}</b>
              <div className="who"><b>{o.name}</b><small>{o.items.map(i => `${i.q}× ${i.name}`).join('، ')}</small>
                {o.status === 'delivered' && o.rider_id && <small>المندوب {team.riders.find(r => r.user_id === o.rider_id)?.name}{o.payment !== 'bankak' && o.cash != null && o.cash !== o.total && <em>، استلم {fmt(o.cash)}</em>}</small>}
                {o.status === 'cancelled' && o.paid && <small><em>دفع ببنكك: رجّع ليه {fmt(o.total)}</em></small>}</div>
              <span className={'tag ' + (o.status === 'cancelled' ? 'unpaid' : o.payment === 'bankak' ? 'paid' : 'cash')}>{o.status === 'cancelled' ? 'ملغي' : o.payment === 'bankak' ? 'بنكك' : 'كاش'}</span>
              <b className="amount">{fmt(o.total)}</b>
              <div className="tk-more">
                {(o.status === 'cancelled' || o.token) && <a href={waLink(o)} target="_blank" rel="noreferrer" aria-label="واتساب"><WaIcon /></a>}
                <button onClick={() => setSlip({ ...o })} aria-label="طباعة"><Icon n="print" /></button>
              </div>
            </li>)}</ul>) :
            <div className={'adm-board show-' + tab}>{COLS.map(c => { const list = inCol(c); return <section key={c.key} className={'adm-col col-' + c.key}>
              <h2>{c.title}<em>{num(list.length)}</em></h2>
              <div className="adm-rail">{list.map(ticket)}{!list.length && <p className="adm-empty">{c.empty}</p>}</div>
            </section> })}</div>}
        </>}
      </main>
    </div>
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
  </>
}
