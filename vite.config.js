import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {viteSingleFile} from 'vite-plugin-singlefile'
// GitHub Pages: غيّر base إلى '/اسم-الريبو/' عند النشر. SINGLE=1 ينتج ملف واحد للمعاينة.
// واتساب محتاج رابط كامل لصورة المشاركة. في GitHub Pages بنطلعه من اسم الريبو، وممكن تحدده بـ VITE_SITE_URL
const [owner, repo] = (process.env.GITHUB_REPOSITORY || '/').split('/')
const site = process.env.VITE_SITE_URL || (repo ? `https://${owner.toLowerCase()}.github.io/${repo.toLowerCase() === owner.toLowerCase() + '.github.io' ? '' : repo + '/'}` : './')
const siteUrl = { name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE_URL%', site.replace(/\/?$/, '/')) }
export default defineConfig({base:'./',plugins:[react(),siteUrl,...(process.env.SINGLE?[viteSingleFile()]:[])]})
