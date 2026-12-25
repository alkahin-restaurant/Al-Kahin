// حساب رسوم التوصيل من موقع الزبون. الطريقة والأسعار في settings.js
import {settings as S} from './settings'
const R=6371
const rad=x=>x*Math.PI/180
// المسافة المستقيمة بالكيلومتر بين نقطتين
export const km=(a,b)=>{const dLa=rad(b.lat-a.lat),dLo=rad(b.lng-a.lng)
  const h=Math.sin(dLa/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLo/2)**2
  return 2*R*Math.asin(Math.sqrt(h))}
export function calcFee(p){
  const d=S.delivery
  if(d.method==='zones'){const z=d.zones.find(z=>km(p,z)<=z.radiusKm);return z?{ok:true,fee:z.fee,zone:z.name}:{ok:false}}
  const k=km(p,S.restaurant)
  if(k>d.maxKm)return{ok:false,km:k}
  return{ok:true,km:k,fee:Math.round((d.base+d.perKm*k)/100)*100}
}

// الوقت التقريبي بالدقائق، مقرب لأقرب 5
export const eta=(k=0)=>{const e=S.eta,a=Math.round((e.prepMin+e.perKmMin*k)/5)*5;return `${a.toLocaleString('en-US')}–${(a+e.spreadMin).toLocaleString('en-US')} دقيقة`}
