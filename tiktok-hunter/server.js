// صياد يوزرات تيك توك — خادم بسيط بدون مكتبات خارجية (Node 18+)
// التشغيل: node server.js  ثم افتح http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const VALID = /^[a-z0-9._]{2,24}$/;

const cache = new Map();           // username -> { status, at }
const CACHE_MS = 10 * 60 * 1000;
const MIN_GAP_MS = Number(process.env.GAP_MS || 700); // فاصل بين الطلبات حتى لا يحظرنا تيك توك
let queue = Promise.resolve();
let last = 0;

function throttle(fn) {
  const run = queue.then(async () => {
    const wait = last + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    last = Date.now();
    return fn();
  });
  queue = run.catch(() => {});
  return run;
}

// يرجع: available | taken | unknown
async function checkUsername(u) {
  const res = await fetch(`https://www.tiktok.com/@${encodeURIComponent(u)}?lang=en`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', 'Accept': 'text/html' },
    redirect: 'follow',
  });
  const html = await res.text();
  const m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (m) {
    try {
      const data = JSON.parse(m[1]);
      const d = data?.__DEFAULT_SCOPE__?.['webapp.user-detail'];
      if (d) {
        if (d.userInfo?.user?.uniqueId) return { status: 'taken' };
        if (d.statusCode === 10221) return { status: 'available' };      // لا يوجد حساب بهذا الاسم
        if (d.statusCode === 10222 || d.statusCode === 10223) return { status: 'taken', note: 'private/banned' };
        return { status: 'unknown', note: 'code ' + d.statusCode };
      }
    } catch { /* fallthrough */ }
  }
  if (res.status === 404) return { status: 'available' };
  if (/"uniqueId":"/.test(html)) return { status: 'taken' };
  if (/couldn.t find this account/i.test(html)) return { status: 'available' };
  return { status: 'unknown', note: 'HTTP ' + res.status };
}

async function handleCheck(u) {
  u = String(u || '').toLowerCase().trim();
  if (!VALID.test(u) || u.endsWith('.')) return { username: u, status: 'invalid' };
  const hit = cache.get(u);
  if (hit && Date.now() - hit.at < CACHE_MS) return { username: u, ...hit.r, cached: true };
  try {
    const r = await throttle(() => checkUsername(u));
    if (r.status !== 'unknown') cache.set(u, { r, at: Date.now() });
    return { username: u, ...r };
  } catch (e) {
    return { username: u, status: 'unknown', note: String(e.message || e) };
  }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/check') {
    const out = await handleCheck(url.searchParams.get('u'));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(out));
  }
  const file = path.join(PUBLIC, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(buf);
  });
}).listen(PORT, () => console.log(`صياد اليوزرات شغّال: http://localhost:${PORT}`));
