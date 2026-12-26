// أوقات الطلب كلها بتوقيت السودان مهما كانت ساعة الجهاز
import { settings as S } from './settings'
const TZ = 'Africa/Khartoum', HALF = 30 * 60000, DAY = 86400000
const dayKey = t => new Date(t).toLocaleDateString('en-CA', { timeZone: TZ })
let skew = 0
export const serverNow = () => Date.now() + skew
export const syncTime = () => fetch(location.pathname + '?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' })
  .then(r => { const d = Date.parse(r.headers.get('date')); if (d) skew = d + 1000 * (+r.headers.get('age') || 0) - Date.now() }).catch(() => {})
export const openAtTime = t => {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(t)), o = S.openHour, c = S.closeHour
  return o < c ? h >= o && h < c : h >= o || h < c
}
// كل نص ساعة، من بعد نص ساعة لحد آخر يوم بكرة، جوه ساعات العمل بس
export const slots = now => {
  const last = dayKey(now + DAY), out = []
  for (let t = Math.ceil((now + HALF) / HALF) * HALF; dayKey(t) <= last; t += HALF) if (openAtTime(t)) out.push(t)
  return out
}
export const whenLabel = (t, en = false, now = Date.now()) => {
  const d = dayKey(t)
  const day = d === dayKey(now) ? (en ? 'Today' : 'اليوم') : d === dayKey(now + DAY) ? (en ? 'Tomorrow' : 'بكرة') : new Date(t).toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'numeric' })
  const time = new Date(t).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
  return `${day} ${en ? time : time.replace('AM', 'ص').replace('PM', 'م')}`
}
