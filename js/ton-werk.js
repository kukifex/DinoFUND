/* ton-werk.js - worker: computes sounds away from the picture loop. Message { nr, art, name, v } -> { nr, k: [channels], von, bis }. The same function runs without a worker if none can be started. */
import { zufall, hallAntwort, rand } from './ton-dsp.js'; import { KLAENGE, BETTEN } from './ton-klaenge.js'; import { RUFE } from './ton-rufe.js'; import { INSTRUMENTE } from './ton-instrumente.js';
const zahl = s => { let h = 7; for (const c of s) { h = (h * 31 + c.charCodeAt(0)) % 99991; } return h; };
export function rechne(a) {
    if (a.art === 'klang') { return { k: [KLAENGE[a.name].m(zahl(a.name) + a.v * 101, a.v)] }; }
    if (a.art === 'bett') { return { k: [BETTEN[a.name](zahl(a.name))], schleife: true }; }
    if (a.art === 'ruf') { const [t, w] = a.name.split(':'); return { k: [RUFE[t][w](zahl(a.name) % 900 + a.v * 53)] }; }
    if (a.art === 'inst') { const o = INSTRUMENTE[a.name].m(a.v); return { k: [o.x], von: o.von, bis: o.bis }; }
    if (a.art === 'hall') { return { k: hallAntwort(a.sr, a.v) }; }
    throw new Error('unbekannt: ' + a.art);
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
    self.onmessage = e => { const a = e.data; let o; try { o = rechne(a); } catch (f) { self.postMessage({ nr: a.nr, fehler: a.art + ' ' + a.name + ': ' + (f && f.stack || f) }); return; } o.nr = a.nr; self.postMessage(o, o.k.map(x => x.buffer)); };
}
