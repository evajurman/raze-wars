// The meeting place on Cloudflare. Each room is a Durable Object of its own, which clears itself away. See "Online play" in the README for how to put it up.
import { DurableObject } from 'cloudflare:workers'; import { Room, answer, STUN } from './signal.js';
export class Rooms extends DurableObject {
  async ask(m, open) {
    const now = Date.now(); let s = await this.ctx.storage.get('room'); if (Room.dead(s, now)) s = null;
    if (open) { if (s) return [409, {}]; s = Room.fresh(now); await this.ctx.storage.put('room', s); await this.ctx.storage.setAlarm(now + 16 * 60e3); return [200, { key:s.keys[0] }]; }
    if (!s) return [404, { why:'room' }]; const [status, a, changed] = Room.ask(s, m); if (changed) await this.ctx.storage.put('room', s); return [status, a];
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
async function ice(env) { // with a TURN key, players whose networks refuse a direct connection get a relay. Without one, or if it fails, the rest still works
  if (!env.TURN_KEY_ID || !env.TURN_KEY_TOKEN) return STUN;
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, { method:'POST', headers:{ authorization:`Bearer ${env.TURN_KEY_TOKEN}`, 'content-type':'application/json' }, body:JSON.stringify({ ttl:6 * 3600 }), signal:AbortSignal.timeout(3000) }); if (!r.ok) throw new Error('TURN ' + r.status);
    return (await r.json()).iceServers.map(q => ({ ...q, urls:[q.urls].flat().filter(u => !/:53(\?|$)/.test(u)) })).filter(q => q.urls.length); // browsers refuse port 53
  } catch (e) { console.error(e.message); return STUN; }
}
export default { fetch:(request, env) => answer(request, { origins:env.ORIGINS.split(',').map(s => s.trim()), ice:() => ice(env), room:(code, m, open) => env.ROOMS.get(env.ROOMS.idFromName(code)).ask(m, open) }) };
