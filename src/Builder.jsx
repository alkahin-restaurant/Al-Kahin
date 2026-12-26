import { useState } from 'react'
import { settings as S } from './settings'
import { online } from './api'
import { login, logout, loggedIn } from './cashierApi'
import Stats from './Stats'
import './cashier.css'

export default function Builder() {
  const [inside, setInside] = useState(loggedIn), [email, setEmail] = useState(''), [pass, setPass] = useState(''), [err, setErr] = useState('')
  const send = async e => {
    e.preventDefault(); setErr('')
    try { await login(email.trim(), pass, 'builder'); setInside(true) } catch { setErr('ما قدرنا ندخل. اتأكد من الحساب والنت.') }
  }
  if (inside) return <div className="cashier">
    <header className="chead"><b>{S.name} · صاحب الموقع</b><button className="ghost sm" onClick={() => { logout(); setInside(false) }}>خروج</button></header>
    <Stats builder />
  </div>
  return <form className="page cl" onSubmit={send}>
    <h1 className="ph">دخول صاحب الموقع</h1>
    <div className="box">{online ? <>
      <label>الإيميل<input type="email" dir="ltr" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>كلمة السر<input type="password" dir="ltr" required value={pass} onChange={e => setPass(e.target.value)} /></label>
    </> : <p className="hint">وضع تجريبي: الأرقام من طلبات نفس المتصفح بس.</p>}</div>
    <button className="cta">دخول</button>
    {err && <p className="feebox bad">{err}</p>}
  </form>
}
