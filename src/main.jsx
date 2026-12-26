import {createRoot} from 'react-dom/client'
import {settings} from './settings'
import App from './App'
import {startI18n} from './i18n'
import Cashier from './Cashier'
import Rider from './Rider'
import Builder from './Builder'
import './styles.css'
import './customer-flow-refinement.css'
import './admin-pages-refinement.css'
import './final-visual-refinement.css'
import './stage1.css'
const c=settings.colors, r=document.documentElement.style
Object.entries(c).forEach(([k,v])=>r.setProperty('--'+k,v))
document.title=`${settings.name} | اطلب الآن`
const staff=()=>['#cashier','#rider','#builder'].includes(location.hash)?location.hash:''
const page=staff()
if(!page)startI18n()
if(!page&&settings.goatcounter){const g=document.createElement('script');g.async=true;g.src='https://gc.zgo.at/count.js'
 g.dataset.goatcounter=`https://${settings.goatcounter}.goatcounter.com/count`;document.head.appendChild(g)}
if(import.meta.env.PROD&&'serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}))
addEventListener('hashchange',()=>{if(staff()!==page)location.reload()})
createRoot(document.getElementById('root')).render(page==='#cashier'?<Cashier/>:page==='#rider'?<Rider/>:page==='#builder'?<Builder/>:<App/>)
