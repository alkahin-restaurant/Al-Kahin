import { useState, useEffect, useCallback } from 'react'
import { settings as S } from './settings'
import { online, why } from './api'
import { loggedIn, logout, riderLogin, demoRiderList, cachedRiderOrders, riderOrders, riderTake, riderDeliver } from './cashierApi'
import { whenLabel } from './when'
import './cashier.css'
const fmt = n => Number(n).toLocaleString('en-US') + ' ' + S.currency
const NAME = { confirmed: 'مؤكد', preparing: 'في التحضير', out_for_delivery: 'في الطريق', delivered: 'وصل' }

export default function Rider() {
  const [inside, setInside] = useState(loggedIn)
  return inside ? <Mine onOut={() => { logout(); setInside(false) }} /> : <Login onIn={() => setInside(true)} />
}

function Login({ onIn }) {
  const list = online ? [] : demoRiderList()
  const [email, setEmail] = useState(''), [pass, setPass] = useState(''), [id, setId] = useState(list[0]?.user_id || ''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const send = async e => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await riderLogin(email.trim(), pass, id); onIn() }
    catch (x) { setErr(x.message === 'not_rider' ? 'الحساب ده ما حساب مندوب شغال.' : x.detail?.includes('invalid_credentials') ? 'الإيميل أو كلمة السر غلط.' : why(x)); setBusy(false) }
  }
  return <form className="page cl" onSubmit={send}>
    <h1 className="ph">دخول المندوب</h1>
    <div className="box">{online ? <>
      <label>الإيميل<input type="email" dir="ltr" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" /></label>
      <label>كلمة السر<input type="password" dir="ltr" required value={pass} onChange={e => setPass(e.target.value)} autoComplete="current-password" /></label>
    </> : <label>وضع تجريبي، اختار المندوب<select value={id} onChange={e => setId(e.target.value)}>{list.map(r => <option key={r.user_id} value={r.user_id}>{r.name}</option>)}</select></label>}</div>
    <button className="cta" disabled={busy}>{busy ? 'جاري الدخول…' : 'دخول'}</button>
    {err && <p className="feebox bad">{err}</p>}
  </form>
}

function Mine({ onOut }) {
  const [orders, setOrders] = useState(cachedRiderOrders), [openId, setOpen] = useState(null), [err, setErr] = useState('')
  const load = useCallback(async () => {
    try { setOrders(await riderOrders()); setErr('') }
    catch (e) { e.message === 'expired' ? onOut() : setErr('النت ضعيف أو قاطع. دي آخر نسخة محفوظة.') }
  }, [onOut])
  useEffect(() => { load(); const t = setInterval(load, 15000); window.addEventListener('storage', load); return () => { clearInterval(t); window.removeEventListener('storage', load) } }, [])
  const o = orders?.find(x => x.id === openId)
  const active = orders?.filter(x => x.status !== 'delivered') ?? [], done = orders?.filter(x => x.status === 'delivered') ?? []
  const card = x => <button key={x.id} className={'ord rcard ' + x.status} onClick={() => { setOpen(x.id); window.scrollTo(0, 0) }}>
    <b>#{x.id.toLocaleString('en-US',{useGrouping:false})}</b> · {NAME[x.status]}<br />{x.name} · {x.addr || 'بدون وصف'}<br />{fmt(x.total)}{x.payment === 'bankak' && ' · بنكك'}{x.scheduled && <><br />⏰ {whenLabel(x.scheduled)}</>}</button>
  return <div className="cashier">
    <header className="chead"><b>{S.name} · المندوب</b>{o ? <button className="ghost sm" onClick={() => setOpen(null)}>رجوع</button> : <button className="ghost sm" onClick={onOut}>خروج</button>}</header>
    {err && <p className="feebox bad" role="alert">{err}</p>}
    {o ? <Detail key={o.id} o={o} reload={load} /> : <>
      {orders === null ? <p className="cempty">جاري التحميل…</p> : !active.length ? <p className="cempty">ما عندك طلبات هسي.</p> : active.map(card)}
      {done.length > 0 && <><h2>وصلت اليوم</h2>{done.map(card)}</>}
    </>}
  </div>
}

function Detail({ o, reload }) {
  const [cash, setCash] = useState(o.total), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const bk = o.payment === 'bankak', unpaid = bk && !o.paid
  const run = async fn => {
    setBusy(true); setErr('')
    try { await fn() } catch { setErr('ما اتحفظ. اتأكد من النت واضغط تاني.') }
    await reload(); setBusy(false)
  }
  return <article className={'ord ' + o.status}>
    <div className="ohead"><b>#{o.id.toLocaleString('en-US',{useGrouping:false})}</b><span>{NAME[o.status]}</span></div>
    <p><b>{o.name}</b></p><p>{o.addr || 'بدون وصف للمكان'}</p>
    {o.note && <p className="onote">ملاحظة: {o.note}</p>}
    <a className="ghost big" href={`https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}`} target="_blank" rel="noreferrer">📍 افتح المكان في الخريطة</a>
    <a className="ghost big" href={'tel:' + o.phone}>📞 اتصل بالزبون</a>
    <ul>{o.items.map((i, k) => <li key={k}>{i.q.toLocaleString('en-US')} × {i.name}{i.note && <em> ({i.note})</em>}</li>)}</ul>
    {o.scheduled && <p className="sched">⏰ مؤجل: <b>{whenLabel(o.scheduled)}</b></p>}
    <div className="sum tot"><span>{!bk ? 'المطلوب كاش' : unpaid ? 'بنكك: ما اتأكد لسه' : 'مدفوع ببنكك، ما تستلم كاش'}</span><b>{fmt(o.total)}</b></div>
    {err && <p className="feebox bad" role="alert">{err}</p>}
    {(o.status === 'confirmed' || o.status === 'preparing') && <button className="cta big" disabled={busy || unpaid} onClick={() => run(() => riderTake(o))}>استلمت الطلب وطالع</button>}
    {o.status === 'out_for_delivery' && <form className="mbox" onSubmit={e => { e.preventDefault(); if (confirm(bk ? 'وصّلت الطلب؟' : `وصّلت الطلب واستلمت ${fmt(cash)}؟`)) run(() => riderDeliver(o, bk ? o.total : +cash)) }}>
      {!bk && <label>الكاش المستلم<input type="number" inputMode="numeric" min="0" required value={cash} onChange={e => setCash(e.target.value)} /></label>}
      <button className="cta big" disabled={busy}>تم التوصيل</button></form>}
  </article>
}
