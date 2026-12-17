// تشغيل محلي لنفس كود الـ Worker: node server.mjs  ثم افتح http://localhost:3000
import http from 'http';
import worker from './worker.mjs';
const PORT = process.env.PORT || 3000;
http.createServer(async (req, res) => {
  const r = await worker.fetch(new Request('http://localhost' + req.url));
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
