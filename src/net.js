// Finding the other player and talking to them. A room code gets two browsers introduced (server/signal.js), then WebRTC connects them directly.
const SIGNAL = 'https://raze-wars-rooms.evajurman.workers.dev'; // where server/worker.js is running. On localhost, serve.mjs does the same job
const LOCAL = location.hostname === 'localhost', AT = LOCAL ? '/signal' : SIGNAL, SLOW = 20000, WAIT = 15 * 60e3;
export const ready = () => !!AT && typeof RTCPeerConnection === 'function';
export const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', tidy = t => [...String(t).toUpperCase()].filter(c => LETTERS.includes(c)).slice(0, 5).join('');
export class Trouble extends Error {} // the message is fit to show
export function beat(ms, fn) { // a timer that keeps time in a tab nobody is looking at, where the ordinary ones slow to a crawl. Gives back a way to stop it
  const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms})`])), w = new Worker(url); w.onmessage = fn; return () => { w.terminate(); URL.revokeObjectURL(url); }; }
const SAY = { room:'No room has that code. It may have closed', full:'That room already has two players', busy:'No free rooms just now. Try again in a minute' };
async function ask(m) {
  let r, a; try { r = await fetch(AT, { method:'POST', body:JSON.stringify(m), signal:AbortSignal.timeout(10000) }); a = await r.json(); } catch { throw new Trouble('The room server did not answer. Check your connection'); } // plain text on purpose: it saves the browser asking permission first
  if (!r.ok) throw new Trouble(SAY[a?.why] ?? 'The room server said no'); return a;
}
export class Line { // one connection. talk() always arrives, in order. send() may not arrive at all, but never holds anything up
  constructor() { this.onTalk = this.onText = this.onClose = this.onCode = () => {}; this.gone = false; }
  async host() { const { code, key, ice } = await ask({ do:'open' }); if (this.gone) return; this.code = code; this.onCode(code); const [offer] = await this.take(code, key, 2000, WAIT, 'Nobody joined, so the room closed'); await this.meet(ice, async pc => { await pc.setRemoteDescription(JSON.parse(offer)); await pc.setLocalDescription(); await this.reply(pc, code, key); }); }
  async join(code) { const { key, ice } = await ask({ do:'join', code }); if (this.gone) return; this.code = code; await this.meet(ice, async pc => { await pc.setLocalDescription(); await this.reply(pc, code, key); const [a] = await this.take(code, key, 800, SLOW, 'The other player did not answer'); await pc.setRemoteDescription(JSON.parse(a)); }); }
  async meet(ice, shake) {
    if (this.gone) throw new Trouble('Cancelled'); const pc = this.pc = new RTCPeerConnection({ iceServers:ice }), open = c => new Promise(ok => c.onopen = ok); this.sure = pc.createDataChannel('talk', { negotiated:true, id:0 }); this.fast = pc.createDataChannel('fight', { negotiated:true, id:1, ordered:false, maxRetransmits:0 });
    this.sure.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') this.onTalk(m); }; this.fast.onmessage = e => { if (typeof e.data === 'string' && e.data.length < 4000) this.onText(e.data); }; this.sure.onclose = () => this.close(); const both = Promise.all([open(this.sure), open(this.fast)]);
    let t; const failed = new Promise((_, no) => { const give = () => no(new Trouble('The two networks would not connect to each other')); t = setTimeout(give, SLOW * 1.5); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { give(); this.close(); } }; this.stop = () => no(new Trouble('Cancelled')); }); failed.catch(() => {});
    try { await Promise.race([shake(pc).then(() => both), failed]); } finally { clearTimeout(t); } this.open = true;
  }
  async reply(pc, code, key) { // wait until the browser has listed every way to reach it, but not for long, then send them all at once
    if (pc.iceGatheringState !== 'complete') await new Promise(ok => { const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); await ask({ do:'send', code, key, text:JSON.stringify(pc.localDescription) }); }
  take(code, key, every, most, late) { // keep looking until something has been left for us
    return new Promise((ok, no) => { const t0 = Date.now(); let busy = false, missed = 0; const end = (f, v) => { stop(); f(v); }, stop = beat(every, async () => { if (busy) return; if (this.gone) return end(no, new Trouble('Cancelled')); if (Date.now() - t0 > most) return end(no, new Trouble(late)); busy = true; try { const { texts } = await ask({ do:'take', code, key }); missed = 0; if (texts.length) end(ok, texts); } catch (e) { if (++missed > 3) end(no, e); } busy = false; }); }); }
  talk(m) { if (this.sure?.readyState === 'open') this.sure.send(JSON.stringify(m)); }
  send(t) { if (this.fast?.readyState === 'open' && this.fast.bufferedAmount < 20000) this.fast.send(t); }
  close() { if (this.gone) return; this.gone = true; this.stop?.(); const was = this.open; this.open = false; setTimeout(() => this.pc?.close(), 150); /* a last goodbye needs a moment to leave */ if (was) this.onClose(); }
}
