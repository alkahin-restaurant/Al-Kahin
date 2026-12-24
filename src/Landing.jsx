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
  const [showFloatingOrder, setShowFloatingOrder] = useState(false)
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
      setShowFloatingOrder(window.scrollY > 420)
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
    order:'ORDER', menu:'MENU', pickup:'PICKUP',
    label:'AL KAHIN · BAHRI, SUDAN',
    line1:'HUNGRY?', line2:'PICK YOUR MEAL.',
    desc:'Shawarma, grills and burgers. Browse the menu and choose what you feel like eating.',
    scroll:'BROWSE THE MENU', signature:'THE MENU', dishes:'A FEW', dishes2:'FAVOURITES.', all:'SEE FULL MENU',
    story:'ABOUT THE MENU', storyTitle:'WHAT ARE YOU', storyTitle2:'IN THE MOOD FOR?',
    storyText:'Shawarma, grilled dishes, burgers and more. Take a look at the menu to see what’s available and check the prices.',
    steps:'HOW TO ORDER', stepsTitle:'ORDERING IS', stepsSub:'SIMPLE.',
    s1:'Choose a meal', s1d:'Browse the menu and pick what you want.',
    s2:'Choose pickup or delivery', s2d:'Select the available way to receive your order.',
    s3:'Send your order', s3d:'Add your details and confirm your order.',
    voices:'CUSTOMER REVIEWS', visit:'FIND US', visit2:'IN BAHRI.',
    hours:'OPENING HOURS', contact:'PHONE', footer:'AL KAHIN · BAHRI, SUDAN',
    browse:'VIEW MENU', popular:'ON THE MENU', close:'CLOSE'
  } : {
    order:'اطلب', menu:'المنيو', pickup:'استلام من المطعم',
    label:'مطعم الكاهن · بحري، السودان',
    line1:'جعان؟', line2:'اختار وجبتك.',
    desc:'شاورما ومشاوي وبرجر وأصناف تانية. افتح المنيو وشوف الموجود واختار البناسبك.',
    scroll:'تصفح المنيو', signature:'من المنيو', dishes:'أصناف', dishes2:'من الكاهن.', all:'شوف المنيو كامل',
    story:'عن المنيو', storyTitle:'نفسك', storyTitle2:'في شنو اليوم؟',
    storyText:'شاورما، مشاوي، برجر وأصناف تانية. افتح المنيو وشوف الوجبات والأسعار واختار طلبك.',
    steps:'طريقة الطلب', stepsTitle:'الطلب', stepsSub:'بسيط.',
    s1:'اختار وجبتك', s1d:'تصفح المنيو وحدد الوجبة العايزها.',
    s2:'حدد طريقة الاستلام', s2d:'اختار التوصيل أو الاستلام من المطعم حسب المتاح.',
    s3:'أرسل طلبك', s3d:'أدخل بياناتك وراجع الطلب قبل التأكيد.',
    voices:'آراء الزبائن', visit:'زورنا', visit2:'في بحري.',
    hours:'مواعيد العمل', contact:'رقم الهاتف', footer:'مطعم الكاهن · بحري، السودان',
    browse:'شوف المنيو', popular:'من المنيو', close:'إغلاق'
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
    <div className="ed-topline"><span>AL KAHIN · FOOD</span><span>{en ? 'BAHRI · SUDAN' : 'بحري · السودان'}</span></div>
    <header className="ed-nav">
      <button className="ed-brand" onClick={() => jump('home')} aria-label="Al Kahin home"><span className="ed-mark">K.</span><span><b>AL KAHIN</b><small>FOOD WITH ATTITUDE</small></span></button>
      <nav className="ed-nav-links"><button className={active==='home'?'active':''} onClick={() => jump('home')}>{en?'HOME':'الرئيسية'}</button><button className={active==='favourites'?'active':''} onClick={() => jump('favourites')}>{en?'FAVOURITES':'اختياراتنا'}</button><button className={active==='story'?'active':''} onClick={() => jump('story')}>{en?'OUR STORY':'حكايتنا'}</button><button onClick={() => go('menu')}>{t.menu}</button></nav>
      <div className="ed-nav-actions"><button className="ed-lang" onClick={() => setLang(en?'ar':'en')}>{en?'عربي':'EN'}</button><button className="ed-order" onClick={() => go('menu')}>{t.order}</button><button className="ed-menu-toggle" onClick={() => setMenuOpen(v=>!v)} aria-label="Toggle navigation">{menuOpen?'×':'☰'}</button></div>
    </header>
    {menuOpen && <div className="ed-mobile-menu"><button onClick={()=>jump('home')}>{en?'HOME':'الرئيسية'}</button><button onClick={()=>jump('favourites')}>{t.signature}</button><button onClick={()=>jump('story')}>{en?'OUR STORY':'حكايتنا'}</button><button onClick={()=>go('menu')}>{t.menu}</button></div>}
    <main>
      <section className="ed-hero v3-hero" id="home">
        <div className="ed-hero-image"><Photo item={heroItem}/></div><div className="ed-hero-shape" />
        <div className="ed-hero-content"><p className="ed-kicker"><i />{t.label}</p><h1>{t.line1}<br/><em>{t.line2}</em></h1><p className="ed-hero-desc">{t.desc}</p><div className="ed-hero-buttons"><button className="ed-primary" onClick={()=>go('menu')}>{t.browse}</button><button className="ed-outline" onClick={()=>go('menu','pickup')}>{t.pickup}</button></div><div className="ed-hero-bottom"><span>01 — AL KAHIN</span><span>{t.scroll}</span></div></div>
        
      </section>
      <div className="ed-marquee" aria-label="Al Kahin food with attitude"><div>{Array.from({length:4},(_,i)=><span key={i}>SHAWARMA · GRILLS · BURGERS · AL KAHIN ·&nbsp;</span>)}</div></div>
      {deal && <div className="ed-deal v3-deal"><span>{en?'TODAY’S CRAVING':'عرض اليوم'}</span><Deal item={deal} fmt={fmt} action={t.order} onClick={()=>go('menu')}/></div>}
      <section className="ed-featured v3-featured" id="favourites" data-reveal><div className="ed-section-top"><div><span className="ed-index">01 — {t.signature}</span><h2>{t.dishes}<br/><em>{t.dishes2}</em></h2></div><button onClick={()=>go('menu')}>{t.all}</button></div>
        <div className="ed-dish-grid v3-dish-grid">{featured.map((item,i)=><button className={'ed-dish ed-dish-'+i} key={item.id} onClick={()=>go('menu')}><div className="ed-dish-image"><Photo item={item}/><span>0{i+1}</span><b className="ed-dish-quick">{en?'ORDER THIS':'اطلبها'}</b></div><div className="ed-dish-meta"><div><h3>{en ? (itemCopy[item.id]?.enName || item.name) : item.name}</h3><p>{en ? (itemCopy[item.id]?.enDesc || item.desc) : item.desc}</p></div><b>{fmt(item.price)}</b></div></button>)}</div>
        <button className="ed-mobile-all" onClick={()=>go('menu')}>{t.all}</button>
      </section>
      <section className="ed-story v3-story" id="story" data-reveal><div className="ed-story-image"><Photo item={featured[2]||heroItem}/><span>FROM THE KAHIN MENU</span><b className="ed-image-count">K / 02</b></div><div className="ed-story-copy"><span className="ed-index">02 — {t.story}</span><h2>{t.storyTitle}<br/><em>{t.storyTitle2}</em></h2><p>{t.storyText}</p><button onClick={()=>go('menu')}>{t.menu}</button><b className="ed-big-number">K/01</b></div></section>
      <section className="ed-process v3-process" data-reveal><div className="ed-section-top"><div><span className="ed-index">03 — {t.steps}</span><h2>{t.stepsTitle}<br/><em>{t.stepsSub}</em></h2></div></div><div className="ed-process-grid">{[[t.s1,t.s1d],[t.s2,t.s2d],[t.s3,t.s3d]].map((x,i)=><article key={i}><span>0{i+1}</span><b>{String(i+1).padStart(2,'0')}</b><h3>{x[0]}</h3><p>{x[1]}</p></article>)}</div><button className="ed-process-cta" onClick={()=>go('menu')}>{t.order} </button></section>
      {reviews.length>0&&<section className="ed-reviews v3-reviews" data-reveal><span className="ed-index">04 — {t.voices}</span><div className="ed-review-grid">{reviews.slice(0,3).map((r,i)=><figure key={i}><span>★★★★★</span><blockquote>“{r.text}”</blockquote><figcaption>{r.name}</figcaption></figure>)}</div></section>}
      <section className="ed-visit v3-visit" id="visit" data-reveal><div><span className="ed-index">05 — FIND YOUR WAY</span><h2>{t.visit}<br/><em>{t.visit2}</em></h2><p>{S.address}</p><div className="ed-visit-meta"><span><small>{t.hours}</small><b>{S.hours}</b></span><span><small>{t.contact}</small><b dir="ltr">{S.phone}</b></span></div><button onClick={()=>go('menu')}>{t.order}</button></div><div className="ed-visit-art"><span>GOOD<br/>FOOD</span><b>GOOD<br/>MOOD.</b><i></i></div></section>
    </main>
    <footer className="ed-footer v3-footer"><b>AL KAHIN<span>.</span></b><span>{t.footer}</span><small>© {new Date().getFullYear()} AL KAHIN</small></footer>
    <button className={`ed-mobile-order${showFloatingOrder ? ' is-visible' : ''}`} onClick={()=>go('menu')} aria-label={en ? 'Order now' : 'اطلب الآن'}>{en ? 'ORDER NOW' : 'اطلب الآن'}</button>
  </div>
}
