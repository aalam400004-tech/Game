// يدمج الصفحة داخل ملف الـ Worker: node build.mjs  ->  worker.mjs
import { readFileSync, writeFileSync } from 'fs';
const dir = new URL('.', import.meta.url);
const html = readFileSync(new URL('public/index.html', dir), 'utf8');
const src = readFileSync(new URL('worker.src.mjs', dir), 'utf8');
writeFileSync(new URL('worker.mjs', dir), src.replace('__HTML__', () => JSON.stringify(html)).replace(/^\/\/ هذا الملف يُولَّد.*\n/m, '// لا تعدّل هذا الملف مباشرة: عدّل worker.src.mjs أو public/index.html ثم شغّل node build.mjs\n'));
console.log('worker.mjs built');
