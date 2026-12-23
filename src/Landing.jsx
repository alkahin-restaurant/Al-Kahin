import { useEffect, useState } from 'react'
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
  useEffect(() => { publicReviews().then(setRv).catch(() => {}) }, [])

  const en = lang === 'en'
  const featured = S.featured.map(id => items.find(i => i.id === id)).filter(Boolean).slice(0, 4)
  const heroItem = items.find(i => i.id === 1) || featured[0]
  const deal = items.find(i => i.deal && !i.soldOut)
  const reviews = rv?.comments.length
    ? rv.comments.map(c => ({ text: c.text, name: '★'.repeat(c.stars) }))
    : online ? [] : S.reviews

  const t = en ? {
    order: 'ORDER NOW', menu: 'EXPLORE MENU', pickup: 'PICK UP', label: 'A TASTE THAT STAYS WITH YOU',
    line1: 'GOOD FOOD.', line2: 'LOUD FLAVOUR.', desc: 'Made fresh. Served with character. Always worth coming back for.',
    scroll: 'SCROLL TO DISCOVER', signature: 'THE HOUSE FAVOURITES', dishes: 'A LITTLE MORE', dishes2: 'THAN A MEAL.', all: 'VIEW FULL MENU',
    story: 'OUR POINT OF VIEW', storyTitle: 'WE TAKE FOOD', storyTitle2: 'PERSONALLY.', storyText: 'Every plate has a purpose: bold flavour, honest ingredients and a moment worth sharing.',
    steps: 'HOW IT WORKS', stepsTitle: 'THREE STEPS.', stepsSub: 'THEN THE GOOD PART.', s1: 'Choose your craving', s1d: 'Find the dish that speaks to you.', s2: 'Pick your delivery', s2d: 'Get it delivered or collect it yourself.', s3: 'Make it a moment', s3d: 'Fresh food, right when you want it.',
    voices: 'THE WORD ON THE STREET', visit: 'COME HUNGRY.', visit2: 'LEAVE HAPPY.', address: S.address, hours: 'OPENING HOURS', contact: 'CALL US', footer: 'GOOD FOOD. GOOD MOOD. NO COMPROMISES.'
  } : {
    order: 'اطلب الآن', menu: 'استكشف المنيو', pickup: 'استلام من المطعم', label: 'نكهة بتخليك ترجع تاني',
    line1: 'أكل صاح.', line2: 'وطعم جريء.', desc: 'طازج، معمول بمزاج، وكل لقمة عندها حكاية.',
    scroll: 'انزل واكتشف', signature: 'اختيارات الكاهن', dishes: 'أكتر من', dishes2: 'مجرد وجبة.', all: 'شوف المنيو كامل',
    story: 'فلسفتنا في الأكل', storyTitle: 'ما بنساوم', storyTitle2: 'على الطعم.', storyText: 'كل طبق عنده هدف: نكهة واضحة، مكونات بنثق فيها، وتجربة تستاهل تتكرر.',
    steps: 'الطلب كيف؟', stepsTitle: 'ثلاث خطوات.', stepsSub: 'وبعدها المتعة.', s1: 'اختار مزاجك', s1d: 'لقى الوجبة البتتكلم عنك.', s2: 'حدد الاستلام', s2d: 'نوصلها ليك أو تستلمها بنفسك.', s3: 'استمتع باللحظة', s3d: 'أكل طازج في الوقت البتريده.',
    voices: 'الناس قالت شنو؟', visit: 'تعال جعان.', visit2: 'أمشي مبسوط.', address: S.address, hours: 'مواعيدنا', contact: 'اتصل بينا', footer: 'طعم صاح. مزاج رايق. بدون تنازلات.'
  }

  return <div className="kahin-editorial" dir={en ? 'ltr' : 'rtl'}>
    <header className="ed-nav">
      <button className="ed-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <span className="ed-mark">K.</span><span><b>AL KAHIN</b><small>FOOD WITH ATTITUDE</small></span>
      </button>
      <nav className="ed-nav-links"><button onClick={() => go('menu')}>{t.menu}</button><a href="#ed-story">{en ? 'OUR STORY' : 'حكايتنا'}</a></nav>
      <div className="ed-nav-actions"><button className="ed-lang" onClick={() => setLang(en ? 'ar' : 'en')}>{en ? 'عربي' : 'EN'}</button><button className="ed-order" onClick={() => go('menu')}>{t.order}<span>↗</span></button></div>
    </header>

    <main>
      <section className="ed-hero">
        <div className="ed-hero-image"><Photo item={heroItem}/></div>
        <div className="ed-hero-shape" />
        <div className="ed-hero-content">
          <p className="ed-kicker"><i /> {t.label}</p>
          <h1>{t.line1}<br/><em>{t.line2}</em></h1>
          <p className="ed-hero-desc">{t.desc}</p>
          <div className="ed-hero-buttons"><button className="ed-primary" onClick={() => go('menu')}>{t.menu}<span>↗</span></button><button className="ed-outline" onClick={() => go('menu', 'pickup')}>{t.pickup}</button></div>
          <div className="ed-hero-bottom"><span>01 / 04</span><span>{t.scroll} ↓</span></div>
        </div>
        <div className="ed-side-note">KHARTOUM · SUDAN · EST. 2024</div>
        <div className="ed-sticker"><span>FRESH</span><b>NOT<br/>ORDINARY</b><small>✳ AL KAHIN ✳</small></div>
      </section>

      {deal && <div className="ed-deal"><span>{en ? 'THE CURRENT CRAVING' : 'عرض يستاهل التجربة'}</span><Deal item={deal} fmt={fmt} action={t.order} onClick={() => go('menu')}/></div>}

      <section className="ed-featured">
        <div className="ed-section-top"><div><span className="ed-index">01 — {t.signature}</span><h2>{t.dishes}<br/><em>{t.dishes2}</em></h2></div><button onClick={() => go('menu')}>{t.all} ↗</button></div>
        <div className="ed-dish-grid">
          {featured.slice(0, 4).map((item, i) => <button className={'ed-dish ed-dish-' + i} key={item.id} onClick={() => go('menu')}>
            <div className="ed-dish-image"><Photo item={item}/><span>0{i + 1}</span><i>↗</i></div>
            <div className="ed-dish-meta"><div><h3>{item.name}</h3><p>{item.desc}</p></div><b>{fmt(item.price)}</b></div>
          </button>)}
        </div>
      </section>

      <section className="ed-story" id="ed-story">
        <div className="ed-story-image"><Photo item={featured[2] || heroItem}/><span>MADE TO BE REMEMBERED</span></div>
        <div className="ed-story-copy"><span className="ed-index">02 — {t.story}</span><h2>{t.storyTitle}<br/><em>{t.storyTitle2}</em></h2><p>{t.storyText}</p><button onClick={() => go('menu')}>{t.menu} ↗</button><b className="ed-big-number">K/01</b></div>
      </section>

      <section className="ed-process"><div className="ed-section-top"><div><span className="ed-index">03 — {t.steps}</span><h2>{t.stepsTitle}<br/><em>{t.stepsSub}</em></h2></div><span className="ed-process-mark">✳</span></div>
        <div className="ed-process-grid"><article><span>01</span><b>↗</b><h3>{t.s1}</h3><p>{t.s1d}</p></article><article><span>02</span><b>⌁</b><h3>{t.s2}</h3><p>{t.s2d}</p></article><article><span>03</span><b>✳</b><h3>{t.s3}</h3><p>{t.s3d}</p></article></div>
      </section>

      {reviews.length > 0 && <section className="ed-reviews"><span className="ed-index">04 — {t.voices}</span><div className="ed-review-grid">{reviews.slice(0, 3).map((r, i) => <figure key={i}><span>★★★★★</span><blockquote>“{r.text}”</blockquote><figcaption>{r.name}</figcaption></figure>)}</div></section>}

      <section className="ed-visit"><div><span className="ed-index">FIND YOUR WAY</span><h2>{t.visit}<br/><em>{t.visit2}</em></h2><p>{t.address}</p><div className="ed-visit-meta"><span><small>{t.hours}</small><b>{S.hours}</b></span><span><small>{t.contact}</small><b dir="ltr">{S.phone}</b></span></div><button onClick={() => go('menu')}>{t.order} ↗</button></div><div className="ed-visit-art"><span>GOOD<br/>FOOD</span><b>GOOD<br/>MOOD.</b><i>✳</i></div></section>
    </main>
    <footer className="ed-footer"><b>AL KAHIN<span>.</span></b><span>{t.footer}</span><small>© {new Date().getFullYear()} AL KAHIN</small></footer>
  </div>
}
