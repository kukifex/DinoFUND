/* werkbank - looks at the animals without the game (developer page, not offline).
   ?art=tyrannosaurus&ansicht=seite,vorn,hinten,kopf&wach=1|0&b=600&h=420&spalten=2   pictures go to /_bild/<name>.png
   &tat=bruellen&bilder=8&bis=2.4   film strip of a deed;  &tempo=3 = walking;  &a=#..&bb=#..&muster=0 */
import * as THREE from '../lib/three.module.js';
import { B } from '../js/buehne.js'; import { ort, zeit, stoff } from '../js/stoff.js'; import { ladeDino, Dino, hautTextur } from '../js/dino.js';
const q = new URLSearchParams(location.search), g = (n, s) => q.get(n) == null ? s : q.get(n), fehler = [];
window.onerror = (m, d, z) => { fehler.push(m + ' ' + d + ':' + z); }; const kon = console.error; console.error = (...a) => { fehler.push(a.map(String).join(' ').slice(0, 1500)); kon(...a); };
const melde = o => fetch('/_bericht', { method: 'POST', body: JSON.stringify(Object.assign({ fertig: true, fehler }, o)) });
(async () => {
    const b = +g('b', 640), h = +g('h', 440), art = g('art', 'tyrannosaurus'), leinwand = document.getElementById('feld'); leinwand.style.width = b + 'px'; leinwand.style.height = h + 'px'; B.fest = true; B.dpr = +g('dpr', 1); B.stufe = 0; B.start(leinwand, { halten: true }); B.gross(b, h, true);
    const sz = new THREE.Scene(), d = await ladeDino(art); sz.environment = B.umgebung('#8fb2cf', '#d9cdb0', '#4a3826', [{ p: [6, 8, 5], b: 7, h: 6, f: '#fff0d0', s: 3 }]); sz.background = new THREE.Color('#8b8f88'); sz.environmentIntensity = +g('umg', .55);
    ort({ art: 0, sonne: new THREE.Vector3(.45, .8, .55), dunst: [0, 0], kanteS: .3 }); const sonne = new THREE.DirectionalLight('#fff0d8', 3.1); sonne.position.set(.45, .8, .55).multiplyScalar(30); sonne.castShadow = true; const L = d.laenge * .7; Object.assign(sonne.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 1, far: 80 }); sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.bias = -.0006; sonne.shadow.normalBias = .03; sz.add(sonne);
    const bo = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), stoff({ color: '#8a7a62', roughness: .95 })); bo.rotation.x = -PI2; bo.receiveShadow = true; if (!d.modus) { sz.add(bo); }
    const t = new Dino(d, { immer: true }); sz.add(t.wurzel); t.wach = +g('wach', 1); if (q.has('a')) { t.farben({ a: g('a'), b: g('bb'), muster: +g('muster', 0) }); }
    while (!hautTextur().image) { await new Promise(r => setTimeout(r, 30)); }
    const M = new THREE.Vector3((d.vorn + d.hinten) / 2, d.kasten[1][1] * .5 + d.kasten[0][1] * .5, 0), kopf = d.gelenke[d.nr.kopf].p, kam = new THREE.PerspectiveCamera(28, b / h, .05, 300);
    const sicht = { seite: [0, .12, 1], links: [0, .12, -1], vorn: [1, .12, .16], hinten: [-1, .2, .25], schraeg: [.8, .28, .75], schraegh: [-.8, .35, .7], oben: [.02, 1, .15], kopf: [.75, .1, .8, 'k'], kopfs: [.1, .05, 1, 'k'], kopfv: [1, .05, .12, 'k'], fuss: [.7, .35, .9, 'f'], hand: [.5, .1, .9, 'h'] };
    const strip = [], bilder = +g('bilder', 1), tat = g('tat'), bis = +g('bis', 2.4), tempo = +g('tempo', 0), namen = g('ansicht', 'seite,vorn').split(','); let n = 0;
    const gesamt = document.createElement('canvas'), alle = bilder > 1 ? bilder : namen.length, sp = +g('spalten', Math.min(alle, 2)); gesamt.width = b * sp; gesamt.height = h * Math.ceil(alle / sp); const c = gesamt.getContext('2d');
    const nimm = (name) => { const s = sicht[name], v = new THREE.Vector3(s[0], s[1], s[2]).normalize(), wp = t.wurzel.position; let z = M.clone(), w = d.laenge / 2 / Math.tan(kam.fov * PI2 / 90 * .5) / Math.min(kam.aspect, 1.65) * 1.12; if (name === 'vorn' || name === 'hinten') { w *= .78; } if (s[3]) { const kl = d.kopfl || (d.vorn - kopf[0]); z = s[3] === 'k' ? new THREE.Vector3(kopf[0] + kl * .42, kopf[1], 0) : new THREE.Vector3(...d.gelenke[d.nr[s[3] === 'f' ? 'hf_r' : 'vf_r']].p); w = kl * +g('nah', 4.2); } z.add(wp); kam.position.copy(z).addScaledVector(v, w); if (!s[3] && !d.modus) { kam.position.y = Math.max(kam.position.y, .4); } kam.lookAt(z); B.male(sz, kam); c.drawImage(leinwand, (n % sp) * b, Math.floor(n / sp) * h, b, h); n++; };
    const dt = 1 / 60; for (let i = 0; i < 60; i++) { t.lauf.tempo = tempo; t.wurzel.position.x += tempo * dt; t.schritt(dt); }
    const wachF = q.has('wachbis'); if (tat && TAT(tat)) { t.lauf.tu(tat); }
    if (bilder > 1) { for (let i = 0; i < bilder; i++) { if (wachF) { t.wach = i / (bilder - 1); } nimm(namen[0]); for (let k = 0; k < Math.round(bis / (bilder - 1) / dt); k++) { t.wurzel.position.x += tempo * dt; zeit.value += dt; t.schritt(dt); } } } else { if (q.has('lid')) { t.lauf.lidZu = +g('lid'); t.schritt(dt); } namen.forEach(nimm); }
    const blob = await new Promise(r => gesamt.toBlob(r, 'image/png')); await fetch('/_bild/' + g('name', art) + '.png', { method: 'POST', body: blob }); melde({ rufe: B.rufe, dreiecke: B.dreiecke });
})().catch(e => { fehler.push(String(e.stack || e)); melde({}); });
const PI2 = Math.PI / 2; const TAT = n => !!n;
