/* ================= boot ================= */
const TEST = location.hash === '#test';
renderHub(); syncButtons(); renderDuelHud();
{
  const q = new URLSearchParams(location.search);
  const gid = clean(q.get('g'), 12), room = (q.get('room') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
  if (gid && byId(gid)) {
    openGame(gid, false);
    if (room) {
      D.draftCode = room; D.menu = true; D.kind = 'private';
      if (clean(D.nick, 14) && D.room) joinFromInput(); else { D.invite = true; renderPanel(); }
    }
  } else if (gid || room) { UI.err = 'bad'; renderPanel(); }
}
if ('ResizeObserver' in window) new ResizeObserver(() => layout()).observe(stage);
let thumbT = 0;
window.addEventListener('resize', () => { layout(); clearTimeout(thumbT); thumbT = setTimeout(() => { if (S.view === 'hub') drawThumbs(); }, 120); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (S.view === 'hub') drawThumbs(); }).catch(() => {});
if (TEST) { window.__hub = { S, D, net, BOT, PG, Prog, Daily, People, ACH, startBot, botTurn, game: () => GAME, wal, myTurn: () => myTurn(), Cloud }; window.__view = View; window.__fx = FX; }
Cloud.init();
Prog.checkAch(PG.dgame || 'bottle');   // after Cloud.init, so rewards for old progress reach the cloud wallet
if (SITE.yt && /^https:\/\/(www\.|m\.)?youtube\.com\//.test(SITE.yt)) { const a = $('#yt'); a.href = SITE.yt; a.hidden = false; }
openLobby();
requestAnimationFrame(frame);
