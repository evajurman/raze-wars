// The meeting place for online play. Two browsers leave each other one message each here (how to reach me), then talk directly and never come back. No fight goes through it.
// The same code runs on Cloudflare (worker.js) and in the local server (../serve.mjs). Everything is a POST with JSON in it:
//   { do:'open' } -> { code, key, ice }     { do:'join', code } -> { key, ice }     { do:'send', code, key, text } -> {}     { do:'take', code, key } -> { texts, joined }
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', LIFE = 15 * 60e3, LONGEST = 16000, MOST = 4; // no vowels, so no code is ever a word
const pick = (n, from) => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => from[v % from.length]).join('');
export const isCode = c => typeof c === 'string' && c.length === 5 && [...c].every(q => LETTERS.includes(q));
export class Room { // what one room remembers. `s` is plain data, so it can be stored
  static fresh(now) { return { born:now, keys:[pick(24, LETTERS), null], box:[[], []] }; }
  static dead(s, now) { return !s || now - s.born > LIFE; }
  static ask(s, m) { // [status, answer, changed]
    if (m.do === 'join') { if (s.keys[1]) return [409, { why:'full' }]; s.keys[1] = pick(24, LETTERS); return [200, { key:s.keys[1] }, true]; }
    const me = typeof m.key === 'string' ? s.keys.indexOf(m.key) : -1; if (me < 0) return [403, { why:'key' }];
    if (m.do === 'send') { const to = s.box[1 - me]; if (typeof m.text !== 'string' || m.text.length > LONGEST || to.length >= MOST) return [400, { why:'text' }]; to.push(m.text); return [200, {}, true]; }
    if (m.do === 'take') { const texts = s.box[me]; s.box[me] = []; return [200, { texts, joined:!!s.keys[1] }, texts.length > 0]; }
    return [400, { why:'do' }];
  }
}
export async function answer(request, { origins, room, ice }) { // room(code, m, open) asks one room, and gives [status, answer]. ice() lists the servers that help two browsers find each other
  const from = request.headers.get('origin') ?? '', ok = origins.includes(from), head = { 'content-type':'application/json', 'cache-control':'no-store', vary:'origin', ...(ok && { 'access-control-allow-origin':from }) }, say = (status, body) => new Response(JSON.stringify(body), { status, headers:head });
  if (!ok) return say(403, { why:'origin' }); if (request.method !== 'POST') return say(405, { why:'method' });
  let m; try { const t = await request.text(); if (t.length > LONGEST * 2) return say(413, { why:'size' }); m = JSON.parse(t); } catch { return say(400, { why:'json' }); } if (!m || typeof m !== 'object') return say(400, { why:'json' });
  if (m.do === 'open') { for (let i = 0; i < 5; i++) { const code = pick(5, LETTERS), [status, a] = await room(code, m, true); if (status === 200) return say(200, { code, key:a.key, ice:await ice() }); } return say(503, { why:'busy' }); }
  if (!['join', 'send', 'take'].includes(m.do)) return say(400, { why:'do' }); if (!isCode(m.code)) return say(404, { why:'room' });
  const [status, a] = await room(m.code, m, false); return say(status, status === 200 && m.do === 'join' ? { ...a, ice:await ice() } : a);
}
export const STUN = [{ urls:'stun:stun.cloudflare.com:3478' }]; // tells a browser its own address as seen from outside
export function memory(now = Date.now) { // rooms in a plain Map, for the local server and the tests
  const all = new Map(); return async (code, m, open) => { for (const [k, s] of all) if (Room.dead(s, now())) all.delete(k); if (open) { if (all.has(code)) return [409, {}]; const s = Room.fresh(now()); all.set(code, s); return [200, { key:s.keys[0] }]; } const s = all.get(code); return s ? Room.ask(s, m) : [404, { why:'room' }]; };
}
