/* ton.js - everything one hears except the words: noises, animal voices, places, music. Nothing is loaded, everything is computed: ton-werk.js (a worker) makes the samples, this file mixes and plays them.
     ton.wecke()                                   first touch
     ton.spiel(name, { laut 0..1, pan -1..1, tempo, schwer 0..1 (schritt) })      names: ton.namen().klaenge
     ton.schleife(name, { laut, tempo }) -> { setze({ laut, tempo }), stop() }    names: ton.namen().schleifen;   ton.schleifenStop()
     ton.ruf(art, 'bruellen' | 'kurz' | 'freude', { laut, pan, tempo }) -> seconds
     ton.musik(name | null, { art, land, bpm })    start graben bauen farbe ritt = endless; erwachen = 16 s, eyes open at 9.0; feier = 6 s on top of the running piece, which comes back
     ton.musikStufe(0..1)                          layers of 'bauen'
     ton.vorbereiten(art) -> Promise               computes voice and awakening of an animal in advance (done by itself when a scene 'bauen' or 'erwachen' starts)
     ton.sprache() -> { ac, ziel }, ton.ducken(bool), ton.schlafe(bool)
   Paths: noises, places, music, voice -> own strip -> gentle compressor -> soft limit. Three halls: concert (music), museum, nature. */
import { ORTE } from './ton-orte.js'; import { macheStueck, TIERE } from './ton-musik.js';
const { min, max, random, pow, abs, floor, round, tanh } = Math, DF = window.DF || (window.DF = { einst: { ton: true, musik: true }, fehler: [], an() { } }), SR = 48000, zw = (a, b) => a + (b - a) * random();
// number of variants of each noise (the recipes themselves live in the worker: ton-klaenge.js, the test compares both lists)
const V = { knopf: 3, wisch: 3, pinsel: 6, sand: 4, rieseln: 4, pusten: 3, fund: 4, knochenfrei: 4, knochenhoch: 2, klick: 4, wackel: 3, schwer: 2, licht: 1, wachsen: 1, atem: 3, blinzeln: 2, schuetteln: 2, schritt0: 4, schritt1: 4, schritt2: 4, landung: 3, sprung: 3, farbe: 4, farbewelle: 2, biss: 4, ast: 4, platsch: 3, spritzer: 4, flattern: 3, fluegel: 3, blase: 4, beben: 2, feier: 1, stern: 5, tor: 1, glocke: 1, a_vogel: 8, a_ruf: 6, a_frosch: 5, a_grille: 4, a_tropfen: 5, a_grollen: 3, a_blubb: 4, a_zischen: 3, a_welle: 4, a_moewe: 4, a_boe: 4, a_tick: 2, a_knarren: 3, a_wal: 3, a_leuchten: 5 };
const SOFORT = ['knopf', 'wisch', 'stern', 'fund', 'pinsel', 'sand', 'klick', 'wackel', 'knochenfrei', 'pusten', 'rieseln', 'knochenhoch', 'schwer', 'farbe', 'spritzer', 'blinzeln', 'schritt0', 'schritt1', 'schritt2'];
// sampled notes: lowest, highest, distance of the samples, sustained? (same numbers as in ton-instrumente.js, checked by the test)
const INST = { streicher: [36, 88, 4, 1], horn: [40, 77, 4, 1], blech: [40, 79, 4, 1], floete: [60, 96, 4, 1], klarinette: [48, 86, 4, 1], fagott: [34, 67, 4, 1], oboe: [58, 86, 4, 1], chor: [48, 84, 4, 1], harfe: [36, 96, 4], pizz: [34, 84, 4], marimba: [40, 92, 4], xylo: [52, 98, 4], glocken: [67, 103, 4], celesta: [55, 98, 4], pauke: [36, 55, 3], trommel: [0, 3, 1], tek: [0, 1, 1], shaker: [0, 2, 1], block: [0, 3, 1], knochen: [0, 2, 1], triangel: [0, 0, 1], becken: [0, 1, 1], schwell: [0, 0, 1], grosse: [0, 0, 1] };
const probe = (inst, midi) => { const [u, o, r] = INST[inst]; let m = midi; while (m > o + r) { m -= 12; } while (m < u - r) { m += 12; } return [min(u + r * round((min(o, max(u, m)) - u) / r), o), m]; };
const STUFEN = [-1, .10, .34, .58, .82], PEGEL = { klang: 1, ort: .74, musik: .68, stimme: 1.1 }, GRENZE = { klang: 13, ereignis: 5, musik: 25 };

// ---------- the workshop: one job after the other, urgent ones first; finished samples stay (the oldest go when there is too much) ----------
const lager = new Map(), offen = new Map(); let schlange = [], werk = null, inArbeit = 0, nr = 0, bytes = 0, rechneHier = null; const MAXBYTES = 85e6;
const key = (art, name, v = 0) => art + '|' + name + '|' + v;
function werkStart() {
    if (werk || rechneHier) { return; } const hier = () => { werk = null; inArbeit = 0; rechneHier = import('./ton-werk.js').then(m => m.rechne); for (const j of offen.values()) { if (!schlange.includes(j)) { schlange.push(j); } } weiter(); };
    try { werk = new Worker(new URL('./ton-werk.js', import.meta.url), { type: 'module' }); werk.onmessage = e => fertig(e.data); werk.onerror = e => { if (e.preventDefault) { e.preventDefault(); } hier(); }; } catch (e) { hier(); }
}
function weiter() {
    while (inArbeit < 2 && schlange.length) { let b = 0; for (let i = 1; i < schlange.length; i++) { if (schlange[i].eile > schlange[b].eile) { b = i; } } const j = schlange.splice(b, 1)[0]; inArbeit++; if (werk) { werk.postMessage({ nr: j.nr, art: j.art, name: j.name, v: j.v, sr: j.sr }); } else { rechneHier.then(r => setTimeout(() => { let o; try { o = r(j); } catch (e) { o = { fehler: String(e) }; } o.nr = j.nr; fertig(o); }, 30)); } }
}
function fertig(o) {
    inArbeit--; let j = null; for (const x of offen.values()) { if (x.nr === o.nr) { j = x; } } if (!j) { weiter(); return; } offen.delete(j.key);
    if (o.fehler) { DF.fehler.push('Ton ' + o.fehler); j.ok(null); weiter(); return; }
    const sr = j.sr || SR, buf = new AudioBuffer({ length: o.k[0].length, numberOfChannels: o.k.length, sampleRate: sr }); o.k.forEach((x, i) => buf.copyToChannel(x, i)); const e = { buf, von: o.von == null ? null : o.von / sr, bis: o.bis == null ? null : o.bis / sr, zuletzt: performance.now(), g: buf.length * o.k.length * 4 }; lager.set(j.key, e); bytes += e.g;
    if (bytes > MAXBYTES) { const alt = [...lager].filter(([, x]) => performance.now() - x.zuletzt > 45000).sort((a, b) => a[1].zuletzt - b[1].zuletzt); for (const [k, x] of alt) { if (bytes < MAXBYTES * .8) { break; } lager.delete(k); bytes -= x.g; } }
    j.ok(e); weiter();
}
// eile: 0 in advance .. 9 needed now
function hole(art, name, v = 0, eile = 5, sr = 0) { const k = key(art, name, art === 'hall' ? sr : v), da = lager.get(k); if (da) { da.zuletzt = performance.now(); return Promise.resolve(da); } let j = offen.get(k); if (j) { j.eile = max(j.eile, eile); return j.p; } j = { key: k, art, name, v, sr, eile, nr: ++nr }; j.p = new Promise(ok => { j.ok = ok; }); offen.set(k, j); werkStart(); schlange.push(j); weiter(); return j.p; }
const da = (art, name, v) => { const e = lager.get(key(art, name, v)); if (e) { e.zuletzt = performance.now(); } return e; };

// ---------- one sound desk (the game has one; the tests build their own on an OfflineAudioContext) ----------
export function baueTon(fest = null) {
    let ac = fest, P = null, geduckt = false, schlaeft = false, ortHall = 'halle', stueck = null, wunsch = null, stufe = 0, rufBis = 0, vorrat = false, geweckt = -1e9; const schleifen = new Set(), an = { klang: [], ereignis: [], musik: [] }, letzteV = {}, letzteT = {};
    // before the first touch the clock stands still: single noises are dropped then, otherwise they would all come at once
    const taub = () => !fest && ac.state !== 'running' && performance.now() - geweckt > 700;
    const jetzt = () => ac.currentTime, ein = n => (DF.einst[n] === false ? 0 : 1);
    function anlage() {
        if (P) { return true; } if (!ac) { const K = window.AudioContext || window.webkitAudioContext; if (!K) { return false; } try { ac = new K({ latencyHint: 'interactive' }); } catch (e) { try { ac = new K(); } catch (f) { return false; } } }
        const G = (g = 1) => { const x = ac.createGain(); x.gain.value = g; return x; }; P = { summe: G(), klang: G(ein('ton') * PEGEL.klang), ort: G(ein('ton') * PEGEL.ort), musik: G(ein('musik') * PEGEL.musik), stimme: G(PEGEL.stimme), dKlang: G(), dOrt: G(), dMusik: G(), musikHall: G(), halle: G(), natur: G() };
        const k = ac.createDynamicsCompressor(); k.threshold.value = -15; k.knee.value = 14; k.ratio.value = 3; k.attack.value = .004; k.release.value = .22; const nach = G(.78), w = ac.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = abs(x); c[i] = Math.sign(x) * (a < .6 ? a : .6 + .34 * tanh((a - .6) / .34)); } w.curve = c;
        P.klang.connect(P.dKlang); P.dKlang.connect(P.summe); P.ort.connect(P.dOrt); P.dOrt.connect(P.summe); const eq = (art, f, g) => { const b = ac.createBiquadFilter(); b.type = art; b.frequency.value = f; b.gain.value = g; b.Q.value = .7; return b; }, e1 = eq('peaking', 190, -4), e2 = eq('highshelf', 2300, 3.5); P.musik.connect(e1); e1.connect(e2); e2.connect(P.dMusik);      // clearer on small speakers
         P.dMusik.connect(P.summe); P.stimme.connect(P.summe); P.summe.connect(k); k.connect(nach); nach.connect(w); w.connect(ac.destination);
        for (const [n, ziel, v] of [['musikHall', P.musik, { lang: 2.3, dunkel: 5200, vor: .018, tief: 170, saat: 3 }], ['halle', P.klang, { lang: 2.7, dunkel: 3600, vor: .022, tief: 200, saat: 9 }], ['natur', P.klang, { lang: 1.7, dunkel: 2400, vor: .035, tief: 220, saat: 15 }]]) { hole('hall', n, v, 7, ac.sampleRate).then(e => { if (!e) { return; } const f = ac.createConvolver(); f.normalize = false; f.buffer = e.buf; P[n].connect(f); f.connect(ziel); }); }
        if (!fest) { setInterval(() => takt(), 120); } return true;
    }
    const sanft = (p, v, t = .08) => { const n = jetzt(); p.cancelScheduledValues(n); p.setTargetAtTime(v, n, t); };
    // room for one more: thins the list, takes the quietest old one out if it is full
    function platz(art, t, bis, laut, g, q, grenze = GRENZE[art]) { const L = an[art]; for (let i = L.length - 1; i >= 0; i--) { if (L[i].bis <= jetzt()) { L.splice(i, 1); } } const gl = L.filter(x => x.t <= t + .02 && x.bis > t); if (gl.length >= grenze) { if (art !== 'klang') { return false; } let s = gl[0], w = 1e9; for (const x of gl) { const y = x.laut * (.25 + max(0, x.bis - t) / (x.bis - x.t)); if (y < w) { w = y; s = x; } } if (w > laut * 1.3) { return false; } aus(s, t); L.splice(L.indexOf(s), 1); } L.push({ t, bis, laut, g, q }); return true; }
    function aus(s, t) { try { s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, .015); s.q.stop(t + .1); } catch (e) { /* over */ } }
    // one sample -> gain -> place left/right -> goal (+ hall)
    function quelle(e, { t, g, pan, rate, ziel, hall, hallG, ende }) { const q = ac.createBufferSource(); q.buffer = e.buf; q.playbackRate.value = rate; const v = ac.createGain(); v.gain.value = g; q.connect(v); let l = v, p = null; if (pan) { p = ac.createStereoPanner(); p.pan.value = max(-1, min(1, pan)); v.connect(p); l = p; } l.connect(ziel); let h = null; if (hall && hallG) { h = ac.createGain(); h.gain.value = hallG; l.connect(h); h.connect(hall); } q.onended = () => { try { q.disconnect(); v.disconnect(); if (p) { p.disconnect(); } if (h) { h.disconnect(); } } catch (x) { /* gone */ } if (ende) { ende(); } }; q.start(t); return { q, v }; }
    function variante(name) { const n = V[name]; let v = floor(random() * n); if (n > 1 && v === letzteV[name]) { v = (v + 1 + floor(random() * (n - 1))) % n; } if (!lager.has(key('klang', name, v))) { for (let i = 0; i < n; i++) { if (lager.has(key('klang', name, i))) { hole('klang', name, v, 3); v = i; break; } } } letzteV[name] = v; return v; }

    function spiel(name, o = {}) {
        if (name === 'schritt') { const s = o.schwer == null ? .7 : o.schwer, i = s < .28 ? 0 : s < .72 ? 1 : 2; return spiel('schritt' + i, { ...o, tempo: (o.tempo || 1) * (1 + ([0, .5, 1][i] - s) * .35) }); }
        if (!V[name]) { DF.fehler.push('Ton: Klang fehlt ' + name); return; } if (!ein('ton') || schlaeft || !anlage() || taub()) { return; } const t = o.t == null ? jetzt() : o.t, laut = o.laut == null ? 1 : max(0, min(1.5, o.laut)); if (laut < .01 || (t - (letzteT[name] == null ? -9 : letzteT[name]) < .022 && t >= letzteT[name])) { return; } letzteT[name] = t;
        const v = o.v == null ? variante(name) : o.v, los = (e, spaet) => { if (!e) { return; } const t1 = max(t, jetzt()) + .001, rate = (o.tempo || 1) * (o.v == null ? zw(.965, 1.035) : 1), g = laut * (o.v == null ? zw(.9, 1) : 1); if (t1 - t > spaet) { return; } const r = quelle(e, { t: t1, g, pan: o.pan || 0, rate, ziel: P.klang, hall: P[ortHall], hallG: ortHall === 'halle' ? .20 : .10 }); if (!platz('klang', t1, t1 + e.buf.duration / rate, laut, r.v, r.q)) { r.q.stop(); } };
        const e = da('klang', name, v); if (e) { los(e, 1); } else { hole('klang', name, v, 9).then(x => los(x, .18)); }
    }
    const DAUER = { bruellen: 3.3, kurz: .9, freude: 1.7 };
    function ruf(art, was = 'bruellen', o = {}) {
        if (!TIERE[art]) { DF.fehler.push('Ton: Stimme fehlt ' + art); return 0; } if (!DAUER[was]) { was = 'kurz'; } if (!ein('ton') || schlaeft || !anlage() || taub()) { return DAUER[was]; } const t = o.t == null ? jetzt() : o.t, laut = o.laut == null ? 1 : o.laut, n = art + ':' + was, v = was === 'bruellen' ? 0 : floor(random() * 2), w = lager.has(key('ruf', n, v)) ? v : 0;
        const los = e => { if (!e) { return; } const t1 = max(t, jetzt()) + .001; if (t1 - t > .5) { return; } const rate = (o.tempo || 1) * (o.t == null ? zw(.965, 1.03) : 1), r = quelle(e, { t: t1, g: laut, pan: (o.pan || 0) * .7, rate, ziel: P.klang, hall: P[ortHall], hallG: ortHall === 'halle' ? .28 : .16 }); platz('klang', t1, t1 + e.buf.duration / rate, laut * 3, r.v, r.q); if (was === 'bruellen' && laut > .5) { rufBis = t1 + e.buf.duration * .8; mischen(); } };
        const e = da('ruf', n, w); if (e) { los(e); if (w !== v || was !== 'bruellen') { hole('ruf', n, v, 1); } return e.buf.duration; } hole('ruf', n, 0, 9).then(los); return DAUER[was];
    }
    let gemischt = ''; function mischen() { if (!P) { return; } const r = jetzt() < rufBis, m = (geduckt ? 1 : 0) + (r ? 2 : 0) + ''; if (m === gemischt) { return; } gemischt = m; sanft(P.dMusik.gain, geduckt ? .34 : r ? .55 : 1, geduckt || r ? .07 : .3); sanft(P.dOrt.gain, geduckt ? .5 : r ? .7 : 1, .12); sanft(P.dKlang.gain, geduckt ? .62 : 1, geduckt ? .06 : .2); }

    // ---------- places ----------
    function schleife(name, o = {}) {
        const D = ORTE[name]; if (!D) { DF.fehler.push('Ton: Schleife fehlt ' + name); return { setze() { }, stop() { } }; } const s = { name, laut: o.laut == null ? 1 : o.laut, tempo: o.tempo || 1, tot: false, q: [], ev: [], g: null, naechst: 0 }; if (D.raum) { ortHall = D.raum; }
        s.h = { setze(x) { if (s.tot) { return; } if (x.laut != null) { s.laut = max(0, min(1.6, x.laut)); if (s.g) { sanft(s.g.gain, s.laut, .07); } } if (x.tempo != null) { s.tempo = x.tempo; for (const q of s.q) { sanft(q.q.playbackRate, q.r * max(.4, min(2.2, D.mono ? .7 + .45 * s.tempo : s.tempo)), .1); } if (s.f) { sanft(s.f.frequency, hell(s.tempo), .1); } } }, stop(z = .5) { if (s.tot) { return; } s.tot = true; schleifen.delete(s); if (!s.g) { return; } const t = jetzt(); s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, z / 3); for (const q of s.q) { try { q.q.stop(t + z * 1.6 + .05); } catch (e) { /* not started */ } } s.weg = t + z * 1.6 + 5; const g = s.g; if (!fest) { setTimeout(() => { try { g.disconnect(); s.lagen.forEach(x => x.disconnect()); } catch (e) { /* gone */ } }, (z * 1.6 + .3) * 1000); } } };
        const hell = v => 900 + 5200 * min(1.4, v); if (!anlage()) { return s.h; } s.D = D; schleifen.add(s); s.g = ac.createGain(); s.g.gain.value = 0; s.g.connect(D.mono ? P.klang : P.ort); s.g.gain.setTargetAtTime(s.laut, jetzt(), D.mono ? .05 : .45);
        // three depths: near dry and bright, middle softer with some hall, far dull and mostly hall
        const F = (f, dr, na) => { const e = ac.createBiquadFilter(); e.type = 'lowpass'; e.frequency.value = f; e.Q.value = .5; const d = ac.createGain(); d.gain.value = dr; e.connect(d); d.connect(s.g); const h = ac.createGain(); h.gain.value = na; e.connect(h); h.connect(s.gH); return e; }; s.gH = ac.createGain(); s.gH.connect(P[D.raum || ortHall]); s.gH.gain.value = PEGEL.ort * ein('ton'); s.lagen = [s.gH];
        if (D.ereignisse.length) { s.e = { nah: F(9000, .9, .05), mittel: F(4200, .62, .28), fern: F(1500, .42, .75) }; s.lagen.push(...Object.values(s.e)); } let ziel = s.g; if (D.mono || name === 'wind') { s.f = ac.createBiquadFilter(); s.f.type = 'lowpass'; s.f.frequency.value = hell(s.tempo); s.f.connect(s.g); ziel = s.f; s.lagen.push(s.f); }
        D.betten.forEach(([b, g, r]) => hole('bett', b, 0, 8).then(e => { if (!e || s.tot) { return; } for (const seite of [-1, 1]) { const q = ac.createBufferSource(), v = ac.createGain(), p = ac.createStereoPanner(), r1 = r * (1 + seite * .017); q.buffer = e.buf; q.loop = true; q.playbackRate.value = r1 * (D.mono ? .7 + .45 * s.tempo : s.tempo); v.gain.value = 0; v.gain.setTargetAtTime(g, jetzt(), D.mono ? .02 : .3); p.pan.value = seite * .65; q.connect(v); v.connect(p); p.connect(ziel); q.start(jetzt(), random() * e.buf.duration); s.q.push({ q, v, r: r1, g }); } }));
        s.ev = D.ereignisse.map(e => ({ e, t: jetzt() + (e.takt ? 1 : zw(.15, 1) * e.alle[1] * .7), rest: 0 })); if (!fest) { D.ereignisse.forEach(e => { if (e.k === 'ruf') { return; } const n = V[e.k]; for (let i = 0; i < n; i++) { hole('klang', e.k, i, i < 2 ? 4 : 1); } }); } return s.h;
    }
    const FERN = ['parasaurolophus', 'brachiosaurus', 'triceratops', 'iguanodon', 'stegosaurus', 'ankylosaurus', 'pachycephalosaurus'];
    function ereignisse(s, bis) {
        for (const x of s.ev) { const e = x.e; let schutz = 0; while (x.t < bis && schutz++ < 400) {
            const t = x.t; if (!x.rest) { x.rest = floor(zw(e.folge[0], e.folge[1] + .999)); x.pan = zw(-.85, .85); x.v = floor(random() * (V[e.k] || 1)); x.rate = zw(...e.rate); x.g = zw(...e.laut); } let b = null; if (e.k === 'ruf') { const n = FERN[floor(random() * FERN.length)] + ':' + (random() < .6 ? 'kurz' : 'bruellen'); b = da('ruf', n, 0); if (!b && !fest) { hole('ruf', n, 0, 0); } } else { if (e.takt) { x.v = (x.v + 1) % V[e.k]; } b = da('klang', e.k, x.v) || da('klang', e.k, 0); }
            if (b && t >= jetzt()) { const rate = x.rate * (e.takt ? 1 : zw(.98, 1.02)), g = x.g * zw(.85, 1); if (an.ereignis.filter(y => y.t <= t && y.bis > t).length < GRENZE.ereignis || e.takt) { const r = quelle(b, { t, g, pan: x.pan + (e.takt ? 0 : zw(-.06, .06)), rate, ziel: s.e[e.ebene] }); platz('ereignis', t, t + b.buf.duration / rate, g, r.v, r.q); } }
            x.rest--; x.t = t + (x.rest > 0 ? zw(...e.abstand) : e.takt ? e.alle[0] : zw(...e.alle)); if (x.t < jetzt() - 1) { x.t = jetzt() + zw(...e.alle) * .5; }
        } }
        if (jetzt() > s.naechst || fest) { s.naechst = jetzt() + zw(2, 5); if (!s.D.mono) { for (const q of s.q) { q.v.gain.setTargetAtTime(q.g * zw(.72, 1.15), jetzt(), 1.6); } } }
    }

    // ---------- music ----------
    class Spieler {
        constructor(name, opt, sofort) {
            this.name = name; this.opt = opt; this.s = macheStueck(name, opt, opt.saat || floor(random() * 9999) + 1); this.i = 0; this.t = null; this.warte = []; this.sofort = sofort; this.ende = null; this.g = ac.createGain(); this.g.gain.value = this.s.laut || 1; this.g.connect(P.musik); this.h = ac.createGain(); this.h.gain.value = this.s.laut || 1; this.h.connect(P.musikHall); this.sp = {}; this.lagen = [];
            for (let e = 0; e < 5; e++) { if (!this.s.stufen) { break; } const a = ac.createGain(), b = ac.createGain(); a.gain.value = b.gain.value = stufe > STUFEN[e] ? 1 : 0; a.connect(this.g); b.connect(this.h); this.lagen.push([a, b]); }
            for (const n in this.s.spuren) { const d = this.s.spuren[n], g = ac.createGain(), p = ac.createStereoPanner(), h = ac.createGain(); g.gain.value = d.laut; p.pan.value = d.pan; h.gain.value = d.hall; const L = this.lagen[d.ebene || 0]; g.connect(p); p.connect(L ? L[0] : this.g); p.connect(h); h.connect(L ? L[1] : this.h); this.sp[n] = { g, d }; }
            this.vor = this.hol(); this.fertig = false; const n = this.lade(this.vor, 8); if (sofort) { this.t = jetzt() + .04; } else { let los = false; const start = () => { if (!los && !this.tot) { los = true; this.t = jetzt() + .12; takt(); } }; Promise.all(n).then(start); if (!fest) { setTimeout(start, 2600); } }
        }
        hol() { return this.s.teil(this.i++); }
        lade(teil, eile) { if (!teil) { return []; } const S = new Set(); for (const e of teil.ev) { const inst = this.s.spuren[e[1]].inst; S.add(inst + '|' + probe(inst, e[2])[0]); } return [...S].map(x => { const [a, b] = x.split('|'); return hole('inst', a, +b, eile); }); }
        lagenAn() { this.lagen.forEach(([a, b], e) => { const v = stufe > STUFEN[e] ? 1 : 0; sanft(a.gain, v, .5); sanft(b.gain, v, .5); }); }
        takt(bis) {
            if (this.t == null || this.tot) { return; } const B = 60 / this.s.bpm; let n = 0;
            while (this.vor && this.t < bis) { const te = this.vor; for (const e of te.ev) { this.warte.push([this.t + e[0] * B, ...e.slice(1)]); } this.t += te.b * B; this.vor = this.hol(); if (this.vor) { this.lade(this.vor, 2); } else { this.ende = this.t; } }
            const W = this.warte, rest = []; for (let i = 0; i < W.length; i++) { const e = W[i]; if (e[0] > bis || n > 60 && !fest) { rest.push(e); continue; } if (e[0] < jetzt() - .02) { continue; } if (this.note(e, B)) { n++; } else { rest.push(e); } } this.warte = rest;
            if (this.ende && jetzt() > this.ende + 3 && !fest) { this.stop(.1); if (stueck === this) { stueck = null; } }
        }
        note([t0, spur, midi, d, v], B) {
            const { g, d: D } = this.sp[spur], [p, m] = probe(D.inst, midi); if (v <= .01 || this.s.stufen && !(stufe > STUFEN[D.ebene || 0])) { return true; } const e = da('inst', D.inst, p); if (!e) { return false; } const haelt = INST[D.inst][3], I = INST[D.inst], t = max(jetzt(), t0 + (I[2] > 1 ? zw(-.006, .006) : zw(-.002, .003))), lang = max(.06, d * B), rate = I[2] === 1 ? zw(.985, 1.015) : pow(2, (m - p) / 12), aN = haelt ? min(D.an || .03, lang * .6) : 0, ab = D.ab || .14, voll = haelt ? lang : I[2] === 1 || D.inst === 'pauke' ? e.buf.duration / rate : max(lang, .22), ende = haelt ? t + lang + ab : min(t + voll + ab, t + e.buf.duration / rate); if (!platz('musik', t, ende, v, null, null, (this.s.stimmen || GRENZE.musik) + (I[2] === 1 || D.inst === 'pauke' ? 6 : 0))) { return true; }
            const q = ac.createBufferSource(), a = ac.createGain(), s = v * zw(.92, 1); q.buffer = e.buf; q.playbackRate.value = rate; let ab0 = 0; if (haelt) { q.loop = true; q.loopStart = e.von; q.loopEnd = e.bis; if (!e.von) { ab0 = random() * e.buf.duration; } } if (aN) { a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(s, t + aN); } else { a.gain.setValueAtTime(s, t); }
            if (haelt || t + voll + ab < t + e.buf.duration / rate) { a.gain.setValueAtTime(s, max(t + aN, t + voll)); a.gain.linearRampToValueAtTime(0, ende); } q.connect(a); a.connect(g); q.onended = () => { q.disconnect(); a.disconnect(); }; q.start(t, ab0); q.stop(ende + .02); return true;
        }
        stop(z = 1.2) { if (this.tot) { return; } this.tot = true; this.warte = []; this.vor = null; const t = jetzt(); for (const g of [this.g, this.h]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, z / 3.2); } if (!fest) { setTimeout(() => { this.g.disconnect(); this.h.disconnect(); for (const n in this.sp) { this.sp[n].g.disconnect(); } }, z * 1700 + 2600); } }
    }
    let feier = null;
    function musik(name, opt = {}) {
        opt = opt || {}; if (name === 'feier') { if (!ein('musik') || !anlage()) { return; } if (feier && !feier.tot) { return; } feier = new Spieler('feier', opt, true); if (stueck) { const s = stueck; for (const g of [s.g, s.h]) { const t = jetzt(); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.0001, t, .12); g.gain.setTargetAtTime(s.s.laut || 1, t + 5.6, .7); } } return; }
        const w = name ? name + '|' + (opt.art || '') + '|' + (opt.land || '') + '|' + (opt.bpm || '') : null; if (wunsch && wunsch.w === w && stueck && !stueck.tot && name !== 'erwachen') { return; } wunsch = name ? { w, name, opt } : null; if (stueck) { stueck.stop(name === 'erwachen' ? .35 : 1.3); stueck = null; } if (!name) { return; } if (!anlage()) { return; } if (opt.art && name !== 'erwachen' && !fest) { vorbereiten(opt.art, name === 'bauen'); } if (!ein('musik')) { return; }
        try { stueck = new Spieler(name, opt, name === 'erwachen' || !!fest); } catch (e) { DF.fehler.push('Musik ' + name + ': ' + (e.stack || e)); } takt();
    }
    function vorbereiten(art, mitMusik = true, eile = 1) { if (!TIERE[art]) { return Promise.resolve(); } const L = ['bruellen', 'kurz', 'freude'].map(w => hole('ruf', art + ':' + w, 0, eile + 1)); if (mitMusik) { const s = macheStueck('erwachen', { art }), T = s.teil(0), S = new Set(); for (const e of T.ev) { const i = s.spuren[e[1]].inst; S.add(i + '|' + probe(i, e[2])[0]); } for (const x of S) { const [a, b] = x.split('|'); L.push(hole('inst', a, +b, eile)); } for (const n of ['licht', 'wachsen', 'atem', 'schuetteln', 'blinzeln']) { L.push(hole('klang', n, 0, eile + 2)); } } return Promise.all(L); }

    // the clock: everything is handed to the audio clock 2 s ahead, so a busy picture loop cannot tear it
    function takt(bis) { if (!ac || schlaeft) { return; } const b = bis == null ? jetzt() + 2 : bis; if (stueck) { stueck.takt(b); } if (feier) { if (feier.tot) { feier = null; } else { feier.takt(b); } } for (const s of schleifen) { ereignisse(s, bis == null ? jetzt() + 1.2 : bis); } if (!fest) { mischen(); } }
    function wecke() {
        try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') { navigator.audioSession.type = 'playback'; } } catch (e) { /* older Safari */ } if (!anlage()) { return; } if (ac.state !== 'running' && ac.resume && !schlaeft) { geweckt = performance.now(); const p = ac.resume(); if (p && p.catch) { p.catch(() => { }); } }
        if (!vorrat) { vorrat = true; for (const n of SOFORT) { for (let i = 0; i < min(2, V[n]); i++) { hole('klang', n, i, 3); } } for (const n in V) { if (!n.startsWith('a_')) { for (let i = 0; i < V[n]; i++) { hole('klang', n, i, i ? .5 : 1); } } } for (const a in (DF.stand && DF.stand.wach) || {}) { if (TIERE[a]) { hole('ruf', a + ':kurz', 0, .6); hole('ruf', a + ':freude', 0, .4); } } }
    }
    const T = {
        wecke, spiel, ruf, schleife, musik, vorbereiten, takt, schleifenStop() { for (const s of [...schleifen]) { s.h.stop(.6); } }, musikStufe(x) { stufe = max(0, min(1, +x || 0)); if (stueck && stueck.s.stufen) { stueck.lagenAn(); } },
        sprache() { return anlage() ? { ac, ziel: P.stimme } : null; }, ducken(b) { b = !!b; if (b === geduckt) { if (P) { mischen(); } return; } geduckt = b; mischen(); },
        schlafe(b) { schlaeft = !!b; if (!ac || fest) { return; } try { const p = b ? ac.suspend() : ac.resume(); if (p && p.catch) { p.catch(() => { }); } } catch (e) { /* closed */ } },
        namen: () => ({ klaenge: Object.keys(V).filter(n => !n.startsWith('a_') && !/^schritt\d/.test(n)).concat('schritt'), alle: V, inst: INST, schleifen: Object.keys(ORTE), musik: ['start', 'graben', 'bauen', 'erwachen', 'farbe', 'ritt', 'feier'], tiere: Object.keys(TIERE) }), lade: hole, stand: () => ({ ac, P, lager: lager.size, mb: bytes / 1e6, offen: offen.size, an, stueck, schleifen: schleifen.size })
    };
    if (!fest) {
        DF.an('einstellung', () => { if (!P) { return; } sanft(P.klang.gain, ein('ton') * PEGEL.klang); sanft(P.ort.gain, ein('ton') * PEGEL.ort); for (const s of schleifen) { if (s.gH) { sanft(s.gH.gain, ein('ton') * PEGEL.ort); } } sanft(P.musik.gain, ein('musik') * PEGEL.musik); if (!ein('musik') && stueck) { stueck.stop(.4); stueck = null; } else if (ein('musik') && !stueck && wunsch && wunsch.name !== 'erwachen') { const w = wunsch; wunsch = null; musik(w.name, w.opt); } });
        // while the bones are put together there is time enough for the voice and the great moment of this animal
        DF.an('szene', (name, opt) => { if (opt && TIERE[opt.art] && /^(graben|bauen|erwachen)$/.test(name)) { vorbereiten(opt.art, name !== 'graben', name === 'erwachen' ? 6 : 1); } });
        // iPad: sound may only start in the "finger up" event; an interruption (call, other app) is healed by the next touch
        for (const n of ['pointerup', 'touchend', 'click', 'keydown']) { window.addEventListener(n, () => { if (!ac || ac.state !== 'running') { wecke(); } }, { capture: true, passive: true }); }
        for (const n of ['knopf', 'wisch']) { for (let i = 0; i < V[n]; i++) { hole('klang', n, i, 6); } }
    }
    return T;
}
export const ton = baueTon();
