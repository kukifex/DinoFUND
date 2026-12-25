/* haupt.js - start, picture loop, fingers, change of scenes. A scene is an object:
     { async start(k, opt), schritt(dt), sz, kam, runter(f), zieh(f), hoch(f), ende(), demo(name) }      sz = THREE.Scene, kam = camera
   k = the context every scene gets:
     k.hud  k.ton  k.sag(text or list, { vorrang })  k.geh(scene, opt)  k.nachher(seconds, fn)  k.w = width in units (height 1000)  k.punkt(v3) -> { x, y } in units, k.strahl(x, y) -> THREE.Raycaster
   Fingers f = { id, x, y, sx, sy, vx, vy, alter (s), weg (distance), tipp, seite 0 left | 1 right child, knopf }: each one lives alone; resting palms are left out. */
import * as THREE from '../lib/three.module.js';
import { B } from './buehne.js'; import { zeit } from './stoff.js'; import { hud } from './hud.js'; import { ton } from './ton.js'; import { sag, stimmeStop } from './stimme.js';
const DF = window.DF, q = DF.q;
const SZENEN = { start: () => import('./szenen/start.js'), wahl: () => import('./szenen/wahl.js'), graben: () => import('./szenen/graben.js'), bauen: () => import('./szenen/bauen.js'), erwachen: () => import('./szenen/erwachen.js'), farbe: () => import('./szenen/farbe.js'), ritt: () => import('./szenen/ritt.js'), regal: () => import('./szenen/regal.js') };
export const k = DF.k = { hud, ton, sag, w: 1432, h: 1000, THREE, szene: null, name: '', finger: new Map(), warte: [], laeuft: false };
const canvas = document.getElementById('feld'); let blende = 1, blendZiel = 0, wechsel = null, letzte = 0, pause = false, simulation = null;

k.nachher = (s, fn) => { const o = { t: s, fn }; k.warte.push(o); return o; };
k.punkt = v => { _v.copy(v).project(k.szene.kam); return { x: (_v.x * .5 + .5) * k.w, y: (.5 - _v.y * .5) * 1000, vorn: _v.z < 1 }; };
const _v = new THREE.Vector3(), _s = new THREE.Raycaster(), _p = new THREE.Vector2();
k.strahl = (x, y) => { _p.set(x / k.w * 2 - 1, 1 - y / 500); _s.setFromCamera(_p, k.szene.kam); return _s; };
k.geh = (name, opt = {}) => { if (wechsel) { return; } wechsel = { name, opt }; blendZiel = 1; ton.spiel('wisch', { laut: .5 }); };
Object.defineProperty(k, 'wechselt', { get: () => !!wechsel });
k.beben = 0;      // shake of the camera, scenes add to it, fades by itself

async function tausche() {
    const { name, opt } = wechsel; const alt = k.szene; k.warte = []; for (const f of k.finger.values()) { f.tot = true; } hud.leer(); if (alt && alt.ende) { alt.ende(); } k.szene = null; ton.schleifenStop(); DF.nutzung.aktiv(name, opt.art);
    const m = (await SZENEN[name]()).default; k.name = name; await m.start(k, opt); k.szene = m; groesse(true); DF.sende('szene', name, opt); if (m.schritt) { m.schritt(1 / 60); } wechsel = null; blendZiel = 0; k.beben = 0;
}
function groesse(neu) { const b = window.innerWidth, h = window.innerHeight; B.gross(+q.get('b') || b, +q.get('h') || h, neu); const W = +q.get('b') || b, H = +q.get('h') || h; canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; hud.mass(W, H); k.w = hud.w; const s = k.szene; if (s && s.kam) { s.kam.aspect = W / H; s.kam.updateProjectionMatrix(); if (s.groesse) { s.groesse(); } } document.body.classList.toggle('hoch', H > W * 1.05); }

// ---------- one simulated step (tests call it too) ----------
k.schritt = dt => {
    zeit.value += dt; blende += Math.sign(blendZiel - blende) * Math.min(Math.abs(blendZiel - blende), dt * 2.9); if (wechsel && blende >= 1 && !wechsel.laeuft) { wechsel.laeuft = true; tausche().catch(e => { DF.fehler.push('Szene: ' + (e.stack || e)); wechsel = null; if (k.name !== 'start') { k.geh('start'); } }); }
    for (const w of k.warte.slice()) { w.t -= dt; if (w.t <= 0) { const i = k.warte.indexOf(w); if (i >= 0) { k.warte.splice(i, 1); w.fn(); } } }
    for (const f of k.finger.values()) { f.alter += dt; if (f.knopf && f.knopf.halten && !f.fertig) { const t = f.alter / f.knopf.halten; f.knopf.fortschritt(Math.min(1, t)); if (t >= 1) { f.fertig = true; f.knopf.fortschritt(0); f.knopf.bei(f); } } }
    k.beben *= Math.exp(-dt * 4.5); if (k.szene && !(wechsel && wechsel.laeuft)) { k.szene.schritt(dt); }
};
k.male = () => {
    if (B.ende) { B.ende.blende.value = blende * blende * (3 - 2 * blende); } const s = k.szene; if (!s || !s.sz || (wechsel && wechsel.laeuft)) { return; }
    const p = s.kam.position, x = p.x, y = p.y; if (k.beben > .001) { p.x += Math.sin(zeit.value * 71) * k.beben * .12; p.y += Math.sin(zeit.value * 83) * k.beben * .12; } s.kam.updateMatrixWorld(); if (s.vorMalen) { s.vorMalen(B.r); } B.male(s.sz, s.kam); p.x = x; p.y = y;
};
function bild(t) {
    requestAnimationFrame(bild); if (pause || k.steht) { letzte = t; return; } const ms = t - letzte; letzte = t; if (ms > 0 && k.szene && !wechsel) { B.takt(ms); } k.schritt(Math.min(.05, Math.max(.001, ms / 1000))); k.male(); if (rateAn) { rate(ms); }
}
const rateAn = q.has('bildrate'); let rz = [], rEl = null;
function rate(ms) { rz.push(ms); if (rz.length < 30) { return; } const m = rz.reduce((a, b) => a + b) / rz.length, x = Math.max(...rz); rz = []; if (!rEl) { rEl = document.body.appendChild(document.createElement('div')); rEl.style.cssText = 'position:fixed;right:8px;bottom:6px;z-index:9;font:600 15px monospace;color:#fff;text-shadow:0 0 3px #000;pointer-events:none'; } rEl.textContent = `${(1000 / m).toFixed(0)} B/s  längstes ${x.toFixed(0)} ms  Stufe ${B.stufe}  ${B.pxB}x${B.pxH}  ${B.rufe} Rufe  ${(B.dreiecke / 1000).toFixed(0)}k`; }

// ---------- fingers ----------
const mach = (id, x, y) => ({ id, x, y, sx: x, sy: y, vx: 0, vy: 0, alter: 0, weg: 0, tipp: true, seite: x < k.w / 2 ? 0 : 1, knopf: null, tot: false });
k.runter = (id, x, y, gross) => {      // x, y in units
    if (gross > 95) { return; }      // the ball of the hand
    ton.wecke(); k.letzteEingabe = zeit.value; const f = mach(id, x, y); k.finger.set(id, f); if (blendZiel > 0 || !k.szene) { f.tot = true; return; }
    const b = hud.treffer(x, y); if (b) { f.knopf = b; b.druck(); if (!b.halten) { f.fertig = true; ton.spiel(b.klang || 'knopf', { pan: x / k.w * 2 - 1 }); b.bei(f); } return; }
    if (k.szene.runter) { k.szene.runter(f); }
};
k.zieh = (id, x, y, gross) => { const f = k.finger.get(id); if (!f || f.tot) { return; } if (gross > 120 && !f.knopf) { f.tot = true; if (k.szene && k.szene.hoch) { f.tipp = false; f.handballen = true; k.szene.hoch(f); } return; } f.vx = x - f.x; f.vy = y - f.y; f.x = x; f.y = y; f.weg = Math.max(f.weg, Math.hypot(x - f.sx, y - f.sy)); if (f.weg > 34) { f.tipp = false; } if (!f.knopf && k.szene && k.szene.zieh) { k.szene.zieh(f); } };
k.hoch = id => { const f = k.finger.get(id); if (!f) { return; } k.finger.delete(id); if (f.knopf) { if (f.knopf.halten) { f.knopf.fortschritt(0); } return; } if (f.tot) { return; } if (f.alter > .8) { f.tipp = false; } if (k.szene && k.szene.hoch) { k.szene.hoch(f); } };
function finger() {
    const u = e => [e.clientX / hud.s, e.clientY / hud.s, Math.max(e.width || 0, e.height || 0)], o = { passive: false };
    window.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.eltern, .nz-schicht')) { return; } e.preventDefault(); k.runter(e.pointerId, ...u(e)); }, o);
    window.addEventListener('pointermove', e => { k.zieh(e.pointerId, ...u(e)); }, o); for (const n of ['pointerup', 'pointercancel']) { window.addEventListener(n, e => k.hoch(e.pointerId), o); }
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick', 'selectstart']) { document.addEventListener(n, e => { if (!(e.target.closest && e.target.closest('.eltern, .nz-schicht'))) { e.preventDefault(); } }, o); }
    window.addEventListener('blur', () => { for (const id of [...k.finger.keys()]) { k.hoch(id); } });
    document.addEventListener('visibilitychange', () => { pause = document.hidden; ton.schlafe(pause); if (pause) { stimmeStop(); DF.speichere(); for (const id of [...k.finger.keys()]) { k.hoch(id); } } });
}

async function los() {
    hud.start(document.getElementById('hud')); const st = { hoch: 0, spar: 3 }[DF.einst.qualitaet]; if (st != null) { B.stufe = st; B.fest = true; } if (q.has('stufe')) { B.stufe = +q.get('stufe'); B.fest = true; } if (q.has('dpr')) { B.dpr = +q.get('dpr'); } B.start(canvas, { halten: q.has('test') }); groesse(true); window.addEventListener('resize', () => groesse());
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 400); }); finger(); if (window.DF.eltern) { DF.eltern(k); }
    const d = q.get('demo'), [sn, dn] = d ? d.split('-') : ['start']; wechsel = { name: SZENEN[sn] ? sn : 'start', opt: { art: q.get('art') || undefined, land: q.get('land') || undefined, demo: dn || (d ? '1' : null) } }; blende = 1; blendZiel = 1;
    requestAnimationFrame(t => { letzte = t; bild(t); }); document.body.classList.add('bereit'); setTimeout(() => { Object.values(SZENEN).forEach(f => f().catch(() => { /* comes with its first use */ })); }, 1500); if (q.has('test')) { simulation = await import('../tests/pruefung.js'); simulation.start(k, B); }
}
DF.an('qualitaet', w => { if (w === 'auto') { B.fest = false; } else { B.setzeStufe(w === 'hoch' ? 0 : 3, true); } });
if (window.FRISCH) { window.FRISCH.start({ version: DF.VERSION, aktiv: location.protocol === 'https:', ruhig: () => k.name === 'start' && !k.finger.size && !document.querySelector('.eltern, .nz-schicht'), zeigen: () => k.name === 'start' }); }
los().catch(e => DF.fehler.push('Start: ' + (e.stack || e)));
