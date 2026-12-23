import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {viteSingleFile} from 'vite-plugin-singlefile'
// GitHub Pages: غيّر base إلى '/اسم-الريبو/' عند النشر. SINGLE=1 ينتج ملف واحد للمعاينة.
export default defineConfig({base:'./',plugins:[react(),...(process.env.SINGLE?[viteSingleFile()]:[])]})
