// صياد يوزرات تيك توك — ملف واحد يشتغل على Cloudflare Workers (مجاني)
// هذا الملف يُولَّد من worker.src.mjs + public/index.html بالأمر: node build.mjs
const HTML = __HTML__;

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const VALID = /^[a-z0-9._]{2,24}$/;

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
      const d = JSON.parse(m[1])?.__DEFAULT_SCOPE__?.['webapp.user-detail'];
      if (d) {
        if (d.userInfo?.user?.uniqueId) return { status: 'taken' };
        if (d.statusCode === 10221) return { status: 'available' };   // لا يوجد حساب بهذا الاسم
        if (d.statusCode === 10222 || d.statusCode === 10223) return { status: 'taken', note: 'private/banned' };
        return { status: 'unknown', note: 'code ' + d.statusCode };
      }
    } catch { /* نكمل للفحوصات الاحتياطية */ }
  }
  if (res.status === 404) return { status: 'available' };
  if (/"uniqueId":"/.test(html)) return { status: 'taken' };
  return { status: 'unknown', note: 'HTTP ' + res.status };
}

async function handleCheck(u) {
  u = String(u || '').toLowerCase().trim();
  if (!VALID.test(u) || u.endsWith('.')) return { username: u, status: 'invalid' };
  try { return { username: u, ...(await checkUsername(u)) }; }
  catch (e) { return { username: u, status: 'unknown', note: String(e.message || e) }; }
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/api/check') {
      return new Response(JSON.stringify(await handleCheck(url.searchParams.get('u'))), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    return new Response('Not found', { status: 404 });
  },
};
