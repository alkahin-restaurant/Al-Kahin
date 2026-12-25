import { useState, useEffect } from 'react'
import { settings as S } from './settings'
import { getStats } from './cashierApi'
const num = n => Math.round(Number(n)).toLocaleString('en-US')
const fmt = n => num(n) + ' ' + S.currency
const thisMonth = () => new Date().toLocaleDateString('en-CA').slice(0, 7)

export default function Stats({ builder }) {
  const [month, setMonth] = useState(thisMonth), [d, setD] = useState(null), [err, setErr] = useState(''), [visitors, setVisitors] = useState('')
  useEffect(() => { let alive = true; setD(null); setErr(''); setVisitors('')
    getStats(month).then(r => alive && setD(r)).catch(() => alive && setErr('ما قدرنا نجيب الإحصائيات. اتأكد من النت ومن تحديث قاعدة البيانات.'))
    return () => { alive = false } }, [month])
  const bars = (title, rows, label) => rows.length > 0 && <div className="mbox"><h2>{title}</h2><div className="bars">
    {rows.map(([k, n]) => <div key={k}><span>{label(k)}</span><span><i style={{ width: n / Math.max(...rows.map(r => r[1])) * 100 + '%' }} /></span><b>{num(n)}</b></div>)}</div></div>
  const line = (t, v) => <div className="sum"><span>{t}</span><b>{v}</b></div>
  return <>
    <div className="mbox"><label>الشهر<input type="month" value={month} onChange={e => e.target.value && setMonth(e.target.value)} /></label></div>
    {err ? <p className="feebox bad">{err}</p> : !d ? <p className="cempty">جاري التحميل…</p> : <>
      {builder && <p className="mbox owner">الشهر ده الموقع جاب ليك {num(d.orders)} طلب و {fmt(d.sales)}.</p>}
      <div className="mbox">
        {line('طلبات وصلت', num(d.orders))}{line('المبيعات', fmt(d.sales))}{line('منها رسوم توصيل', fmt(d.fees))}
        {line('متوسط الطلب', fmt(d.orders ? d.sales / d.orders : 0))}{line('زبائن جدد', num(d.new_customers))}{line('طلبات ملغية', num(d.cancelled))}
      </div>
      {builder && <div className="mbox"><h2>الزوار</h2>
        {S.goatcounter ? <p><a href={`https://${S.goatcounter}.goatcounter.com`} target="_blank" rel="noreferrer">افتح GoatCounter</a> وانقل عدد زوار الشهر هنا.</p>
          : <p>العدّاد ما مفعّل. اكتب اسم حساب GoatCounter في settings.js.</p>}
        <label>زوار الشهر<input type="number" min="0" value={visitors} onChange={e => setVisitors(e.target.value)} /></label>
        {+visitors > 0 && line('نسبة اللي طلبوا', (d.orders / +visitors * 100).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '٪')}
      </div>}
      {bars('الأكثر مبيعا', d.best, k => k)}
      {bars('الطلبات حسب اليوم', d.days, k => 'يوم ' + num(k))}
      {bars('أكثر الساعات زحمة', d.hours, k => num(k % 12 || 12) + (k < 12 ? ' ص' : ' م'))}
    </>}
  </>
}
