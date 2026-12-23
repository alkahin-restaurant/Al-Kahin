import {useState} from 'react'
import {rateOrder} from './api'
export default function Rate({o,done}){
  const [stars,setStars]=useState(0),[text,setText]=useState(''),[sent,setSent]=useState(false),[busy,setBusy]=useState(false),[err,setErr]=useState('')
  if(done||sent)return <p className="feebox ok">شكرا على تقييمك!</p>
  const send=async()=>{setBusy(true);setErr('')
    try{await rateOrder(o,stars,text);setSent(true)}catch{setErr('ما قدرنا نرسل التقييم. جرّب تاني.')}
    setBusy(false)}
  return <div className="box rate"><h2>كيف كان طلبك؟</h2>
    <div className="stars">{[1,2,3,4,5].map(n=><button key={n} className={n<=stars?'on':''} onClick={()=>setStars(n)} aria-label={n+' من 5'} aria-pressed={n===stars}>★</button>)}</div>
    <label>تعليق (اختياري)<textarea rows="2" maxLength={200} value={text} onChange={e=>setText(e.target.value)}/></label>
    <button className="cta" disabled={!stars||busy} onClick={send}>أرسل التقييم</button>
    {err&&<p className="feebox bad">{err}</p>}
  </div>}
