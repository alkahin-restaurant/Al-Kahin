import { useEffect, useMemo, useState } from 'react'
import { settings as S } from './settings'
import { items } from './menu'
import Photo from './Photo'
import Deal from './Deal'
import { online, publicReviews } from './api'
import './editorial.css'

const fmt = n => n.toLocaleString('ar-EG') + ' ' + S.currency

export default function Landing({ go }) {
  const [lang, setLang] = useState('ar')
  const [rv, setRv] = useState(null)
  const [active, setActive] = useState('home')
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => { publicReviews().then(setRv).catch(() => {}) }, [])
  useEffect(() => {
    const nodes = document.querySelectorAll('.kahin-editorial [data-reveal]')
    if (!('IntersectionObserver' in window)) { nodes.forEach(n => n.classList.add('is-visible')); return }
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target) } }), { threshold: .12 })
    nodes.forEach(n => io.observe(n))
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const sections = ['home', 'favourites', 'story', 'visit']
    const onScroll = () => {
      let current = 'home'
      sections.forEach(id => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 180) current = id })
      setActive(current)
    }
    window.addEventListener('scroll', onScroll, { passive: true }); return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const en = lang === 'en'
  const featured = useMemo(() => S.featured.map(id => items.find(i => i.id === id)).filter(Boolean).slice(0, 4), [])
  const heroItem = items.find(i => i.id === 1) || featured[0]
  const deal = items.find(i => i.deal && !i.soldOut)
  const reviews = rv?.comments.length ? rv.comments.map(c => ({ text: c.text, name: '★'.repeat(c.stars) })) : online ? [] : S.reviews
  const t = en ? {
    order:'ORDER NOW', menu:'EXPLORE MENU', pickup:'PICK UP', label:'KHARTOUM, MADE WITH ATTITUDE', line1:'GOOD FOOD.', line2:'NO QUIET FLAVOUR.', desc:'Fresh off the kitchen. Big on character. Made for the cravings you remember.', scroll:'SCROLL TO EXPLORE', signature:'THE HOUSE FAVOURITES', dishes:'NOT JUST', dishes2:'ANOTHER MEAL.', all:'SEE THE FULL MENU', story:'OUR FOOD PHILOSOPHY', storyTitle:'WE DON’T DO', storyTitle2:'ORDINARY.', storyText:'Big flavour, honest ingredients and food that brings people together. That’s the whole idea.', steps:'THE EASY PART', stepsTitle:'PICK IT.', stepsSub:'LOVE IT.', s1:'Find your favourite', s1d:'A little scroll. A lot of flavour.', s2:'Choose pickup or delivery', s2d:'Your call. We’ll make it fresh.', s3:'Enjoy every bite', s3d:'Good food has a way of making a day.', voices:'REAL WORDS, REAL LOVE', visit:'COME HUNGRY.', visit2:'LEAVE LOUD.', hours:'OPENING HOURS', contact:'CALL THE CREW', footer:'GOOD FOOD. GOOD MOOD. NO APOLOGIES.', browse:'BROWSE THE MENU', popular:'THE GOOD STUFF', close:'CLOSE'
  } : {
    order:'اطلب الآن', menu:'استكشف المنيو', pickup:'استلام من المطعم', label:'الخرطوم · أكل بمزاج مختلف', line1:'أكل صاح.', line2:'وطعم ما بسكت.', desc:'طازج من المطبخ. مليان شخصية. معمول للّقمة البتتذكرها.', scroll:'انزل واكتشف', signature:'اختيارات الكاهن', dishes:'ما مجرد', dishes2:'وجبة وخلاص.', all:'شوف المنيو كامل', story:'فلسفتنا في الأكل', storyTitle:'ما بنعمل', storyTitle2:'أكل عادي.', storyText:'نكهة قوية، مكونات واضحة، وأكل بيلمّ الناس. دي الفكرة كلها.', steps:'الطلب الساهل', stepsTitle:'اختارها.', stepsSub:'واستمتع بيها.', s1:'لقى وجبتك المفضلة', s1d:'لفة بسيطة، ونكهة كتيرة.', s2:'حدد توصيل أو استلام', s2d:'إنت اختار، ونحن نجهزها طازجة.', s3:'استمتع بكل لقمة', s3d:'الأكل الصاح بغيّر يومك.', voices:'الناس قالت شنو؟', visit:'تعال جعان.', visit2:'أمشي مبسوط.', hours:'مواعيدنا', contact:'اتصل بينا', footer:'طعم صاح. مزاج رايق. بدون اعتذار.', browse:'تصفح المنيو', popular:'الحاجة السمحة', close:'إغلاق'
  }
  const jump = id => { setMenuOpen(false); document.getElementById(id)?.scrollIntoView({ behavior:'smooth', block:'start' }) }
  return <div className="kahin-editorial v3" dir={en ? 'ltr' : 'rtl'}>
    <div className="ed-topline"><span>✳ AL KAHIN / FOOD WITH ATTITUDE</span><span>{en ? 'FRESH DAILY · KHARTOUM' : 'طازج كل يوم · الخرطوم'}</span></div>
    <header className="ed-nav">
      <button className="ed-brand" onClick={() => jump('home')} aria-label="Al Kahin home"><span className="ed-mark">K.</span><span><b>AL KAHIN</b><small>FOOD WITH ATTITUDE</small></span></button>
      <nav className="ed-nav-links"><button className={active==='home'?'active':''} onClick={() => jump('home')}>{en?'HOME':'الرئيسية'}</button><button className={active==='favourites'?'active':''} onClick={() => jump('favourites')}>{en?'FAVOURITES':'اختياراتنا'}</button><button className={active==='story'?'active':''} onClick={() => jump('story')}>{en?'OUR STORY':'حكايتنا'}</button><button onClick={() => go('menu')}>{t.menu}</button></nav>
      <div className="ed-nav-actions"><button className="ed-lang" onClick={() => setLang(en?'ar':'en')}>{en?'عربي':'EN'}</button><button className="ed-order" onClick={() => go('menu')}>{t.order}<span>↗</span></button><button className="ed-menu-toggle" onClick={() => setMenuOpen(v=>!v)} aria-label="Toggle navigation">{menuOpen?'×':'☰'}</button></div>
    </header>
    {menuOpen && <div className="ed-mobile-menu"><button onClick={()=>jump('home')}>{en?'HOME':'الرئيسية'}</button><button onClick={()=>jump('favourites')}>{t.signature}</button><button onClick={()=>jump('story')}>{en?'OUR STORY':'حكايتنا'}</button><button onClick={()=>go('menu')}>{t.menu} ↗</button></div>}
    <main>
      <section className="ed-hero v3-hero" id="home">
        <div className="ed-hero-image"><Photo item={heroItem}/></div><div className="ed-hero-shape" />
        <div className="ed-hero-content"><p className="ed-kicker"><i />{t.label}</p><h1>{t.line1}<br/><em>{t.line2}</em></h1><p className="ed-hero-desc">{t.desc}</p><div className="ed-hero-buttons"><button className="ed-primary" onClick={()=>go('menu')}>{t.browse}<span>↗</span></button><button className="ed-outline" onClick={()=>go('menu','pickup')}>{t.pickup}</button></div><div className="ed-hero-bottom"><span>01 — AL KAHIN</span><span>{t.scroll} ↓</span></div></div>
        <div className="ed-side-note">KHARTOUM · SUDAN · EST. 2024</div><div className="ed-sticker"><span>FRESH</span><b>NOT<br/>ORDINARY</b><small>✳ AL KAHIN ✳</small></div>
        <button className="ed-hero-edge" onClick={()=>jump('favourites')}>SCROLL TO TASTE <span>↓</span></button>
      </section>
      <div className="ed-marquee" aria-label="Al Kahin food with attitude"><div>{Array.from({length:4},(_,i)=><span key={i}>GOOD FOOD <i>✳</i> BIG FLAVOUR <i>✳</i> AL KAHIN <i>✳</i>&nbsp;</span>)}</div></div>
      {deal && <div className="ed-deal v3-deal"><span>{en?'TODAY’S CRAVING':'عرض اليوم'}</span><Deal item={deal} fmt={fmt} action={t.order} onClick={()=>go('menu')}/></div>}
      <section className="ed-featured v3-featured" id="favourites" data-reveal><div className="ed-section-top"><div><span className="ed-index">01 — {t.signature}</span><h2>{t.dishes}<br/><em>{t.dishes2}</em></h2></div><button onClick={()=>go('menu')}>{t.all} ↗</button></div>
        <div className="ed-dish-grid v3-dish-grid">{featured.map((item,i)=><button className={'ed-dish ed-dish-'+i} key={item.id} onClick={()=>go('menu')}><div className="ed-dish-image"><Photo item={item}/><span>0{i+1}</span><i>↗</i><b className="ed-dish-quick">{en?'ORDER THIS':'اطلبها'}</b></div><div className="ed-dish-meta"><div><h3>{item.name}</h3><p>{item.desc}</p></div><b>{fmt(item.price)}</b></div></button>)}</div>
        <button className="ed-mobile-all" onClick={()=>go('menu')}>{t.all} <span>↗</span></button>
      </section>
      <section className="ed-story v3-story" id="story" data-reveal><div className="ed-story-image"><Photo item={featured[2]||heroItem}/><span>MADE TO BE REMEMBERED</span><b className="ed-image-count">K / 02</b></div><div className="ed-story-copy"><span className="ed-index">02 — {t.story}</span><h2>{t.storyTitle}<br/><em>{t.storyTitle2}</em></h2><p>{t.storyText}</p><button onClick={()=>go('menu')}>{t.menu} ↗</button><b className="ed-big-number">K/01</b></div></section>
      <section className="ed-process v3-process" data-reveal><div className="ed-section-top"><div><span className="ed-index">03 — {t.steps}</span><h2>{t.stepsTitle}<br/><em>{t.stepsSub}</em></h2></div><span className="ed-process-mark">✳</span></div><div className="ed-process-grid">{[[t.s1,t.s1d,'↗'],[t.s2,t.s2d,'⌁'],[t.s3,t.s3d,'✳']].map((x,i)=><article key={i}><span>0{i+1}</span><b>{x[2]}</b><h3>{x[0]}</h3><p>{x[1]}</p></article>)}</div><button className="ed-process-cta" onClick={()=>go('menu')}>{t.order} <span>↗</span></button></section>
      {reviews.length>0&&<section className="ed-reviews v3-reviews" data-reveal><span className="ed-index">04 — {t.voices}</span><div className="ed-review-grid">{reviews.slice(0,3).map((r,i)=><figure key={i}><span>★★★★★</span><blockquote>“{r.text}”</blockquote><figcaption>{r.name}</figcaption></figure>)}</div></section>}
      <section className="ed-visit v3-visit" id="visit" data-reveal><div><span className="ed-index">05 — FIND YOUR WAY</span><h2>{t.visit}<br/><em>{t.visit2}</em></h2><p>{S.address}</p><div className="ed-visit-meta"><span><small>{t.hours}</small><b>{S.hours}</b></span><span><small>{t.contact}</small><b dir="ltr">{S.phone}</b></span></div><button onClick={()=>go('menu')}>{t.order} ↗</button></div><div className="ed-visit-art"><span>GOOD<br/>FOOD</span><b>GOOD<br/>MOOD.</b><i>✳</i></div></section>
    </main>
    <footer className="ed-footer v3-footer"><b>AL KAHIN<span>.</span></b><span>{t.footer}</span><small>© {new Date().getFullYear()} AL KAHIN</small></footer>
    <button className="ed-mobile-order" onClick={()=>go('menu')}>{t.order}<span>↗</span></button>
  </div>
}
