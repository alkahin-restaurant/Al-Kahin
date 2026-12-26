import { why } from './api'
import { useState } from 'react'
import { settings as S } from './settings'
import { saveItem, saveSettings, uploadPhoto } from './cashierApi'
import { imgFor } from './menu'
const fmt = n => Number(n).toLocaleString('en-US') + ' ' + S.currency

export default function MenuAdmin({ data: { cats, its, st }, reload }) {
  const [edit, setEdit] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const run = async fn => {
    setBusy(true); setErr('')
    try { await fn(); await reload(); return true } catch (e) { setErr('ما اتحفظ. ' + why(e)) } finally { setBusy(false) }
  }
  return <>
    {err && <p className="feebox bad" role="alert">{err}</p>}
    <Special its={its} st={st} busy={busy} save={p => run(() => saveSettings(p))} />
    {edit ? <ItemForm item={edit} cats={cats} busy={busy} onCancel={() => setEdit(null)} onSave={(patch, file) => run(async () => {
      if (file) patch.image_url = await uploadPhoto(file)
      await saveItem(edit.id, patch)
    }).then(ok => ok && setEdit(null))} />
      : <button className="cta wide" onClick={() => setEdit({})}>+ صنف جديد</button>}
    {cats.map(c => <section key={c.id} className="mbox"><h2>{c.name}</h2>
      {its.filter(i => i.category_id === c.id).map(i => <div key={i.id} className={'mrowa' + (i.hidden ? ' hid' : '')}>
        {imgFor(i) ? <img className="mthumb" src={imgFor(i)} alt="" loading="lazy" /> : <span className="mthumb" />}
        <div><b>{i.name}</b><br />{fmt(i.price)}{i.popular && ' · 🔥'}{i.hidden && ' · مخفي'}{i.sold_out && ' · نفد'}</div>
        <button className="ghost sm" disabled={busy} onClick={() => run(() => saveItem(i.id, { sold_out: !i.sold_out }))}>{i.sold_out ? 'رجع متوفر' : 'نفد'}</button>
        <button className="ghost sm" disabled={busy} onClick={() => run(() => saveItem(i.id, { hidden: !i.hidden }))}>{i.hidden ? 'إظهار' : 'إخفاء'}</button>
        <button className="ghost sm" onClick={() => { setEdit(i); window.scrollTo(0, 0) }}>تعديل</button>
      </div>)}
    </section>)}
  </>
}

function Special({ its, st, busy, save }) {
  const [id, setId] = useState(st.special_item_id ?? ''), [price, setPrice] = useState(st.special_price ?? '')
  const item = its.find(i => String(i.id) === String(id)), current = its.find(i => i.id === st.special_item_id)
  return <form className="mbox" onSubmit={e => { e.preventDefault(); save({ special_item_id: item.id, special_price: +price }) }}>
    <h2>عرض اليوم</h2>
    <p>{current ? `شغال: ${current.name} بسعر ${fmt(st.special_price)}` : 'مافي عرض شغال.'}</p>
    <label>الصنف<select value={id} required onChange={e => setId(e.target.value)}><option value="">اختار…</option>{its.filter(i => !i.hidden && !i.sold_out).map(i => <option key={i.id} value={i.id}>{i.name} ({fmt(i.price)})</option>)}</select></label>
    <label>سعر العرض<input type="number" min="0" required value={price} onChange={e => setPrice(e.target.value)} /></label>
    <button className="cta" disabled={busy || !item}>شغّل العرض</button>
    {current && <button type="button" className="ghost" disabled={busy} onClick={() => save({ special_item_id: null, special_price: null })}>وقّف العرض</button>}
  </form>
}

function ItemForm({ item, cats, busy, onSave, onCancel }) {
  const [f, setF] = useState({ name: item.name || '', description: item.description || '', price: item.price ?? '', category: String(item.category_id ?? cats[0]?.id), popular: !!item.popular })
  const [opts, setOpts] = useState(item.options || [])
  const setOpt = (k, p) => setOpts(opts.map((o, i) => i === k ? { ...o, ...p } : o))
  const [file, setFile] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const send = e => { e.preventDefault()
    onSave({ name: f.name.trim(), description: f.description.trim(), price: +f.price, category_id: cats.find(c => String(c.id) === f.category).id, popular: f.popular,
      options: opts.filter(o => o.name.trim()).map(o => ({ name: o.name.trim(), price: +o.price || 0, size: !!o.size })) }, file) }
  return <form className="mbox" onSubmit={send}>
    <h2>{item.id ? 'تعديل صنف' : 'صنف جديد'}</h2>
    <label>الاسم<input required value={f.name} onChange={set('name')} /></label>
    <label>وصف قصير<input value={f.description} onChange={set('description')} /></label>
    <label>السعر<input type="number" min="0" required value={f.price} onChange={set('price')} /></label>
    <label>القسم<select value={f.category} onChange={set('category')}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label><input type="checkbox" checked={f.popular} onChange={e => setF({ ...f, popular: e.target.checked })} /> الأكثر طلبا</label>
    <h3>الخيارات</h3>
    <p className="hint">للأحجام علّم "حجم" (الزبون يختار واحد). السعر هو الزيادة فوق سعر الصنف.</p>
    {opts.map((o, k) => <div key={k} className="optrow">
      <input placeholder="مثلا: جبنة زيادة" value={o.name} onChange={e => setOpt(k, { name: e.target.value })} />
      <input type="number" min="0" placeholder="الزيادة" value={o.price} onChange={e => setOpt(k, { price: e.target.value })} />
      <label><input type="checkbox" checked={!!o.size} onChange={e => setOpt(k, { size: e.target.checked })} /> حجم</label>
      <button type="button" className="ghost sm" onClick={() => setOpts(opts.filter((_, i) => i !== k))} aria-label="حذف">✕</button>
    </div>)}
    <button type="button" className="ghost sm" onClick={() => setOpts([...opts, { name: '', price: '' }])}>+ خيار</button>
    <label>الصورة<input type="file" accept="image/*" onChange={e => setFile(e.target.files[0] || null)} /></label>
    <button className="cta" disabled={busy}>{busy ? 'جاري الحفظ…' : 'حفظ'}</button>
    <button type="button" className="ghost" onClick={onCancel}>إلغاء</button>
  </form>
}
