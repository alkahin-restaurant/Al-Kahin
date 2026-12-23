import {useEffect,useState} from 'react'
// صورة الصنف: لو فيه أكثر من صورة تتبدّل بنعومة. بدون صور تظهر الأيقونة.
export default function Photo({item}){
  const [k,setK]=useState(0), n=item.imgs.length
  useEffect(()=>{if(n<2)return;const t=setInterval(()=>setK(x=>(x+1)%n),3200);return()=>clearInterval(t)},[n])
  if(!n)return <span className="emo">{item.icon}</span>
  return item.imgs.map((s,i)=><img key={i} src={s} alt="" className={(i===k?'on ':'')+(item.fit||'')} loading="lazy"/>)
}
