// Rules tests against the local emulator. Run: npm test (in tools/fb)
import { initializeApp, deleteApp, setLogLevel } from 'firebase/app';
setLogLevel('silent');
import { getAuth, connectAuthEmulator, signInAnonymously, signInWithCredential, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, writeBatch, increment, arrayUnion, serverTimestamp, Timestamp, collection, getDocs, query, orderBy, limit, where } from 'firebase/firestore/lite';

let n = 0, fails = 0;
async function client(kind) {
  const app = initializeApp({ apiKey: 'demo', projectId: 'demo-hub', authDomain: 'localhost' }, 'a' + (n++));
  const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getFirestore(app); connectFirestoreEmulator(db, '127.0.0.1', 8080);
  if (kind === 'admin' || kind === 'fake') {
    const email = kind === 'admin' ? 'admin@example.com' : 'evil@example.com';
    await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: 'g-' + kind + n, email, email_verified: true })));
  } else await signInAnonymously(auth);
  return { db, uid: auth.currentUser.uid, app };
}
async function ok(name, p) { try { await p; console.log('  ok   ', name); } catch (e) { fails++; console.log('  FAIL ', name, '->', e.code || e.message); } }
async function no(name, p) { try { await p; fails++; console.log('  FAIL ', name, '-> was allowed'); } catch (e) { console.log('  ok   ', name, '(denied)'); } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = (db, uid, g) => doc(db, 'wallets', uid, 'games', g);

function claimName(c, name, key) {
  const b = writeBatch(c.db);
  b.set(doc(c.db, 'names', key), { uid: c.uid });
  b.set(doc(c.db, 'players', c.uid), { name, nameKey: key, seen: serverTimestamp(), plays: 0 }, { merge: true });
  return b.commit();
}

const A = await client('admin'), F = await client('fake'), p1 = await client(), p2 = await client();
console.log('names / players');
await ok('p1 claims name', claimName(p1, 'سلطان', 'سلطان'));
await no('p2 takes same name', claimName(p2, 'سلطان', 'سلطان'));
await ok('p2 takes name2', claimName(p2, 'سلطان2', 'سلطان2'));
await no('p2 claims 2nd name without freeing', claimName(p2, 'x', 'x'));
await ok('p2 renames (frees old)', (() => { const b = writeBatch(p2.db); b.delete(doc(p2.db, 'names', 'سلطان2')); b.set(doc(p2.db, 'names', 'نوف'), { uid: p2.uid });
  b.set(doc(p2.db, 'players', p2.uid), { name: 'نوف', nameKey: 'نوف', seen: serverTimestamp(), plays: 0 }, { merge: true }); return b.commit(); })());
await no('p2 writes p1 profile', setDoc(doc(p2.db, 'players', p1.uid), { name: 'x', nameKey: 'نوف', seen: serverTimestamp(), plays: 0 }));
await ok('leaderboard query', getDocs(query(collection(p1.db, 'players'), orderBy('b_bottle', 'desc'), limit(10))));

console.log('wallets');
const newW = (coins) => ({ coins, own: [0], use: 0, best: 0, plays: 0, op: 'new', ref: '', at: serverTimestamp() });
await no('create with 9999 coins', setDoc(W(p1.db, p1.uid, 'bottle'), newW(9999)));
await ok('create with 300 coins', setDoc(W(p1.db, p1.uid, 'bottle'), newW(300)));
await no('create for unknown game', setDoc(W(p1.db, p1.uid, 'zzz'), newW(0)));
await ok('create penalty wallet (6th game)', setDoc(W(p1.db, p1.uid, 'penalty'), newW(0)));
await ok('profile with a penalty best', updateDoc(doc(p1.db, 'players', p1.uid), { b_penalty: 12, seen: serverTimestamp() }));
await no('profile with an unknown best', updateDoc(doc(p1.db, 'players', p1.uid), { b_zzz: 12, seen: serverTimestamp() }));
await ok('penalty leaderboard query', getDocs(query(collection(p1.db, 'players'), orderBy('b_penalty', 'desc'), limit(10))));
await no('p2 reads p1 wallet', getDoc(W(p2.db, p1.uid, 'bottle')));
await sleep(3100);
const play = (c, uid, dp, dc, best) => updateDoc(W(c.db, uid, 'bottle'), { plays: increment(dp), coins: increment(dc), best, op: 'play', ref: '', at: serverTimestamp() });
await ok('play 3 throws +150', play(p1, p1.uid, 3, 150, 40));
await no('play again immediately (rate)', play(p1, p1.uid, 1, 10, 40));
await sleep(1100);
await no('play 1 throw +500 (too much)', play(p1, p1.uid, 1, 500, 40));
await no('play 0 throws +20', play(p1, p1.uid, 0, 20, 40));
await no('direct coin set', updateDoc(W(p1.db, p1.uid, 'bottle'), { coins: 99999, op: 'spend', ref: '', at: serverTimestamp() }));
await ok('buy skin 2 for 100', updateDoc(W(p1.db, p1.uid, 'bottle'), { coins: increment(-100), own: arrayUnion(2), use: 2, op: 'spend', ref: '', at: serverTimestamp() }));
await no('free skin', updateDoc(W(p1.db, p1.uid, 'bottle'), { own: arrayUnion(3), op: 'spend', ref: '', at: serverTimestamp() }));
await no('spend below zero', updateDoc(W(p1.db, p1.uid, 'bottle'), { coins: increment(-100000), op: 'spend', ref: '', at: serverTimestamp() }));

console.log('codes');
await no('fake admin creates code', setDoc(doc(F.db, 'codes', 'EVIL'), { amount: 1000, game: '*', max: 5, uses: 0, active: true, until: null }));
await ok('admin creates code', setDoc(doc(A.db, 'codes', 'GIFT1000'), { amount: 1000, game: '*', max: 1, uses: 0, active: true, until: null, note: '' }));
await no('player lists codes', getDocs(collection(p1.db, 'codes')));
const redeem = (c, code, g, amount) => { const b = writeBatch(c.db);
  b.update(doc(c.db, 'codes', code), { uses: increment(1) });
  b.set(doc(c.db, 'codes', code, 'claims', c.uid), { at: serverTimestamp(), game: g });
  b.update(W(c.db, c.uid, g), { coins: increment(amount), op: 'code', ref: code, at: serverTimestamp() }); return b.commit(); };
await no('redeem with wrong amount', redeem(p1, 'GIFT1000', 'bottle', 5000));
await ok('redeem code', redeem(p1, 'GIFT1000', 'bottle', 1000));
await no('redeem same code twice', redeem(p1, 'GIFT1000', 'bottle', 1000));
await ok('p2 wallet', setDoc(W(p2.db, p2.uid, 'bottle'), newW(0)));
await no('p2 redeems used-up code', redeem(p2, 'GIFT1000', 'bottle', 1000));
await ok('admin code for basket only', setDoc(doc(A.db, 'codes', 'B50'), { amount: 50, game: 'basket', max: 10, uses: 0, active: true, until: null, note: '' }));
await no('use basket code on bottle', redeem(p2, 'B50', 'bottle', 50));
await ok('admin expired code', setDoc(doc(A.db, 'codes', 'OLD'), { amount: 50, game: '*', max: 10, uses: 0, active: true, until: Timestamp.fromMillis(Date.now() - 1000), note: '' }));
await no('use expired code', redeem(p2, 'OLD', 'bottle', 50));
await no('wallet + without claim', updateDoc(W(p2.db, p2.uid, 'bottle'), { coins: increment(50), op: 'code', ref: 'B50', at: serverTimestamp() }));

console.log('gifts / inbox');
await ok('admin sends gift', setDoc(doc(A.db, 'inbox', p2.uid, 'msgs', 'm1'), { text: 'هدية', coins: 250, game: 'bottle', at: serverTimestamp(), claimed: false, read: false }));
await no('p1 reads p2 inbox', getDocs(collection(p1.db, 'inbox', p2.uid, 'msgs')));
const claim = (c, id, amount) => { const b = writeBatch(c.db);
  b.update(doc(c.db, 'inbox', c.uid, 'msgs', id), { claimed: true, read: true });
  b.update(W(c.db, c.uid, 'bottle'), { coins: increment(amount), op: 'gift', ref: id, at: serverTimestamp() }); return b.commit(); };
await no('claim with wrong amount', claim(p2, 'm1', 9999));
await ok('claim gift', claim(p2, 'm1', 250));
await no('claim gift twice', claim(p2, 'm1', 250));
const w2 = (await getDoc(W(p2.db, p2.uid, 'bottle'))).data();
console.log('   p2 bottle coins =', w2.coins, w2.coins === 250 ? '(right)' : '(WRONG)'); if (w2.coins !== 250) fails++;
const w1 = (await getDoc(W(p1.db, p1.uid, 'bottle'))).data();
console.log('   p1 bottle coins =', w1.coins, w1.coins === 1350 ? '(right)' : '(WRONG)'); if (w1.coins !== 1350) fails++;

console.log('event x2');
await ok('admin event x2', setDoc(doc(A.db, 'config', 'event'), { mult: 2, until: Timestamp.fromMillis(Date.now() + 3600e3), title: 'x2' }));
await sleep(1100);
await ok('play 1 throw +150 during x2', play(p1, p1.uid, 1, 150, 40));
await no('player writes config', setDoc(doc(p1.db, 'config', 'event'), { mult: 5 }));

console.log('gifts between players');
// p1 (bottle 1500, own [0,2]) gifts skins to p2 (bottle 250, own [0])
const send = (c, to, item, price, pay, ref, opt) => { const r = ref || doc(collection(c.db, 'pgifts')), b = writeBatch(c.db);
  b.set(r, Object.assign({ from: c.uid, fromName: 'x', to, game: 'bottle', item, price, at: serverTimestamp(), claimed: false }, opt || {}));
  if (pay !== null) b.update(W(c.db, c.uid, 'bottle'), { coins: increment(-pay), op: 'pgsend', ref: r.id, at: serverTimestamp() });
  return b.commit().then(() => r.id); };
await no('gift without paying', send(p1, p2.uid, 3, 200, null));
await no('gift paying less than its price', send(p1, p2.uid, 3, 200, 50));
await no('gift to myself', send(p1, p1.uid, 3, 200, 200));
await no('gift item 0 (free skin)', send(p1, p2.uid, 0, 200, 200));
await no('gift more than I have', send(p1, p2.uid, 3, 900000, 900000));
await no('gift as someone else', send(p1, p2.uid, 3, 200, 200, null, { from: p2.uid }));
let g1, g2; await ok('p1 gifts skin 3 (200)', send(p1, p2.uid, 3, 200, 200).then((id) => { g1 = id; }));
await ok('p1 gifts skin 3 again (200)', send(p1, p2.uid, 3, 200, 200).then((id) => { g2 = id; }));
await no('p1 reuses a gift id', send(p1, p2.uid, 3, 200, 200, doc(p1.db, 'pgifts', g1)));
await ok('p2 lists own unclaimed gifts', getDocs(query(collection(p2.db, 'pgifts'), where('to', '==', p2.uid), where('claimed', '==', false))).then((s) => { if (s.size !== 2) throw new Error('size ' + s.size); }));
await no('p1 lists all gifts', getDocs(collection(p1.db, 'pgifts')));
const take = (c, id, patch) => { const b = writeBatch(c.db);
  b.update(doc(c.db, 'pgifts', id), { claimed: true });
  b.update(W(c.db, c.uid, 'bottle'), Object.assign({ op: 'pgift', ref: id, at: serverTimestamp() }, patch)); return b.commit(); };
await no('p1 claims p2 gift', take(p1, g1, { own: arrayUnion(3) }));
await no('p2 takes skin + coins', take(p2, g1, { own: arrayUnion(3), coins: increment(200) }));
await no('p2 takes another skin', take(p2, g1, { own: arrayUnion(5) }));
await no('p2 takes coins for a skin not owned', take(p2, g1, { coins: increment(200) }));
await ok('p2 claims skin 3', take(p2, g1, { own: arrayUnion(3) }));
await no('p2 claims it twice', take(p2, g1, { own: arrayUnion(3) }));
await no('p2 takes too many coins for the duplicate', take(p2, g2, { coins: increment(999) }));
await ok('p2 gets 200 coins for the duplicate', take(p2, g2, { coins: increment(200) }));
{ const a = (await getDoc(W(p1.db, p1.uid, 'bottle'))).data(), b = (await getDoc(W(p2.db, p2.uid, 'bottle'))).data();
  const good = a.coins === 1100 && b.coins === 450 && b.own.includes(3);
  console.log('   p1 =', a.coins, ' p2 =', b.coins, b.own, good ? '(right)' : '(WRONG)'); if (!good) fails++; }
await sleep(1100);
await ok('p1 plays after gifting', play(p1, p1.uid, 1, 10, 40));

console.log('bans');
await ok('admin bans p1', setDoc(doc(A.db, 'bans', p1.uid), { reason: 'غش', at: serverTimestamp() }));
await ok('p1 sees own ban', getDoc(doc(p1.db, 'bans', p1.uid)));
await sleep(1100);
await no('banned p1 plays', play(p1, p1.uid, 1, 10, 40));
await no('banned p1 unbans self', updateDoc(doc(p1.db, 'bans', p1.uid), { reason: '' }));
await ok('admin unbans', (async () => { const { deleteDoc } = await import('firebase/firestore/lite'); await deleteDoc(doc(A.db, 'bans', p1.uid)); })());
await ok('admin reads stats', getDocs(collection(A.db, 'players')));

console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED');
for (const c of [A, F, p1, p2]) await deleteApp(c.app);
process.exit(fails ? 1 : 0);
