import { useState } from 'react'
import { settings as S } from './settings'
import { online } from './api'
import { login, logout, loggedIn } from './cashierApi'
import { useAdminBody } from './Cashier'
import Stats from './Stats'

export default function Builder() {
  const [inside, setInside] = useState(loggedIn), [email, setEmail] = useState(''), [pass, setPass] = useState(''), [err, setErr] = useState('')
  useAdminBody()
  const send = async e => {
    e.preventDefault(); setErr('')
    try { await login(email.trim(), pass, 'builder'); setInside(true) } catch { setErr('ما قدرنا ندخل. اتأكد من الحساب والنت.') }
  }
  if (inside) return <div className="adm adm-solo"><main className="adm-page pg-stats">
    <header className="adm-owner"><h1>{S.name}، صاحب الموقع</h1><button className="ghost sm" onClick={() => { logout(); setInside(false) }}>خروج</button></header>
    <Stats builder />
  </main></div>
  return <div className="adm adm-solo"><form className="adm-login" onSubmit={send}>
    <img src={S.logo} alt="" />
    <h1>دخول صاحب الموقع</h1>
    {online ? <>
      <label>الإيميل<input type="email" dir="ltr" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>كلمة السر<input type="password" dir="ltr" required value={pass} onChange={e => setPass(e.target.value)} /></label>
    </> : <p className="hint">وضع تجريبي: الأرقام من طلبات نفس المتصفح بس.</p>}
    <button className="cta wide">دخول</button>
    {err && <p className="feebox bad" role="alert">{err}</p>}
  </form></div>
}
