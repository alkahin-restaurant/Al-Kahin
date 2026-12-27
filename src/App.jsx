import {useState,useMemo,useEffect,useRef} from 'react'
import {settings as S} from './settings'
import {categories,items,applyMenu} from './menu'
import {online,DEMO_KEY,demoRatings,loyalty,REWARD_EVERY,loadAll,placeOrder,getOrder,submitPayment,ERR,why} from './api'
import {openAtTime,slots,whenLabel,serverNow,syncTime} from './when'
import Landing from './Landing'
import {LangBtn,useLang} from './i18n'
import Photo from './Photo'
import Deal from './Deal'
import Rate from './Rate'
import MapPin from './MapPin'
import {calcFee,eta} from './delivery'
import {siWhatsapp} from 'simple-icons'
import './menu.css'
// الأزرار السريعة للملاحظات حسب القسم
const DRINK=['بدون سكر','سكر خفيف','بدون تلج']
const CHIPS={'بيتزا':['بدون بصل','بدون شطة','بدون زيتون','محمرة زيادة'],'سندوتشات':['بدون بصل','بدون شطة','زيادة شطة','بدون مخلل'],'مشويات':['بدون بصل','بدون شطة','زيادة شطة','مستوية شديد'],'مشروبات':DRINK,'عصائر':DRINK}
const OPP={'بدون شطة':'زيادة شطة','زيادة شطة':'بدون شطة','بدون سكر':'سكر خفيف','سكر خفيف':'بدون سكر'}
const WATER='مياه معدنية'
const chipsFor=l=>l.name===WATER?['باردة']:CHIPS[categories.find(c=>c.id===l.cat)?.name]||['بدون بصل','بدون شطة']
const fmt=n=>n.toLocaleString('en-US')+' '+S.currency
// أرقام الكيبورد العربي بتتحول لأرقام عادية، وعلامات الاتجاه المخفية (من نسخ الرقم) بتتشال
const latin=s=>s.replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15).replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g,'')
const TRACK=/^#order-([0-9a-f-]{36})$/i
const KEY='kahin_customer'
const OKEY='kahin_orders'
const loadOrders=()=>{try{return JSON.parse(localStorage.getItem(OKEY)||'[]')}catch{return[]}}
const saveOrders=o=>{try{localStorage.setItem(OKEY,JSON.stringify(o.slice(0,20)))}catch{}}
const MAP={new:0,confirmed:1,preparing:1,out_for_delivery:2,delivered:3}
const STEPS=['استلمنا طلبك','نجهّز طلبك','في الطريق ليك','وصل طلبك']
const NOTE=['الكاشير حيتصل بيك لتأكيد الطلب.','المطبخ بجهّز أكلك هسي.','المندوب خرج بطلبك. جهّز الكاش.','بالهناء والعافية! شكرا لطلبك.']
const PSTEPS=['استلمنا طلبك','نجهّز طلبك','جاهز للاستلام','استلمته']
const PNOTE=['المطعم حيتصل بيك لتأكيد الطلب.','المطبخ بجهّز أكلك هسي.','طلبك جاهز، تعال استلمه.','بالهناء والعافية! شكرا لطلبك.']
// الطلب المؤجل المؤكد ما بدخل المطبخ لحد ما يجي وقته
const stepOf=r=>r.status==='confirmed'&&r.scheduled_for?0:MAP[r.status]
const payOf=r=>({payment:r.payment||'cash',ref:r.payment_ref||null,paid:!!r.paid,scheduled:r.scheduled_for?Date.parse(r.scheduled_for):null})
const keyOf=(id,opts=[])=>JSON.stringify([id,[...opts].sort()])
const hour12=h=>(h%12||12).toLocaleString('en-US')+(h<12?' صباحا':' مساء')

export function Header({onOrder,onHome,onCart,count}){return <header className="top">
  <div className="lead"><button className="gohome" onClick={onHome}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>الرئيسية</button>
  <button className="brand" onClick={onHome}><span className="logo"><img src={S.logo} alt=""/></span><b>{S.name}</b></button></div>
  <LangBtn/>{onCart?<button className="hcart" onClick={onCart} aria-label="السلة">🛒 {count||''}</button>:<button className="pill" onClick={onOrder}>اطلب الآن</button>}
</header>}

export default function App(){
  const stored=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return{}}}
  const [cart,setCart]=useState(()=>stored('kahin_cart')),[notes,setNotes]=useState(()=>stored('kahin_notes'))
  useEffect(()=>{try{localStorage.setItem('kahin_cart',JSON.stringify(cart));localStorage.setItem('kahin_notes',JSON.stringify(notes))}catch{}},[cart,notes])
  const [view,setView]=useState('home'),[cat,setCat]=useState(categories[0].id)
  const [mode,setMode]=useState('delivery'),[pick,setPick]=useState(null)
  const [sheet,setSheet]=useState(false),[order,setOrder]=useState(null),[q,setQ]=useState('')
  const [dbOpen,setDbOpen]=useState(null),[loadErr,setLoadErr]=useState(''),[ver,bump]=useState(0)
  // للتجربة والمطعم مقفول: أضف ?test=1 في آخر الرابط (يشتغل بس لمن demo: true)
  const test=S.demo&&/[?&]test/.test(location.search)
  // زر القفل بتاع الكاشير بيوقف كل شيء. برا ساعات العمل ممكن تطلب لوقت لاحق
  const canOrder=test||(dbOpen!==false&&!S.forceClosed)
  const openNow=test||(canOrder&&openAtTime(serverNow()))
  const toggleNote=(k,c)=>setNotes(n=>{const p=(n[k]||'').split('، ').filter(Boolean),next=p.includes(c)?p.filter(x=>x!==c):[...p.filter(x=>x!==OPP[c]),c];return{...n,[k]:next.join('، ').slice(0,80)}})
  useEffect(()=>{let alive=true
    const load=()=>loadAll().then(({cats,its,st,stale})=>{if(!alive)return;applyMenu(cats,its,st);S.restaurant={lat:st.lat,lng:st.lng}
      if(st.delivery_method){S.delivery.method=st.delivery_method;S.delivery.zones=st.zones}
      if(st.open_hour!=null){S.openHour=st.open_hour;S.closeHour=st.close_hour}
      Object.assign(S.delivery,{base:+st.delivery_base,perKm:+st.delivery_per_km,maxKm:+st.delivery_max_km});setDbOpen(st.is_open);setCat(c=>categories.some(x=>x.id===c)?c:categories[0]?.id);bump(x=>x+1);setLoadErr(stale||'')}).catch(e=>{console.error(e);if(alive)setLoadErr(why(e))})
    const run=()=>{load();syncTime().then(()=>{if(alive)bump(x=>x+1)})};run();const t=setInterval(run,60000);const sync=e=>{if(e.key===DEMO_KEY)load()};addEventListener('storage',sync)
    return()=>{alive=false;clearInterval(t);removeEventListener('storage',sync)}},[])
  const [orders,setOrders]=useState(loadOrders)
  useEffect(()=>{const sync=e=>{if(e.key===OKEY)setOrders(loadOrders())};addEventListener('storage',sync);return()=>removeEventListener('storage',sync)},[])
  useEffect(()=>{const m=location.hash.match(/^#order-(\d+)$/);if(m){const o=orders.find(x=>x.id===+m[1]);if(o){setOrder(o);setView('status')}}},[])
  // رابط التتبع: لو الطلب محفوظ في الجهاز نعرضه طوالي (حتى لو النت قاطع)، وإلا نجيبه ونوري الزبون الحاصل
  const [link,setLink]=useState(()=>{const m=location.hash.match(TRACK);return m&&online&&!loadOrders().some(o=>o.token===m[1])?{token:m[1],state:'loading'}:null})
  const linkLive=useRef(true)
  const openLink=token=>{linkLive.current=true;setLink({token,state:'loading'})
    getOrder(token).then(r=>{if(!linkLive.current)return;if(!r){setLink({token,state:'missing'});return}
      const o={id:r.id,token,status:stepOf(r)??0,...payOf(r),pickup:r.pickup,rated:r.rated,cancelled:r.status==='cancelled',at:Date.parse(r.created_at),name:r.name,fee:r.fee,total:r.total,items:r.items}
      setOrders(p=>p.some(x=>x.id===o.id)?p:[o,...p]);setOrder(o);setView('status');setLink(null)})
    .catch(()=>{if(linkLive.current)setLink({token,state:'failed'})})}
  const closeLink=()=>{linkLive.current=false;setLink(null);setView('home')}
  useEffect(()=>{const m=location.hash.match(TRACK);if(!m)return
    const o=orders.find(x=>x.token===m[1]);if(o){setOrder(o);setView('status')}else if(online)openLink(m[1])},[])
  useEffect(()=>{if(view!=='status'||!online||!order?.token)return
    const tick=()=>getOrder(order.token).then(r=>{if(!r)return;setOrders(p=>{const all=p.map(o=>o.id===order.id?{...o,...payOf(r),status:stepOf(r)??o.status,rated:r.rated,cancelled:r.status==='cancelled',total:r.total}:o);saveOrders(all);return all})}).catch(()=>{})
    tick();const t=setInterval(tick,10000);return()=>clearInterval(t)},[view,order?.token])
  useEffect(()=>{if(history.state?.v===view)return;view==='home'?history.replaceState(null,''):history.pushState({v:view},'')},[view])
  useEffect(()=>{const pop=e=>setView(e.state?.v||'home');addEventListener('popstate',pop);return()=>removeEventListener('popstate',pop)},[])
  useEffect(()=>{try{if(view==='status'&&order)history.replaceState(history.state,'','#order-'+(order.token||order.id));else if(!link&&location.hash.startsWith('#order-'))history.replaceState(history.state,'',location.pathname+location.search)}catch{}},[view,order,link])
  useEffect(()=>{window.scrollTo(0,0)},[view])
  const lines=useMemo(()=>Object.entries(cart).flatMap(([key,q])=>{const [id,names]=JSON.parse(key),i=items.find(x=>x.id===id);if(!i)return[]
    const ch=(i.options||[]).filter(o=>names.includes(o.name)),opts=ch.map(o=>o.name)
    return [{...i,key,q,opts,name:i.name+(opts.length?` (${opts.join('، ')})`:''),price:i.price+ch.reduce((a,o)=>a+Number(o.price),0),note:(notes[key]||'').trim()}]}),[cart,notes,ver])
  const count=lines.reduce((a,l)=>a+l.q,0), sub=lines.reduce((a,l)=>a+l.q*l.price,0)
  const add=(id,d=1)=>setCart(c=>{const n=(c[id]||0)+d,r={...c};n>0?r[id]=n:delete r[id];return r})
  const go=id=>{setCat(id);document.getElementById('c-'+id)?.scrollIntoView({behavior:'smooth',block:'start'})}
  useEffect(()=>{const on=()=>{let c;document.querySelectorAll('section.cat[id]').forEach(e=>{if(e.getBoundingClientRect().top<320)c=e.id.slice(2)});if(c)setCat(categories.find(x=>String(x.id)===c)?.id)}
    addEventListener('scroll',on,{passive:true});return()=>removeEventListener('scroll',on)},[])
  const home=()=>setView('home')
  const place=async o=>{const its=lines.map(l=>({id:l.id,q:l.q,note:l.note,name:l.name,price:l.price,opts:l.opts}));let n={...o,status:0,at:Date.now(),items:its}
    if(!online&&!S.demo)throw new Error('offline')
    if(online){const r=await placeOrder({name:o.name,phone:o.phone,address_note:o.addr,notes:o.note,pickup:o.pickup,payment:o.payment,scheduled_for:o.scheduled?new Date(o.scheduled).toISOString():'',lat:o.loc?.lat,lng:o.loc?.lng,items:its.map(({id,q,note,opts})=>({id,q,note,opts}))})
      n={...n,id:r.id,token:r.token,fee:r.fee,total:r.total,...payOf(r)}}
    const all=[n,...orders];setOrders(all);saveOrders(all);setOrder(n);setCart({});setNotes({});setView('status')}
  const pay=async(o,ref)=>{
    if(online)await submitPayment(o.token,ref)
    const all=loadOrders().map(x=>x.id===o.id?{...x,ref}:x);setOrders(all);saveOrders(all)}
  const advance=id=>{const all=orders.map(o=>o.id===id?{...o,status:Math.min(3,o.status+1)}:o);setOrders(all);saveOrders(all)}
  const reorder=o=>{const c={},n={};o.items.forEach(l=>{const it=items.find(i=>i.id===l.id),want=l.opts||[];if(!it||it.soldOut)return
    const have=(it.options||[]).filter(x=>want.includes(x.name));if(have.length!==want.length||((it.options||[]).some(x=>x.size)&&!have.some(x=>x.size)))return
    const k=keyOf(it.id,want);c[k]=l.q;if(l.note)n[k]=l.note});setCart(c);setNotes(n);setView('menu');setSheet(true)}
  const last=orders[0], cur=order&&orders.find(o=>o.id===order.id)

  const deal=items.find(i=>i.deal&&!i.soldOut)
  // صنف ليه خيارات يفتح نافذة الاختيار، غير كده ينضاف طوالي
  const addItem=i=>i.options?.length?setPick(i):add(keyOf(i.id))
  const picker=pick&&<Picker item={pick} fmt={fmt} onClose={()=>setPick(null)} onAdd={opts=>{add(keyOf(pick.id,opts));setPick(null)}}/>
  const icon=d=><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d}/></svg>
  const tabs=<nav className="bnav">
    <button className={view==='home'?'on':''} onClick={()=>{setView('home');scrollTo(0,0)}}>{icon('M3 11l9-8 9 8M5 10v10h14V10')}الرئيسية</button>
    <button className={view==='menu'?'on':''} onClick={()=>setView('menu')}>{icon('M4 6h16M4 12h16M4 18h16')}المنيو</button>
    <button onClick={()=>{setView('menu');setSheet(true)}}>{icon('M5 8h14l-1 13H6zM9 8V6a3 3 0 016 0v2')}السلة{count>0&&<em>{count.toLocaleString('en-US')}</em>}</button>
    <a href={`https://wa.me/${S.whatsapp}`} target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true" className="wa-ico"><path d={siWhatsapp.path}/></svg>واتساب</a>
  </nav>
  if(link)return <><Header onOrder={()=>{closeLink();setView('menu')}} onHome={closeLink}/><div className="page">
    <h1 className="ph">متابعة الطلب</h1>
    {link.state==='loading'?<p className="stnote" role="status">جاري تحميل طلبك…</p>:<p className="feebox bad" role="alert">{link.state==='missing'?'ما لقينا الطلب ده.':'ما قدرنا نحمّل طلبك. اتأكد من النت.'}</p>}
    {link.state==='failed'&&<button className="cta" onClick={()=>openLink(link.token)}>حاول تاني</button>}
    <button className="ghost" style={{marginTop:10}} onClick={closeLink}>الرئيسية</button>
  </div></>
  if(view==='home')return <><Landing closed={!openNow} later={canOrder} temp={openAtTime(serverNow())} openAt={hour12(S.openHour)} go={(v,m,i)=>{if(m)setMode(m);setView(v);if(i&&canOrder&&!i.soldOut)addItem(i)}}/>{tabs}</>
  if(view==='status'&&cur)return <Status o={cur} onHome={home} onMenu={()=>setView('menu')} onReorder={()=>reorder(cur)} onPay={ref=>pay(cur,ref)} advance={()=>advance(cur.id)}/>
  if(view==='checkout'&&lines.length)return <Checkout mode={mode} setMode={setMode} lines={lines} sub={sub} open={canOrder} openNow={openNow} now={serverNow()} onHome={home} onBack={()=>setView('menu')} onSend={place}/>

  const term=q.trim()
  const norm=s=>s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و')
  const found=term?items.filter(i=>norm(i.name+' '+i.desc).includes(norm(term))):[]
  const card=i=>{const out=i.soldOut,dis=out||!canOrder
    return <article key={i.id} className={'item'+(out?' out':'')}>
      <div className="pic" aria-hidden><Photo item={i}/>
        {i.popular&&!out&&<span className="tag">🔥 الأكثر طلبا</span>}{out&&<span className="soldtag">نفد</span>}</div>
      <div className="info"><h3>{i.name}</h3><p>{i.desc}</p>
        <div className="row"><b>{fmt(i.price)}</b>
          {cart[keyOf(i.id)]&&!i.options?.length?<Stepper q={cart[keyOf(i.id)]} add={d=>add(keyOf(i.id),d)}/>
            :<button className="add" disabled={dis} onClick={()=>addItem(i)}>{out?'نفد':canOrder?(i.options?.length?'اختار':'أضف'):'مقفول'}</button>}
        </div></div></article>}

  return <>
    <Header count={count} onCart={()=>setSheet(true)} onOrder={()=>go(categories[0].id)} onHome={home}/>
    {loadErr&&<div className="closed" role="alert">المنيو ما اتحدّث من قاعدة البيانات. {loadErr}</div>}
    {!openNow&&<div className="closed" role="status">{canOrder?<><span>المطعم مقفول الآن. نفتح يوميا الساعة </span>{hour12(S.openHour)}. <span>ممكن تطلب هسي لوقت لاحق.</span></>:<span>المطعم مقفول مؤقتا.</span>}</div>}
    {last&&<div className="lastorder"><div><b>طلبك الأخير #{last.id.toLocaleString('en-US',{useGrouping:false})}</b><small>{(last.pickup?PSTEPS:STEPS)[last.status]}</small></div>
      <div><button className="ghost sm" onClick={()=>{setOrder(last);setView('status')}}>تابع</button><button className="ghost sm" onClick={()=>reorder(last)}>اطلب تاني</button></div></div>}
    {deal&&<Deal item={deal} fmt={fmt} action={canOrder?'أضف للسلة':'مقفول'} disabled={!canOrder} onClick={()=>addItem(deal)}/>}
    <div className="searchbar"><input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="فتّش على وجبة…" aria-label="بحث"/></div>
    <div className="suggest">{(term?found:items.filter(i=>i.popular)).slice(0,5).map(i=><button key={i.id} onClick={()=>setQ(i.name)}>{i.imgs[0]&&<img src={i.imgs[0]} alt=""/>}{i.name}</button>)}</div>
    {!term&&<nav className="tabs">{categories.map(c=><button key={c.id} className={cat===c.id?'on':''} onClick={()=>go(c.id)}>{c.name}</button>)}</nav>}
    <main>
      {term?<section className="cat"><h2>نتائج البحث</h2>
        {found.length?<div className="grid">{found.map(card)}</div>:<div className="empty"><span>🔎</span><p>ما لقينا “{term}” في المنيو.</p><button className="ghost" onClick={()=>setQ('')}>رجوع للمنيو</button></div>}</section>
      :categories.map(c=><section key={c.id} id={'c-'+c.id} className="cat"><h2>{c.name}</h2>
        <div className="grid">{items.filter(i=>i.cat===c.id).map(card)}</div></section>)}
    </main>
    <footer className="foot">{S.name} · للاستفسار {S.phone}</footer>
    <a className="wa" href={`https://wa.me/${S.whatsapp}?text=${encodeURIComponent('السلام عليكم، عندي استفسار')}`} target="_blank" rel="noreferrer" aria-label="واتساب">واتساب</a>
    <button className={'bar'+(count?'':' idle')} onClick={()=>setSheet(true)}><span>{count?`السلة (${count.toLocaleString('en-US')})`:'السلة فاضية'}</span>{count>0&&<b>{fmt(sub)}</b>}</button>
    {sheet&&<div className="veil" onClick={()=>setSheet(false)}><div className="sheet" onClick={e=>e.stopPropagation()}>
      <div className="cart-head"><h2>سلتك</h2><button onClick={()=>setSheet(false)} aria-label="إغلاق">✕</button></div>
      {!count?<div className="empty"><span>🛒</span><p>سلتك فاضية. اختار وجبتك وضيفها.</p><button className="cta" onClick={()=>setSheet(false)}>تصفّح المنيو</button></div>:<>
        {lines.map(l=><div key={l.key} className="lw"><div className="line">{(()=>{const src=items.find(i=>i.id===l.id)?.imgs[0];return src?<img className="thumb" src={src} alt=""/>:<span className="thumb">🍽️</span>})()}<span>{l.name}</span><Stepper q={l.q} add={d=>add(l.key,d)}/><b>{fmt(l.q*l.price)}</b></div>
          <div className="chips">{chipsFor(l).map(c=><button type="button" key={c} className={(notes[l.key]||'').split('، ').includes(c)?'on':''} onClick={()=>toggleNote(l.key,c)}>{c}</button>)}</div>
          <input className="note" value={notes[l.key]||''} onChange={e=>setNotes({...notes,[l.key]:e.target.value})} placeholder="أو اكتب ملاحظتك هنا" maxLength={80}/></div>)}
        {(()=>{const w=items.find(i=>i.name===WATER);return w&&!w.soldOut&&!lines.some(l=>l.id===w.id)&&<button type="button" className="upsell" onClick={()=>add(keyOf(w.id))}>{w.imgs[0]&&<img src={w.imgs[0]} alt=""/>}<span>تضيف موية معاك؟<small>{fmt(w.price)}</small></span><b>+ أضف</b></button>})()}
        <div className="sum"><span>الطلبات</span><b>{fmt(sub)}</b></div>
        <div className="sum"><span>التوصيل</span><b>{mode==='pickup'?'استلام من المطعم':'حسب موقعك'}</b></div>
        <div className="sum tot"><span>الإجمالي بدون التوصيل</span><b>{fmt(sub)}</b></div>
        <button className="cta" disabled={!canOrder} onClick={()=>{setSheet(false);setView('checkout')}}>{canOrder?'إتمام الطلب':'المطعم مقفول الآن'}</button></>}
    </div></div>}
    {tabs}
    {picker}
  </>
}

function Picker({item,fmt,onAdd,onClose}){
  const sizes=item.options.filter(o=>o.size),extras=item.options.filter(o=>!o.size)
  const [size,setSize]=useState(sizes[0]?.name),[on,setOn]=useState([])
  const chosen=[...(size?[size]:[]),...on],total=item.price+item.options.filter(o=>chosen.includes(o.name)).reduce((a,o)=>a+Number(o.price),0)
  const row=(o,input)=><label key={o.name} className="opt">{input}<span>{o.name}</span>{Number(o.price)>0&&<b>+{fmt(Number(o.price))}</b>}</label>
  return <div className="veil" onClick={onClose}><div className="sheet" onClick={e=>e.stopPropagation()}>
    <h2>{item.name}</h2>
    {sizes.map(o=>row(o,<input type="radio" name="size" checked={size===o.name} onChange={()=>setSize(o.name)}/>))}
    {extras.map(o=>row(o,<input type="checkbox" checked={on.includes(o.name)} onChange={e=>setOn(e.target.checked?[...on,o.name]:on.filter(x=>x!==o.name))}/>))}
    <button className="cta" onClick={()=>onAdd(chosen)}>أضف للسلة · {fmt(total)}</button>
  </div></div>
}

function Stepper({q,add}){return <div className="step"><button onClick={()=>add(1)} aria-label="زيادة">+</button><span>{q.toLocaleString('en-US')}</span><button onClick={()=>add(-1)} aria-label="نقصان">−</button></div>}

function Checkout({mode,setMode,lines,sub,open,openNow,now,onBack,onSend,onHome}){
  const pickup=mode==='pickup', en=useLang()==='en'
  const [later,setLater]=useState(false),[slot,setSlot]=useState(0),[payment,setPayment]=useState('cash')
  const sched=later||!openNow, times=slots(now)
  // لو الوقت المختار فات، نخلي الزبون يختار تاني بدل ما نغيره من نفسنا
  const at=!sched?null:!slot?times[0]:times.includes(slot)?slot:null
  const bankak=!!S.bankak.account
  const saved=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}})()
  const [f,setF]=useState({name:saved?.name||'',phone:latin(saved?.phone||''),addr:saved?.addr||'',note:''})
  const [loc,setLoc]=useState(null),[busy,setBusy]=useState(false),[err,setErr]=useState('')
  const set=k=>e=>setF({...f,[k]:e.target.value})
  const [points,setPoints]=useState(null), phone=f.phone.replace(/\s/g,'')
  const okPhone=/^\+?\d{9,14}$/.test(phone), [left,setLeft]=useState(false)
  // رقم سوداني مكتوب بدون الصفر (9 خانات) نضيف ليه الصفر قبل الإرسال
  const fullPhone=/^[19]\d{8}$/.test(phone)?'0'+phone:phone
  useEffect(()=>{setPoints(null);if(!/^\+?\d{9,14}$/.test(phone))return;let alive=true
    const t=setTimeout(()=>loyalty(phone).then(n=>alive&&setPoints(n)).catch(()=>{}),600);return()=>{alive=false;clearTimeout(t)}},[phone])
  const fee=pickup?{ok:true,fee:0}:loc?calcFee(loc):null, feeOk=fee?.ok, total=sub+(feeOk?fee.fee:0)
  const ok=!busy&&open&&(!sched||at)&&f.name.trim()&&okPhone&&feeOk
  const send=async()=>{try{localStorage.setItem(KEY,JSON.stringify({name:f.name,phone:f.phone,addr:f.addr}))}catch{}
    setBusy(true);setErr('')
    try{await onSend({id:Math.floor(1000+Math.random()*9000),...f,phone:fullPhone,pickup,loc:pickup?null:loc,fee:fee.fee,total,payment:bankak?payment:'cash',scheduled:at})}
    catch(e){console.error(e);setErr(ERR[e.message]||'ما قدرنا نرسل الطلب. '+why(e));setBusy(false)}}
  return <><Header onOrder={onBack} onHome={onHome}/><div className="page">
    <button className="back" onClick={onBack}>رجوع للمنيو</button>
    <h1 className="ph">إتمام الطلب</h1>
    <div className="box"><h2>بياناتك</h2>
      <label>الاسم<input value={f.name} onChange={set('name')} autoComplete="name"/></label>
      <label>رقم الهاتف<input value={f.phone} onChange={e=>setF({...f,phone:latin(e.target.value)})} onBlur={()=>setLeft(true)} inputMode="tel" dir="ltr" placeholder="09XXXXXXXX" autoComplete="tel"/></label>
      {left&&phone&&!okPhone&&<p className="feebox bad">رقم الهاتف غير صحيح. مثال: 0912345678</p>}
      {points>0&&<p className="hint ok">🎁 عندك {points.toLocaleString('en-US')} {points>10||points<3?'طلب':'طلبات'}. كل {REWARD_EVERY.toLocaleString('en-US')} طلبات ليك هدية.</p>}
      {saved&&<p className="hint ok">رجّعنا بياناتك من المرة الفاتت.</p>}</div>
    <div className="modepick">{[['delivery','🛵 توصيل'],['pickup','🛍️ استلام']].map(([k,n])=><button key={k} className={mode===k?'on':''} onClick={()=>{if(k!==mode){setMode(k);setLoc(null)}}}>{n}</button>)}</div>
    <div className="box">{pickup?<><h2>استلام من المطعم</h2><p>{S.address}</p><p>جاهز خلال {eta()} تقريباً.</p></>:<><h2>موقع التوصيل</h2>{S.delivery.method==='distance'&&<p>رسوم التوصيل {fmt(S.delivery.perKm)} لكل كيلو.</p>}
      <MapPin onChange={setLoc}/>
      {!pickup&&loc&&(feeOk?<p className="feebox ok">✓ نوصّل لموقعك. رسوم التوصيل <b>{fmt(fee.fee)}</b>{fee.km!=null&&<> ({fee.km.toLocaleString('en-US',{maximumFractionDigits:1})} كم)</>}{fee.zone&&<> · {fee.zone}</>}<br/>الوقت التقريبي: {eta(fee.km)}</p>
        :<p className="feebox bad">نعتذر، ما بنوصّل للمكان ده. حرّك الدبوس لمكان داخل منطقة التوصيل (الدائرة على الخريطة).</p>)}
      <label>وصف المكان (اختياري)<textarea rows="2" value={f.addr} onChange={set('addr')} placeholder="مثال: الكدرو، جنب المحطة، بيت أخضر"/></label></>}
      <label>ملاحظات للطلب (اختياري)<input value={f.note} onChange={set('note')}/></label></div>
    <div className="box"><h2>وقت الطلب</h2>
      <div className="modepick"><button className={sched?'':'on'} disabled={!openNow} onClick={()=>setLater(false)}>هسي</button><button className={sched?'on':''} onClick={()=>setLater(true)}>وقت لاحق</button></div>
      {sched&&<select className="whenpick" aria-label="وقت الطلب" value={at??''} onChange={e=>setSlot(+e.target.value)}>
        {!at&&<option value="">{en?'Pick a time':'اختار الوقت'}</option>}{times.map(t=><option key={t} value={t}>{whenLabel(t,en,now)}</option>)}</select>}</div>
    {bankak&&<div className="box"><h2>طريقة الدفع</h2>
      <div className="modepick">{[['cash','💵 كاش'],['bankak','📱 بنكك']].map(([k,n])=><button key={k} className={payment===k?'on':''} onClick={()=>setPayment(k)}>{n}</button>)}</div>
      {payment==='bankak'&&<p className="hint">أرسل الطلب أول، وبعدها حنديك رقم الحساب ورقم الطلب عشان تحوّل.</p>}</div>}
    <div className="box"><h2>طلبك</h2>
      {lines.map(l=><div key={l.key} className="sum"><span>{l.q.toLocaleString('en-US')} × {l.name}{l.note&&<small className="ln"> ({l.note})</small>}</span><b>{fmt(l.q*l.price)}</b></div>)}
      {!pickup&&<div className="sum"><span>التوصيل</span><b>{feeOk?fmt(fee.fee):'بعد تحديد موقعك'}</b></div>}
      <div className="sum tot"><span>{bankak&&payment==='bankak'?'الإجمالي':'الإجمالي عند الاستلام'}</span><b>{fmt(total)}</b></div></div>
    <button className="cta" disabled={!ok} onClick={send}>{busy?'جاري الإرسال…':open?'أرسل الطلب':'المطعم مقفول الآن'}</button>
    {err&&<p className="feebox bad">{err}</p>}
    {open&&!ok&&!busy&&<p className="hint c">{pickup?'اكتب اسمك ورقمك.':'اكتب اسمك ورقمك وحدّد موقعك على الخريطة.'}</p>}
  </div></>
}

function Status({o,onHome,onMenu,onReorder,onPay,advance}){
  const en=useLang()==='en', bk=o.payment==='bankak'
  const note=o.scheduled&&o.status===0?'طلبك محجوز. حنجهزه في وقته.':bk&&!o.pickup&&o.status===2?'المندوب خرج بطلبك.':(o.pickup?PNOTE:NOTE)[o.status]
  const t=new Date(o.at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
  const st=i=>(i<o.status||o.status===3)?'done':i===o.status?'now':''
  return <><Header onOrder={onMenu} onHome={onHome}/><div className="page">
    <h1 className="ph">طلب رقم {o.id.toLocaleString('en-US',{useGrouping:false})}</h1>
    {o.cancelled?<p className="feebox bad">تم إلغاء الطلب. كلّمنا في واتساب لو في استفسار.</p>:<p className="stnote">{note}</p>}
    {o.scheduled&&!o.cancelled&&o.status<3&&<p className="feebox ok"><span>⏰ طلبك محجوز لوقت</span> <b>{whenLabel(o.scheduled,en)}</b></p>}
    {bk&&!o.cancelled&&<PayBox o={o} onPay={onPay}/>}
    <ol className="steps">{(o.pickup?PSTEPS:STEPS).map((s,i)=><li key={i} className={st(i)}><i>{st(i)==='done'?'✓':(i+1).toLocaleString('en-US')}</i><span>{s}{i===0&&<small> · {t}</small>}</span></li>)}</ol>
    {o.status===3&&!o.cancelled&&(!online||o.token)&&<Rate o={o} done={online?o.rated:demoRatings().some(r=>r.order_id===o.id)}/>}
    <div className="box"><h2>طلبك</h2>
      {o.items.map((l,k)=>{const it=items.find(x=>x.id===l.id),nm=l.name||it?.name,pr=l.price??it?.price;return nm&&<div key={k} className="sum"><span>{l.q.toLocaleString('en-US')} × {nm}{l.note&&<small className="ln"> ({l.note})</small>}</span><b>{fmt(l.q*pr)}</b></div>})}
      {!o.pickup&&<div className="sum"><span>التوصيل</span><b>{fmt(o.fee??S.deliveryFee)}</b></div>}
      <div className="sum tot"><span>الإجمالي {bk?'(بنكك)':o.pickup?'(كاش عند الاستلام)':'(كاش للمندوب)'}</span><b>{fmt(o.total)}</b></div></div>
    <a className="cta wa2" href={`https://wa.me/${S.whatsapp}?text=${encodeURIComponent('بخصوص طلبي رقم '+o.id)}`} target="_blank" rel="noreferrer">كلّم المطعم في واتساب</a>
    <button className="cta" onClick={onReorder}>اطلب تاني نفس الطلب</button>
    <button className="ghost" style={{marginTop:10}} onClick={onMenu}>رجوع للمنيو</button>
    {S.demo&&!online&&o.status<3&&<button className="demo" onClick={advance}>للعرض فقط: تقدّم الحالة ←</button>}
  </div></>}


function PayBox({o,onPay}){
  const [ref,setRef]=useState(''),[edit,setEdit]=useState(false),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[copied,setCopied]=useState(false)
  if(o.paid)return <p className="feebox ok">✓ تم تأكيد التحويل. طلبك مدفوع.</p>
  if(o.ref&&!edit)return <div className="box paybox"><h2>استلمنا رقم العملية</h2><p className="refno"><bdi>{o.ref}</bdi></p><p>الكاشير بيتأكد منه في كشف الحساب قبل التحضير.</p>
    <button className="ghost" onClick={()=>{setRef(o.ref);setEdit(true)}}>عدّل الرقم</button></div>
  const send=async e=>{e.preventDefault();setBusy(true);setErr('')
    try{await onPay(ref.trim());setEdit(false)}catch(x){setErr(ERR[x.message]||'ما قدرنا نرسل الرقم. '+why(x))}
    setBusy(false)}
  const copy=()=>navigator.clipboard?.writeText(S.bankak.account).then(()=>setCopied(true)).catch(()=>{})
  return <form className="box paybox" onSubmit={send}><h2>ادفع ببنكك</h2>
    <div className="sum"><span>المبلغ</span><b>{fmt(o.total)}</b></div>
    <div className="sum"><span>رقم الحساب</span><b><bdi>{S.bankak.account}</bdi></b></div>
    <div className="sum"><span>باسم</span><b>{S.bankak.name}</b></div>
    <button type="button" className="ghost" onClick={copy}>{copied?'تم النسخ':'انسخ رقم الحساب'}</button>
    <p className="paynote"><span>اكتب رقم الطلب في تعليق التحويل</span> <b>{o.id}</b></p>
    <label>رقم العملية<input value={ref} onChange={e=>setRef(e.target.value)} dir="ltr" maxLength={40} autoComplete="off" required/></label>
    <button className="cta" disabled={busy}>أرسل رقم العملية</button>
    {err&&<p className="feebox bad" role="alert">{err}</p>}
  </form>
}
