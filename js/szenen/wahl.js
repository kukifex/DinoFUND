/* wahl.js - which animal next? Twelve framed pictures in the museum: bones as long as it lies in the ground, alive once it is awake. Everything is open from the start.
   First touch = its name, second touch (or the shovel) = off to the dig. */
import * as THREE from '../../lib/three.module.js';
import { halle } from '../halle.js'; import { ARTEN } from '../arten.js'; import { SATZ, WISSEN } from '../texte.js'; import { B } from '../buehne.js';
const DF = window.DF; let k, S;
export default S = {
    async start(kk) {
        k = kk; S.h = await halle(k); S.sz = S.h.sz; S.kam = new THREE.PerspectiveCamera(37, k.w / 1000, .5, 120); S.t = 0; S.art = null; S.still = 0; S.b = {}; const hud = k.hud, sp = 6, bw = Math.min(252, (k.w - 90) / sp - 16), bh = bw * .78; B.ende.hell.value = .62;
        ARTEN.forEach((a, i) => { const x = (i % sp - 2.5) * (bw + 16), y = 320 + Math.floor(i / sp) * (bh + 34); S.b[a.id] = hud.knopf({ x, y, b: bw, h: bh, klasse: 'bildrahmen', farbe: a.stein, html: `<img src="img/dinos/${a.id}${DF.stand.wach[a.id] ? '' : '-k'}.webp" alt="">`, bei: () => S.nimm(a.id) }); });
        hud.knopf({ anker: 'l', x: 74, y: 74, r: 50, bild: 'haus', klasse: 'klein', bei: () => k.geh('start') }); S.los = hud.knopf({ x: 0, y: 868, r: 96, bild: 'schaufel', art: 'gruen', sicht: false, puls: true, klang: 'glocke', bei: () => S.ab() }); k.ton.schleife('museum', { laut: .5 }); k.sag(SATZ.waehlen); S.schritt(.01);
    },
    nimm(id) { S.still = 0; k.hud.keineHand(0); if (S.art === id) { S.ab(); return; } S.art = id; for (const n in S.b) { S.b[n].setz({ ein: n === id, puls: n === id }); } S.los.setz({ sicht: true }); k.sag(WISSEN[id][0], { vorrang: true }); k.ton.ruf(id, 'kurz', { laut: .6 }); },
    ab() { if (S.art) { k.geh('graben', { art: S.art }); } },
    schritt(dt) { S.t += dt; S.still += dt; S.kam.position.set(Math.sin(S.t * .08) * 3, 4.4, 15); S.kam.lookAt(Math.sin(S.t * .08) * 2.4, 4.0, -4); S.h.mitteX = 0; S.h.schritt(dt); if (S.still > 12) { S.still = 0; if (S.art) { const b = S.los; k.hud.hand({ x: b.mx, y: b.y, art: 'tipp' }); } else { const l = ARTEN.filter(a => !DF.stand.wach[a.id]), a = (l.length ? l : ARTEN)[Math.floor(Math.random() * (l.length || 12))], b = S.b[a.id]; k.hud.hand({ x: b.mx, y: b.y, art: 'tipp' }); k.sag(SATZ.waehlen); } } },
    ende() { B.ende.hell.value = 1; S.h.frei(); }
};
