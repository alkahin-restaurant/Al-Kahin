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
  const reviews = rv?.comments.length ? rv.comments.map(c => ({ text: c.text, name: '★'.repeat(c.stars) })) : []
  const t = en ? {
    order:'ORDER FOOD', menu:'THE MENU', pickup:'PICKUP', label:'BAHRI, SUDAN · AL KAHIN KITCHEN', line1:'HUNGRY?', line2:'YOU KNOW WHERE.', desc:'Shawarma, grills, burgers and more. Pick what you’re craving and place your order.', scroll:'TAKE A LOOK AROUND', signature:'FROM OUR MENU', dishes:'THE ONES', dishes2:'YOU CAME FOR.', all:'VIEW THE WHOLE MENU', story:'A LITTLE ABOUT US', storyTitle:'GOOD FOOD.', storyTitle2:'NO LONG STORY.', storyText:'In the mood for shawarma, a proper grill or a burger? It’s all here. Have a look, choose your order and we’ll take it from there.', steps:'HOW TO ORDER', stepsTitle:'THREE QUICK', stepsSub:'STEPS.', s1:'Choose your food', s1d:'Shawarma, grills, burgers or something cold.', s2:'Pick how to get it', s2d:'Choose delivery or collect it yourself.', s3:'Place your order', s3d:'Check your details, confirm, and you’re set.', voices:'WHAT CUSTOMERS SAY', visit:'PASSING BY?', visit2:'COME THROUGH.', hours:'OPENING HOURS', contact:'GIVE US A CALL', footer:'PICK YOUR CRAVING. WE’LL HANDLE THE REST.', browse:'BROWSE THE MENU', popular:'ON THE MENU', close:'CLOSE'
  } : {
    order:'اطلب أكل', menu:'المنيو', pickup:'استلام من المطعم', label:'بحري، السودان · مطبخ الكاهن', line1:'جعان؟', line2:'إنت عارف المكان.', desc:'شاورما ومشاوي وبرجر وحاجات تانية. شوف البشتهيه، اختارو واطلبو.', scroll:'لفّ وشوف الحاصل', signature:'من منيو الكاهن', dishes:'الوجبات', dishes2:'البتشتهيها.', all:'شوف المنيو كامل', story:'عن الكاهن', storyTitle:'الأكل البتحبو.', storyTitle2:'من غير كلام كتير.', storyText:'نفسك في شاورما؟ ولا مشاوي؟ ولا برجر؟ الحاجات دي كلها في المنيو. اختار وجبتك وحدد طريقة الاستلام، والباقي علينا.', steps:'كيف تطلب', stepsTitle:'تلاتة خطوات', stepsSub:'وبس.', s1:'اختار وجبتك', s1d:'شاورما، مشاوي، برجر أو حاجة ساقعة.', s2:'حدد طريقة الاستلام', s2d:'توصيل لحد عندك أو استلام من المطعم.', s3:'أكد طلبك', s3d:'راجع بياناتك وأرسل الطلب. خلصنا.', voices:'قالوا عن الكاهن', visit:'قريب مننا؟', visit2:'مرّ علينا.', hours:'مواعيد العمل', contact:'اتصل بينا', footer:'اختار البشتهيه، والباقي علينا.', browse:'افتح المنيو', popular:'في المنيو', close:'إغلاق'
  }
  const itemCopy = {
    1: { enName:'Chicken shawarma', enDesc:'Chicken shawarma wrapped in saj bread, with fries, pickles and garlic sauce.' },
    2: { enName:'Agashi', enDesc:'Grilled minced-meat skewers, served with salad and house sauce.' },
    3: { enName:'Kebda', enDesc:'Liver cooked with onions and spices, Sudanese-style.' },
    4: { enName:'Beef burger', enDesc:'Grilled beef with cheddar, lettuce, tomato and onion.' },
    5: { enName:'Chicken pizza', enDesc:'Seasoned chicken, mozzarella, red onion and coriander.' },
    6: { enName:'Shami fatira', enDesc:'Oven-baked pastry filled with cheese and chicken.' },
    7: { enName:'Mint lemonade', enDesc:'Lemon and mint, served cold.' },
    8: { enName:'Mango juice', enDesc:'Mango juice.' },
    9: { enName:'Bottled water', enDesc:'Small bottle of water.' }
  }

  const jump = id => { setMenuOpen(false); document.getElementById(id)?.scrollIntoView({ behavior:'smooth', block:'start' }) }
  return <div className="kahin-editorial v3" dir={en ? 'ltr' : 'rtl'}>
    <div className="ed-topline"><span>✳ AL KAHIN / FOOD WITH ATTITUDE</span><span>{en ? 'BAHRI · SUDAN' : 'بحري · السودان'}</span></div>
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
        <div className="ed-side-note">BAHRI · SUDAN</div><div className="ed-sticker"><span>FRESH</span><b>NOT<br/>ORDINARY</b><small>✳ AL KAHIN ✳</small></div>
        <button className="ed-hero-edge" onClick={()=>jump('favourites')}>TAKE A LOOK <span>↓</span></button>
      </section>
      <div className="ed-marquee" aria-label="Al Kahin food with attitude"><div>{Array.from({length:4},(_,i)=><span key={i}>SHAWARMA <i>✳</i> GRILLS <i>✳</i> BURGERS <i>✳</i> AL KAHIN <i>✳</i>&nbsp;</span>)}</div></div>
      {deal && <div className="ed-deal v3-deal"><span>{en?'TODAY’S CRAVING':'عرض اليوم'}</span><Deal item={deal} fmt={fmt} action={t.order} onClick={()=>go('menu')}/></div>}
      <section className="ed-featured v3-featured" id="favourites" data-reveal><div className="ed-section-top"><div><span className="ed-index">01 — {t.signature}</span><h2>{t.dishes}<br/><em>{t.dishes2}</em></h2></div><button onClick={()=>go('menu')}>{t.all} ↗</button></div>
        <div className="ed-dish-grid v3-dish-grid">{featured.map((item,i)=><button className={'ed-dish ed-dish-'+i} key={item.id} onClick={()=>go('menu')}><div className="ed-dish-image"><Photo item={item}/><span>0{i+1}</span><i>↗</i><b className="ed-dish-quick">{en?'ORDER THIS':'اطلبها'}</b></div><div className="ed-dish-meta"><div><h3>{en ? (itemCopy[item.id]?.enName || item.name) : item.name}</h3><p>{en ? (itemCopy[item.id]?.enDesc || item.desc) : item.desc}</p></div><b>{fmt(item.price)}</b></div></button>)}</div>
        <button className="ed-mobile-all" onClick={()=>go('menu')}>{t.all} <span>↗</span></button>
      </section>
      <section className="ed-story v3-story" id="story" data-reveal><div className="ed-story-image"><Photo item={featured[2]||heroItem}/><span>FROM THE KAHIN MENU</span><b className="ed-image-count">K / 02</b></div><div className="ed-story-copy"><span className="ed-index">02 — {t.story}</span><h2>{t.storyTitle}<br/><em>{t.storyTitle2}</em></h2><p>{t.storyText}</p><button onClick={()=>go('menu')}>{t.menu} ↗</button><b className="ed-big-number">K/01</b></div></section>
      <section className="ed-process v3-process" data-reveal><div className="ed-section-top"><div><span className="ed-index">03 — {t.steps}</span><h2>{t.stepsTitle}<br/><em>{t.stepsSub}</em></h2></div><span className="ed-process-mark">✳</span></div><div className="ed-process-grid">{[[t.s1,t.s1d,'↗'],[t.s2,t.s2d,'⌁'],[t.s3,t.s3d,'✳']].map((x,i)=><article key={i}><span>0{i+1}</span><b>{x[2]}</b><h3>{x[0]}</h3><p>{x[1]}</p></article>)}</div><button className="ed-process-cta" onClick={()=>go('menu')}>{t.order} <span>↗</span></button></section>
      {reviews.length>0&&<section className="ed-reviews v3-reviews" data-reveal><span className="ed-index">04 — {t.voices}</span><div className="ed-review-grid">{reviews.slice(0,3).map((r,i)=><figure key={i}><span>★★★★★</span><blockquote>“{r.text}”</blockquote><figcaption>{r.name}</figcaption></figure>)}</div></section>}
      <section className="ed-visit v3-visit" id="visit" data-reveal><div><span className="ed-index">05 — FIND YOUR WAY</span><h2>{t.visit}<br/><em>{t.visit2}</em></h2><p>{S.address}</p><div className="ed-visit-meta"><span><small>{t.hours}</small><b>{S.hours}</b></span><span><small>{t.contact}</small><b dir="ltr">{S.phone}</b></span></div><button onClick={()=>go('menu')}>{t.order} ↗</button></div><div className="ed-visit-art"><span>GOOD<br/>FOOD</span><b>GOOD<br/>MOOD.</b><i>✳</i></div></section>
    </main>
    <footer className="ed-footer v3-footer"><b>AL KAHIN<span>.</span></b><span>{t.footer}</span><small>© {new Date().getFullYear()} AL KAHIN</small></footer>
    <button className="ed-mobile-order" onClick={()=>go('menu')}>{t.order}<span>↗</span></button>
  </div>
}
