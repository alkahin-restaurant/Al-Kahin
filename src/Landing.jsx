import {settings as S} from './settings'
import {items} from './menu'
import {Header} from './App'
import Photo from './Photo'
import Deal from './Deal'
import {useState,useEffect} from 'react'
import {online,publicReviews} from './api'
const fmt=n=>n.toLocaleString('ar-EG')+' '+S.currency
export default function Landing({go}){
  const feat=S.featured.map(id=>items.find(i=>i.id===id)).filter(Boolean)
  const tint=['soft','pink','mint']
  const [rv,setRv]=useState(null)
  useEffect(()=>{publicReviews().then(setRv).catch(()=>{})},[])
  // الآراء التجريبية ما بتظهر أبدا لما الموقع يكون مربوط بالقاعدة
  const reviews=rv?.comments.length?rv.comments.map(c=>({text:c.text,name:'★'.repeat(c.stars)})):online?[]:S.reviews
  const deal=items.find(i=>i.deal&&!i.soldOut)
  return <>
    <Header onOrder={()=>go('menu')} onHome={()=>window.scrollTo({top:0,behavior:'smooth'})}/>
    <section className="lhero">
      {S.heroVideo?<video className="hbg" src={S.heroVideo} poster={S.heroPoster||undefined} autoPlay muted loop playsInline preload="auto"/>
        :<div className="hbg fallback" aria-hidden>{['🌯','🍗','🍢','🥙','🍋','🥘','🌯','🍲'].map((e,k)=><span key={k} style={{'--i':k}}>{e}</span>)}</div>}
      <div className="shade"/>
      <div className="bigmark"><span className="logo xl"><img src={S.logo} alt=""/></span><b>{S.name}</b></div>
      <h1>{S.heroTitle}</h1><p>{S.heroSub}</p>
      <div className="modes">
        <button className="modebtn" onClick={()=>go('menu','pickup')}><span>🛍️</span>استلام<small>من المطعم</small></button>
        <button className="modebtn go" onClick={()=>go('menu','delivery')}><span>🛵</span>توصيل<small>اطلب الآن</small></button>
      </div>
      <div className="cue" aria-hidden>↓</div>
    </section>
    {deal&&<Deal item={deal} fmt={fmt} action="اطلب العرض" onClick={()=>go('menu')}/>}
    <section className="crave">
      <h2 className="outline">جوعان؟</h2><p className="sub">جيت المكان الصحيح</p>
      <div className="hscroll">{feat.map((i,k)=><button key={i.id} className={'fcard '+tint[k%3]} onClick={()=>go('menu')}>
        <span className="fbg"><Photo item={i}/></span><span className="ftxt"><h3>{i.name}</h3><p>{i.desc}</p><b>{fmt(i.price)}</b></span></button>)}</div>
    </section>
    <section className="mintband">
      <div className="mtxt">
        <h2 className="bold">الأكل الحلو<br/>ما بيستنّى</h2>
        <p>اطلب من الموقع مباشرة، بدون تحميل أي تطبيق وبدون حساب.</p>
        <button className="cta wide" onClick={()=>go('menu')}>اطلب الآن</button>
      </div>
      <div className="phone" aria-hidden><i/>
        <b className="ph1">{S.name}</b>
        {items.slice(0,3).map(i=><div key={i.id} className="mrow"><span className="mp"><Photo item={i}/></span><div><strong>{i.name}</strong><em>{fmt(i.price)}</em></div><u>+</u></div>)}
        <div className="mbar">السلة · {fmt((items[0]?.price||0)+(items[1]?.price||0))}</div>
      </div>
    </section>
    <section className="brandband">
      <h2 className="outline white">كيف نوصل ليك؟</h2>
      <ol><li><b>اختار</b> وجبتك من المنيو وضيفها للسلة.</li><li><b>حدّد</b> موقعك واكتب اسمك ورقمك.</li><li><b>استلم</b> طلبك عند الباب وادفع للمندوب كاش.</li></ol>
    </section>
    {(reviews.length>0||rv?.count>0)&&<section className="revs">
      <h2 className="outline">ناسنا مبسوطين</h2>
      <p className="sub">{rv?.count>0?`⭐ ${Number(rv.avg).toLocaleString('ar-EG',{maximumFractionDigits:1})} من ${rv.count.toLocaleString('ar-EG')} تقييم`:'الناس بتحب أكلنا'}</p>
      <div className="hscroll">{reviews.map((r,k)=><figure key={k} className="rev"><span className="q">”</span><blockquote>{r.text}</blockquote><figcaption>{r.name}</figcaption></figure>)}</div>
    </section>}
    <section className="find">
      <h2 className="outline">تلقانا وين؟</h2>
      <div className="mapcard" aria-hidden><svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice"><g stroke="#d9cfc4" fill="none" stroke-width="6"><path d="M0 110L400 60M120 0L180 160M260 0L230 160M0 40L400 130"/></g><g stroke="#e8e0d6" fill="none" stroke-width="3"><path d="M0 80L400 20M60 0L90 160M330 0L350 160"/></g><circle cx="205" cy="82" r="26" fill="#8b1e3f22"/><path d="M205 62a14 14 0 0 1 14 14c0 11-14 28-14 28s-14-17-14-28a14 14 0 0 1 14-14z" fill="#8b1e3f"/><circle cx="205" cy="76" r="5" fill="#fff"/></svg><span>{S.name}</span></div>
      <div className="facts"><div><b>العنوان</b><p>{S.address}</p></div><div><b>مواعيد العمل</b><p>{S.hours}</p></div><div><b>اتصل بينا</b><p dir="ltr">{S.phone}</p></div></div>
    </section>
    <section className="insta">
      <h2 className="outline">{S.instagram}</h2><p className="sub">انضم لمجتمعنا</p>
      <div className="igrid">{items.filter(i=>i.imgs.length).slice(0,6).map((i,k)=><div key={i.id} className={'ig t'+(k%3)}><Photo item={i}/></div>)}</div>
    </section>
    <footer className="lfoot"><span>© {S.name} ٢٠٢٦. جميع الحقوق محفوظة.</span><span dir="ltr">{S.phone}</span></footer>
  </>
}
