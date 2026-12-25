/* stimme.js - the built-in voice: ready-made clips (stimme/s*.bin, directory stimme/index.js = DF.clips), spoken offline, built by tools/stimme/Build-Stimme.ps1.
   Never the voice of the browser: a sentence without a clip stays silent and is listed in ohneClip (the tests fail then).
     sag('Er lebt!')  sag([a, b, c]) = one of them, not the same twice   { vorrang: true } cuts off what is being said   { reihe: true } waits for its turn, however long
   Speech must fit the picture: at most one normal sentence waits, one that would come more than WARTEN ms late is dropped. */
import { ton } from './ton.js';
const DF = window.DF, WARTEN = 2600; let wo = null, buendel = {}, fertig = {}, folge = [], lauf = 0, quellen = [], redetBis = 0, wartet = null, reihe = [], letzte = {}, geladen = false;
export const ohneClip = [];
// the rules must match tools/stimme/korpus.py
const schluessel = t => t.toLowerCase().replace(/[-–—]/g, ' ').replace(/[^a-zäöüß0-9 ]/g, '').replace(/\s+/g, ' ').trim(), saetze = t => String(t).replace(/([.!?:…])\s+/g, '$1\n').split('\n').map(schluessel).filter(Boolean);
function teile(text) {
    const C = DF.clips; if (!C) { saetze(text).forEach(x => { if (!ohneClip.includes(x)) { ohneClip.push(x); } }); return null; }
    if (!wo) { wo = {}; C.b.forEach((datei, nr) => { let ab = 0; C.k[nr].split('|').forEach((x, i) => { wo[x] = [datei, ab, C.n[nr][i]]; ab += C.n[nr][i]; }); }); }
    let gut = true; const t = saetze(text).map(x => { if (!wo[x]) { gut = false; if (!ohneClip.includes(x)) { ohneClip.push(x); } } return wo[x]; }); return gut && t.length ? t : null;
}
const hole = d => { if (!buendel[d]) { buendel[d] = fetch('stimme/' + d).then(r => { if (!r.ok) { throw new Error('Stimme ' + r.status); } return r.arrayBuffer(); }); buendel[d].catch(() => { delete buendel[d]; }); } return buendel[d]; };
function clip(ac, t) { const id = t[0] + ':' + t[1]; if (fertig[id]) { return Promise.resolve(fertig[id]); } return hole(t[0]).then(b => new Promise((ok, nein) => { const p = ac.decodeAudioData(b.slice(t[1], t[1] + t[2]), ok, nein); if (p && p.catch) { p.catch(nein); } })).then(x => { fertig[id] = x; folge.push(id); if (folge.length > 60) { delete fertig[folge.shift()]; } return x; }); }
window.addEventListener('pointerdown', () => { if (geladen || !DF.clips || !DF.einst.stimme) { return; } geladen = true; DF.clips.b.forEach(d => hole(d).catch(() => { geladen = false; })); }, true);
function sprich(text) {
    const meiner = ++lauf, t = teile(text), s = ton.sprache(), ab0 = Date.now(); if (!t || !s) { redetBis = 0; return; } redetBis = Date.now() + 700 + text.length * 75;
    Promise.all(t.map(x => clip(s.ac, x))).then(b => {
        if (meiner !== lauf) { return; } if (s.ac.state !== 'running' || Date.now() - ab0 > WARTEN) { redetBis = 0; return; }
        let ab = s.ac.currentTime + .02; quellen = b.map(x => { const q = s.ac.createBufferSource(); q.buffer = x; q.connect(s.ziel); q.start(ab); ab += x.duration + .1; return q; }); redetBis = Date.now() + (ab - s.ac.currentTime) * 1000;
    }).catch(() => { if (meiner === lauf) { redetBis = 0; } });
}
export const spricht = () => Date.now() < redetBis;
export function stimmeStop() { lauf++; redetBis = 0; wartet = null; reihe = []; quellen.forEach(x => { try { x.stop(); } catch (e) { /* over */ } }); quellen = []; }
export function sag(was, opt = {}) {
    let text = was; if (Array.isArray(was)) { const id = was.join(), a = was.filter(x => x !== letzte[id]); text = a[Math.floor(Math.random() * a.length)] || was[0]; letzte[id] = text; } if (!text) { return ''; } DF.sende('sagt', text);
    if (!DF.einst.stimme) { teile(text); return text; } if (opt.vorrang) { stimmeStop(); sprich(text); } else if (opt.reihe) { teile(text); reihe.push(text); } else if (spricht()) { teile(text); wartet = { text, seit: Date.now() }; } else { sprich(text); } return text;
}
setInterval(() => { let r = spricht(); if (!r && reihe.length) { sprich(reihe.shift()); r = true; } else if (!r && wartet) { const w = wartet; wartet = null; if (Date.now() - w.seit < WARTEN) { sprich(w.text); r = true; } } ton.ducken(r); }, 60);
