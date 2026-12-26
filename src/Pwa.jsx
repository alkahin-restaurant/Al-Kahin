// زر «ثبّت التطبيق»: يظهر بس لو المتصفح بيسمح بالتثبيت والموقع لسه ما مثبت
import { useState, useSyncExternalStore } from 'react'
import './pwa.css'

let prompt = null
const subs = new Set()
const set = v => { prompt = v; subs.forEach(f => f()) }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); set(e) })
addEventListener('appinstalled', () => set(null))

const HIDE = 'kahin_install_hidden'
const hidden = () => { try { return !!localStorage.getItem(HIDE) } catch { return false } }
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

export default function InstallStrip() {
  const p = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => prompt)
  const [off, setOff] = useState(hidden)
  if (off || installed() || (!p && !ios())) return null
  const close = () => { try { localStorage.setItem(HIDE, '1') } catch {} setOff(true) }
  const install = async () => { p.prompt(); await p.userChoice; set(null) }
  return <aside className="install">
    <img src="./icon-192.png" alt="" />
    <div><b>ثبّت تطبيق الكاهن</b>
      <span>{p ? 'أيقونة في شاشة تلفونك، وتطلب أسرع.' : 'من زر المشاركة اختار «إضافة إلى الشاشة الرئيسية».'}</span></div>
    {p && <button className="install-go" onClick={install}>ثبّت</button>}
    <button className="install-x" onClick={close} aria-label="إغلاق">✕</button>
  </aside>
}
