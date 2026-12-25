import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {settings as S} from './settings'
import {calcFee} from './delivery'
import {useLang} from './i18n'

export default function MapPin({onChange}){
  const [open,setOpen]=useState(false),[loc,setLoc]=useState(null),en=useLang()==='en'
  return <div>
    <button type="button" className="mapopen" onClick={()=>setOpen(true)}>📍 {loc?(en?'Change location':'غيّر الموقع'):(en?'Set your location on the map':'حدّد موقعك على الخريطة')}</button>
    {open&&<Full en={en} start={loc} onClose={()=>setOpen(false)} onDone={p=>{setLoc(p);onChange(p);setOpen(false)}}/>}
  </div>}

// خريطة بملء الشاشة: الدبوس ثابت في النص والزبون بحرّك الخريطة تحته
function Full({en,start,onClose,onDone}){
  const el=useRef(),map=useRef(),t=(a,e)=>en?e:a
  const [p,setP]=useState(start||S.restaurant),[moved,setMoved]=useState(!!start),[msg,setMsg]=useState('')
  useEffect(()=>{
    const r=S.restaurant,d=S.delivery
    const m=map.current=L.map(el.current,{center:[p.lat,p.lng],zoom:start?17:14,zoomControl:false})
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m)
    const ring=(c,km)=>L.circle([c.lat,c.lng],{radius:km*1000,color:S.colors.brand,weight:2,fillOpacity:.04,interactive:false}).addTo(m)
    d.method==='zones'?d.zones.forEach(z=>ring(z,z.radiusKm)):ring(r,d.maxKm)
    L.marker([r.lat,r.lng],{icon:L.divIcon({html:`<img src="${S.logo}" alt="">`,className:'shop-pin',iconSize:[40,40]}),interactive:false}).addTo(m)
    m.on('moveend',()=>{const c=m.getCenter();setP({lat:c.lat,lng:c.lng})})
    m.on('dragstart',()=>setMoved(true))
    m.on('click',e=>{setMoved(true);m.panTo(e.latlng)})
    const timer=setTimeout(()=>m.invalidateSize(),100)
    document.body.style.overflow='hidden'
    // زر الرجوع في التلفون يقفل الخريطة بس
    history.pushState({...history.state,map:1},'')
    addEventListener('popstate',onClose)
    return()=>{clearTimeout(timer);removeEventListener('popstate',onClose);if(history.state?.map)history.back();document.body.style.overflow='';m.remove()}
  },[])
  const fail=t('ما قدرنا نحدد موقعك. اسمح بالموقع أو حرّك الخريطة.','Could not find you. Allow location or move the map.')
  const locate=()=>{
    if(!navigator.geolocation)return setMsg(fail)
    setMsg(t('جاري تحديد موقعك…','Finding you…'))
    navigator.geolocation.getCurrentPosition(g=>{setMsg('');setMoved(true);map.current?.setView([g.coords.latitude,g.coords.longitude],17)},()=>setMsg(fail),{enableHighAccuracy:true,timeout:15000})
  }
  const fee=calcFee(p)
  return createPortal(<div className="mapfull" role="dialog" aria-modal="true">
    <div className="mapfull-area">
      <div ref={el} className="mapfull-map" dir="ltr"/>
      <svg className="mapfull-pin" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0C5.4 0 0 5.300 0 11.800 0 20.600 12 32 12 32s12-11.400 12-20.200C24 5.300 18.600 0 12 0z"/><circle cx="12" cy="12" r="4.500" fill="#fff"/></svg>
      <button type="button" className="mapfull-x" onClick={onClose} aria-label={t('إغلاق','Close')}>✕</button>
      <p className="mapfull-tip">{msg||t('حرّك الخريطة لحدي ما الدبوس يبقى فوق مكانك','Move the map until the pin is on your place')}</p>
    </div>
    <div className="mapfull-panel">
      <button type="button" className="mapfull-me" onClick={locate}>◎ {t('موقعي الحالي','My location')}</button>
      <p className={moved&&!fee.ok?'bad':''}>{!moved?t('حدّد مكانك','Set your place'):fee.ok?`${t('التوصيل','Delivery')} ${fee.fee.toLocaleString('en-US')} ${S.currency}${fee.km!=null?` · ${fee.km.toFixed(1)} ${t('كم','km')}`:''}`:t('المكان ده برا منطقة التوصيل','Outside our delivery area')}</p>
      <button type="button" className="cta" disabled={!moved||!fee.ok} onClick={()=>onDone(p)}>{t('أكّد الموقع','Confirm location')}</button>
    </div>
  </div>,document.body)
}
