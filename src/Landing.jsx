import {settings as S} from './settings'
import {items} from './menu'
import {Header} from './App'
import Photo from './Photo'
import Deal from './Deal'
import {useState,useEffect} from 'react'
import {online,publicReviews} from './api'
const fmt=n=>n.toLocaleString('ar-EG')+' '+S.currency

export default function Landing({go}){
  const feat=S.featured.map(id=>items.find(i=>i.id===id)).filter(Boolean).slice(0,6)
  const [rv,setRv]=useState(null)
  useEffect(()=>{publicReviews().then(setRv).catch(()=>{})},[])
  const reviews=rv?.comments.length?rv.comments.map(c=>({text:c.text,name:'★'.repeat(c.stars)})):online?[]:S.reviews
  const deal=items.find(i=>i.deal&&!i.soldOut)
  const heroItem=items.find(i=>i.id===1)||feat[0]
  return <>
    <Header onOrder={()=>go('menu')} onHome={()=>window.scrollTo({top:0,behavior:'smooth'})}/>
    <main className="home-redesign">
      <section className="lhero redesign-hero">
        {S.heroVideo?<video className="hbg" src={S.heroVideo} poster={S.heroPoster||undefined} autoPlay muted loop playsInline preload="metadata"/>:<div className="hero-food-fallback"><Photo item={heroItem}/></div>}
        <div className="hero-shade"/>
        <div className="hero-copy">
          <span className="eyebrow"><i/> {S.tagline}</span>
          <h1>المزاج الحلو<br/><em>يبدأ من هنا.</em></h1>
          <p>وجبتك المفضلة، محضّرة بحب وطعم يخليك ترجع تاني.</p>
          <div className="hero-actions">
            <button className="hero-primary" onClick={()=>go('menu')}>استكشف المنيو <span>←</span></button>
            <button className="hero-secondary" onClick={()=>go('menu','pickup')}>استلام من المطعم</button>
          </div>
          <div className="hero-footnote"><span>طازج • شهي • على مزاجك</span><b>الكاهن</b></div>
        </div>
        <div className="hero-stamp"><span>طعم</span><b>يُحكى</b><small>AL KAHIN</small></div>
      </section>

      {deal&&<div className="redesign-deal"><Deal item={deal} fmt={fmt} action="اطلب العرض" onClick={()=>go('menu')}/></div>}

      <section className="signature-section">
        <div className="section-heading">
          <div><span className="section-kicker">اختياراتنا ليك</span><h2>أطباق <em>تفتح النفس</em></h2></div>
          <button className="text-link" onClick={()=>go('menu')}>كل المنيو <span>←</span></button>
        </div>
        <div className="signature-grid">
          {feat.slice(0,3).map((i,k)=><button key={i.id} className={'signature-card card-'+k} onClick={()=>go('menu')}>
            <div className="signature-photo"><Photo item={i}/><span className="dish-number">0{k+1}</span></div>
            <div className="signature-info"><div><h3>{i.name}</h3><p>{i.desc}</p></div><b>{fmt(i.price)}</b></div>
            <span className="signature-arrow">↗</span>
          </button>)}
        </div>
        <button className="mobile-menu-link" onClick={()=>go('menu')}>شوف كل الأصناف <span>←</span></button>
      </section>

      <section className="experience-band">
        <div className="experience-image"><Photo item={feat[3]||heroItem}/><span className="image-label">MADE WITH FLAVOUR</span></div>
        <div className="experience-copy"><span className="section-kicker">حكايتنا في كل لقمة</span><h2>ما بنقدّم أكل وبس،<br/><em>بنقدّم مزاج.</em></h2><p>من أول اختيارك لحد ما طلبك يصل ليك، هدفنا نخلي التجربة بسيطة والطعم حاضر في بالك.</p><button className="dark-cta" onClick={()=>go('menu')}>اختار وجبتك <span>←</span></button></div>
      </section>

      <section className="how-section">
        <div className="section-heading centered"><div><span className="section-kicker">سهلة وبسيطة</span><h2>طلبك في <em>3 خطوات</em></h2></div></div>
        <div className="how-grid">
          <article><span className="how-no">01</span><div className="how-icon">☷</div><h3>اختار وجبتك</h3><p>تصفّح المنيو واختار الحاجة البتعجبك.</p></article>
          <article><span className="how-no">02</span><div className="how-icon">⌖</div><h3>حدد طريقة الاستلام</h3><p>توصيل لحد بابك أو استلام من المطعم.</p></article>
          <article><span className="how-no">03</span><div className="how-icon">♡</div><h3>استمتع بالطعم</h3><p>استلم طلبك وادفع بكل سهولة عند الاستلام.</p></article>
        </div>
      </section>

      {(reviews.length>0||rv?.count>0)&&<section className="reviews-redesign"><div className="section-heading"><div><span className="section-kicker">كلام الناس</span><h2>تجارب <em>بتفرّحنا</em></h2></div>{rv?.count>0&&<span className="rating-pill">★ {Number(rv.avg).toLocaleString('ar-EG',{maximumFractionDigits:1})} / 5</span>}</div><div className="review-grid">{reviews.slice(0,3).map((r,k)=><figure key={k}><span className="review-stars">★★★★★</span><blockquote>“{r.text}”</blockquote><figcaption>{r.name}</figcaption></figure>)}</div></section>}

      <section className="visit-section"><div className="visit-copy"><span className="section-kicker">مستنيين زيارتك</span><h2>تعالينا أو<br/><em>نجيك لحدك.</em></h2><p>{S.address}</p><div className="visit-details"><div><small>مواعيدنا</small><b>{S.hours}</b></div><div><small>للتواصل</small><b dir="ltr">{S.phone}</b></div></div><button className="dark-cta" onClick={()=>go('menu')}>اطلب هسي <span>←</span></button></div><div className="visit-art"><div className="visit-circle"><span>AL</span><b>الكاهن</b><small>GOOD FOOD · GOOD MOOD</small></div><span className="visit-scribble">بالهناء ✳</span></div></section>
      <footer className="lfoot redesign-footer"><b>الكاهن.</b><span>© {S.name} ٢٠٢٦ · الطعم اللي بيعرف مزاجك</span><span dir="ltr">{S.phone}</span></footer>
    </main>
  </>
}
