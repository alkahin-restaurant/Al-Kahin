import { useState, useEffect, useCallback } from 'react'
import { loadRatings, saveRating } from './cashierApi'

export default function Ratings() {
  const [list, setList] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const load = useCallback(() => loadRatings().then(setList).catch(() => setErr('ما قدرنا نجيب التقييمات.')), [])
  useEffect(() => { load() }, [load])
  const save = async (id, patch) => {
    setBusy(true); setErr('')
    try { await saveRating(id, patch) } catch { setErr('ما اتحفظ. جرّب تاني.') }
    await load(); setBusy(false)
  }
  // الضعيفة أولا عشان الكاشير يتصل بأصحابها
  const sorted = [...(list ?? [])].sort((a, b) => (a.stars > 2) - (b.stars > 2) || b.at - a.at)
  return <>
    {err && <p className="feebox bad">{err}</p>}
    {list === null ? <p className="cempty">جاري التحميل…</p> : !list.length ? <p className="cempty">لسه ما في تقييمات.</p> :
      sorted.map(r => <div key={r.order_id} className={'mbox' + (r.stars <= 2 ? ' low' : '')}>
        <div className="sum"><b>{'★'.repeat(r.stars) + '☆'.repeat(5 - r.stars)}</b><span>طلب #{r.order_id.toLocaleString('en-US',{useGrouping:false})}</span></div>
        {r.phone && <p><a dir="ltr" href={'tel:' + r.phone}>{r.phone}</a></p>}
        {r.comment && <><p>{r.comment}</p>
          <button className="ghost sm" disabled={busy} onClick={() => save(r.order_id, { approved: !r.approved })}>{r.approved ? 'إخفاء من الموقع' : 'انشر في الموقع'}</button>{' '}
          <button className="ghost sm" disabled={busy} onClick={() => confirm('تحذف التعليق؟ النجوم بتفضل محسوبة.') && save(r.order_id, { comment: null, approved: false })}>حذف التعليق</button></>}
      </div>)}
  </>
}
