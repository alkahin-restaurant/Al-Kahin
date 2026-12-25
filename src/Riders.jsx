import { why } from './api'
import { useState } from 'react'
import { settings as S } from './settings'
import { online } from './api'
import { saveRider, settle } from './cashierApi'
const fmt = n => Number(n).toLocaleString('en-US') + ' ' + S.currency

export default function Riders({ team: { riders, owed }, reload }) {
  const empty = { name: '', phone: '', user_id: '' }
  const [f, setF] = useState(empty), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const run = async fn => {
    setBusy(true); setErr('')
    try { await fn(); await reload(); return true } catch (e) { setErr('ما اتحفظ. ' + why(e)) } finally { setBusy(false) }
  }
  const add = async e => {
    e.preventDefault()
    const data = { name: f.name.trim(), phone: f.phone.trim(), ...(online && { user_id: f.user_id.trim() }) }
    if (await run(() => saveRider(null, data))) setF(empty)
  }
  const field = (k, label, extra) => <label>{label}<input required value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} {...extra} /></label>
  return <>
    {err && <p className="feebox bad" role="alert">{err}</p>}
    {riders.map(r => {
      const mine = owed.filter(o => o.rider_id === r.user_id), sum = mine.reduce((a, o) => a + (o.cash ?? o.total), 0)
      return <div key={r.user_id} className="mbox">
        <h2>{r.name}{!r.active && ' (موقوف)'}</h2>
        {r.phone && <p><a dir="ltr" href={'tel:' + r.phone}>{r.phone}</a></p>}
        <div className="sum tot"><span>كاش عليه ({mine.length.toLocaleString('en-US')} طلب)</span><b>{fmt(sum)}</b></div>
        {mine.length > 0 && <button className="cta" disabled={busy} onClick={() => confirm(`استلمت ${fmt(sum)} من ${r.name}؟`) && run(() => settle(mine.map(o => o.id)))}>استلمت الكاش</button>}
        <button className="ghost sm" disabled={busy} onClick={() => run(() => saveRider(r.user_id, { active: !r.active }))}>{r.active ? 'إيقاف' : 'تفعيل'}</button>
      </div>
    })}
    <form className="mbox" onSubmit={add}>
      <h2>مندوب جديد</h2>
      {field('name', 'الاسم')}
      {field('phone', 'رقم الهاتف', { inputMode: 'tel', dir: 'ltr' })}
      {online && field('user_id', 'UID من Supabase (شوف README)', { dir: 'ltr' })}
      <button className="cta" disabled={busy}>إضافة</button>
    </form>
  </>
}
