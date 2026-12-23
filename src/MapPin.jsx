import {useEffect,useRef,useState} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {settings as S} from './settings'
const icon=e=>L.divIcon({html:`<span class="pinemo">${e}</span>`,className:'pin',iconSize:[34,34],iconAnchor:[17,32]})
// خريطة بدبوس يتحرك: اضغط على الخريطة أو اسحب الدبوس أو استعمل زر "حدّد موقعي"
export default function MapPin({onChange}){
  const el=useRef(),api=useRef(),[err,setErr]=useState('')
  useEffect(()=>{
    const r=S.restaurant,d=S.delivery
    const m=L.map(el.current,{center:[r.lat,r.lng],zoom:13})
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m)
    L.marker([r.lat,r.lng],{icon:icon('🍔'),interactive:false,keyboard:false}).addTo(m)
    const ring=(lat,lng,km)=>L.circle([lat,lng],{radius:km*1000,color:S.colors.brand,weight:1.5,fillOpacity:.05,interactive:false}).addTo(m)
    d.method==='zones'?d.zones.forEach(z=>ring(z.lat,z.lng,z.radiusKm)):ring(r.lat,r.lng,d.maxKm)
    let mk
    const put=ll=>{
      if(mk)mk.setLatLng(ll);else{mk=L.marker(ll,{draggable:true,icon:icon('📍')}).addTo(m)
        mk.on('dragend',()=>{const p=mk.getLatLng();onChange({lat:p.lat,lng:p.lng})})}
      onChange({lat:ll.lat,lng:ll.lng})}
    m.on('click',e=>put(e.latlng))
    api.current={m,put}
    return()=>m.remove()
  },[])
  const locate=()=>{setErr('')
    if(!navigator.geolocation)return setErr('المتصفح ما بدعم تحديد الموقع. اضغط على الخريطة.')
    navigator.geolocation.getCurrentPosition(p=>{const ll=L.latLng(p.coords.latitude,p.coords.longitude);api.current.put(ll);api.current.m.setView(ll,16)},
      ()=>setErr('ما قدرنا نحدد موقعك. اسمح بالموقع أو اضغط على الخريطة.'))}
  return <div>
    <button className="ghost" onClick={locate}>📍 حدّد موقعي</button>
    {err&&<p className="hint">{err}</p>}
    <p className="hint mh">أو اضغط على الخريطة، وتقدر تسحب الدبوس لمكانك بالظبط.</p>
    <div ref={el} className="mapbox" dir="ltr"/>
  </div>}
