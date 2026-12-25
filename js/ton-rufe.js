/* ton-rufe.js - the voices of the twelve animals. A throat model: air pulses with small irregularities -> a throat whose resonances move with the mouth ->
   chest and breath -> a little room. The longer the throat, the closer its resonances: that is what makes an animal sound big, also on a small speaker.
   Nothing is known about the real voices except hints (closed mouth booming, the crest of Parasaurolophus): see entwurf/wissen.md.
   The long call fits the deed 'bruellen' in lauf.js: mouth opens at 0.55-0.75 s, closes until 2.4 s. Every call starts softly and ends friendly. */
import { SR, TAU, zufall, neu, spur, wandern, rosa, rauschen, filter, mal, dazu, huelle, saettigen, rand, norm, pegel, raum, klang, kopie } from './ton-dsp.js';
const { sin, cos, exp, min, max, pow, floor, round, PI, abs } = Math;

/* kehle: one uninterrupted sound of the voice
   d seconds, f0 / laut / maul (0 closed .. 1 open) / rau (roughness 0..1) / hauch (breath) / unter (every second pulse weaker 0..1) = curves
   L = length of the throat in metres, vib = [rate, depth in half-tones, curve], schnarr = [rate, depth] flutter, blech = brassiness (loud = brighter),
   offen = open part of the pulse (small = sharp), kante = [dark, bright] cut-off in Hz for closed / open mouth, vokal = [[f closed, f open, q, gain]] extra resonances */
export function kehle(o) {
    const n = round(o.d * SR), r = zufall(o.saat || 1), F = spur(n, o.f0, 2), A = spur(n, o.laut), M = spur(n, o.maul == null ? .6 : o.maul), R = spur(n, o.rau == null ? .15 : o.rau), H = spur(n, o.hauch == null ? .15 : o.hauch), U = spur(n, o.unter == null ? 0 : o.unter);
    const W1 = wandern(n, 5.5, r), W2 = wandern(n, 27, r), V = o.vib ? spur(n, o.vib[2] || 1) : null, q = new Float32Array(n), luft = rosa(n, r), offen = o.offen || .62, tp = offen * .62, sch = o.schnarr;
    let ph = 0, nr = 0, pa = 1, pf = 1, alt = 0, sf = 0;
    for (let i = 0; i < n; i++) {
        const rr = R[i]; let f = F[i] * (1 + W1[i] * .012 + W2[i] * .018 * rr) * pf; if (V) { f *= pow(2, sin(TAU * o.vib[0] * i / SR + W1[i] * .6) * o.vib[1] * V[i] / 12); }
        ph += f / SR; if (ph >= 1) { ph -= 1; nr++; pa = (1 - U[i] * (nr & 1) * .75) * (1 - rr * .42 * r()); pf = 1 + r.pm(.055) * rr + (nr & 1 ? U[i] * .02 : 0); }
        const u = ph < tp ? .5 - .5 * cos(PI * ph / tp) : ph < offen ? cos(PI / 2 * (ph - tp) / (offen - tp)) : 0, dq = (u - alt) * SR / F[i] * .16; alt = u;
        let a = 1; if (sch) { sf += sch[0] * (1 + W1[i] * .14) / SR; const s = .5 + .5 * sin(TAU * sf); a = 1 - (typeof sch[1] === 'number' ? sch[1] : sch[1][0] * min(1, rr * 2)) * s * s; }
        q[i] = (dq * pa + luft[i] * H[i] * (.35 + u * 1.3)) * A[i] * a;
    }
    if (o.blech) { let e = 0; for (let i = 0; i < n; i++) { e += (min(1, A[i]) - e) * .0008; const k = 1 + o.blech * e * e; q[i] = Math.tanh(q[i] * k) / pow(k, .6); } }
    // the throat: resonances of a tube, a bit wider apart and brighter with the open mouth
    const y = new Float32Array(n), c = 350 / 4 / o.L, zahl = min(o.zahl || 13, floor((3400 / c + 1) / 2)), Fk = new Float32Array(n);
    for (let k = 1; k <= zahl; k++) { const fk = (2 * k - 1) * c * (1 + .05 * sin(k * 2.7 + (o.saat || 1))), z = kopie(q), g = (k & 1 ? 1 : -1) * pow(k, -.28); for (let i = 0; i < n; i += 1) { Fk[i] = fk * (.76 + .36 * M[i]); } filter(z, 'bp', Fk, 3.2 + k * .55); for (let i = 0; i < n; i++) { y[i] += z[i] * g; } }
    for (const [fa, fb, gq, g] of o.vokal || []) { const z = kopie(q); for (let i = 0; i < n; i++) { Fk[i] = fa + (fb - fa) * M[i]; } filter(z, 'bp', Fk, gq); for (let i = 0; i < n; i++) { y[i] += z[i] * g; } }
    // chest: goes past the throat, stays when the mouth is closed
    const b = kopie(q); filter(b, 'tp', o.brust ? o.brust[0] : 240, .9); const bg = o.brust ? o.brust[1] : .5; const [ka, kb] = o.kante || [520, 2300];
    for (let i = 0; i < n; i++) { Fk[i] = ka * pow(kb / ka, M[i]); y[i] = y[i] * (.45 + .55 * M[i]) + b[i] * bg * (1.15 - .55 * M[i]); }
    filter(y, 'tp', Fk, .75); filter(y, 'tp', 5200, .7); filter(y, 'hp', 28, .7); return rand(y, .012, .04);
}
// puts parts together: [[start, sound, gain], ...]; warm = gentle overload (adds overtones to deep tones), hall = little room
function ruf(d, teile, { warm = 1.4, hall = .22, lang = .7, gross = 1.5, pegelDb = -13, ende = .5, mitten = 1.15 } = {}) {
    let x = neu(d + ende); for (const [t, k, g = 1] of teile) { dazu(x, k, t, g); } norm(x, 1);
    // presence for small speakers, then warm overload; afterwards a good part of the original swell comes back, otherwise everything sounds equally loud
    const h = filter(kopie(x), 'hp', 330, .6), E = new Float32Array(x.length); let e = 0, m = 1e-6; for (let i = 0; i < x.length; i++) { const a = abs(x[i]); e += (a - e) * (a > e ? .004 : .00025); E[i] = e; if (e > m) { m = e; } } for (let i = 0; i < x.length; i++) { x[i] = x[i] * .62 + h[i] * mitten; } norm(x, 1); saettigen(x, warm); for (let i = 0; i < x.length; i++) { x[i] *= pow(E[i] / m, .5); } filter(x, 'hp', 34, .7); x = raum(x, { nass: hall, lang, gross, dunkel: 2600 }); return rand(pegel(x, pegelDb), .008, .25);
}
// breath through the nose or mouth; flutter = loose lips [rate, depth]
export function schnauben(d, { saat = 1, f = [420, 900], q = 1.4, laut = [[0, 0], [.05, 1], [d, 0]], flatter = null, hell = 2600 } = {}) {
    const n = round(d * SR), r = zufall(saat), x = rauschen(n, r), a = kopie(x), W = wandern(n, 9, r); filter(a, 'bp', spur(n, [[0, f[0]], [d * .3, f[1]], [d, f[0] * .8]]), q); const b = kopie(x); filter(b, 'bp', spur(n, [[0, f[0] * 2.7], [d * .3, f[1] * 2.4], [d, f[0] * 2.1]]), q * 1.6); let p = 0;
    for (let i = 0; i < n; i++) { let g = 1; if (flatter) { p += flatter[0] * (1 + .25 * W[i]) * (1 - .35 * i / n) / SR; const s = .5 + .5 * sin(TAU * p); g = 1 - flatter[1] * (1 - s * s * s); } x[i] = (a[i] + b[i] * .55) * g; } filter(x, 'tp', hell, .7); return rand(huelle(x, laut), .01, .05);
}
// water bubbles rising through the call
export function perlen(d, zahl, r, tief = 380) { const x = neu(d); for (let i = 0; i < zahl; i++) { const f = tief * r.v(.8, 2.6); klang(x, r() * d * .92, f, r.v(.012, .035), r.v(.2, .8), { gl: .72, gt: .03, an: .004 }); } return x; }

/* ---- the twelve ----   every entry: bruellen, kurz, freude = (seed) => samples */
const p = (d, f0, laut, maul, rest) => kehle(Object.assign({ d, f0, laut, maul }, rest));
export const RUFE = {
    // closed-mouth thunder, opens into a broad roar, ends as a contented hum
    tyrannosaurus: {
        g: { L: 1.05, offen: .55, brust: [210, .75], kante: [560, 2500], vokal: [[330, 560, 4, 1.1], [820, 1080, 5, .8], [1500, 1900, 5, .35]] },
        bruellen(s) { const g = this.g; return ruf(3.25, [
            [0, p(3.2, [[0, 46], [.5, 52], [.85, 92], [1.25, 104], [1.8, 84], [2.35, 58], [2.7, 55], [3.0, 62], [3.2, 60]], [[0, 0], [.35, .34], [.55, .3], [.82, 1], [1.4, .9], [2.0, .5], [2.4, .22], [2.8, .26], [3.2, 0]], [[0, 0], [.5, .05], [.8, .95], [1.7, 1], [2.4, .12], [3.2, .05]],
                { ...g, saat: s, rau: [[0, .25], [.6, .35], [.95, .85], [1.7, .7], [2.4, .2], [3.2, .1]], hauch: [[0, .1], [.7, .5], [1.1, .95], [1.9, .8], [2.5, .15]], unter: [[0, .3], [.7, .25], [1.1, .8], [1.8, .6], [2.4, .1]], schnarr: [23, [.45]] })],
            [.6, p(1.7, [[0, 138], [.5, 158], [1.1, 126], [1.7, 88]], [[0, 0], [.4, 1], [1, .8], [1.7, 0]], .9, { ...g, L: .8, saat: s + 9, rau: .55, hauch: .35, unter: .5 }), .42]], { warm: 2.1, hall: .26, lang: 1, gross: 2, ende: .6 }); },
        kurz(s) { return ruf(.95, [[0, p(.95, [[0, 56], [.2, 78], [.5, 64], [.95, 70]], [[0, 0], [.14, .9], [.45, .7], [.95, 0]], [[0, .15], [.2, .85], [.6, .4], [.95, .1]], { ...this.g, saat: s, rau: .5, hauch: .5, unter: .45 })]], { warm: 2.2, mitten: 2.6, ende: .45 }); },
        freude(s) { const g = this.g; return ruf(1.7, [0, .5].map((t, i) => [t, p(.52, [[0, 64], [.22, 92 + i * 14], [.52, 72 + i * 10]], [[0, 0], [.1, 1], [.32, .7], [.52, 0]], [[0, .1], [.18, .75], [.52, .1]], { ...g, saat: s + i, rau: .3, hauch: .25, unter: .3 })]).concat([[1.02, p(.68, [[0, 74], [.3, 88], [.68, 98]], [[0, 0], [.12, .8], [.45, .55], [.68, 0]], [[0, .15], [.2, .4], [.68, .05]], { ...g, saat: s + 5, rau: .15, unter: .15 })]]), { warm: 1.9, mitten: 1.8 }); }
    },
    // two snorts through loose lips, then a round bull-like bellow
    triceratops: {
        g: { L: .72, offen: .58, brust: [260, .6], kante: [620, 2300], vokal: [[400, 620, 5, 1.2], [950, 1150, 6, .7]] },
        bruellen(s) { return ruf(2.75, [[0, schnauben(.42, { saat: s, f: [380, 760], flatter: [31, .8] }), .5],
            [.5, p(1.75, [[0, 82], [.3, 104], [.52, 108], [.6, 146], [1.1, 138], [1.45, 100], [1.75, 88]], [[0, 0], [.2, .55], [.5, .6], [.64, 1], [1.1, .85], [1.5, .3], [1.75, 0]], [[0, .05], [.35, .45], [.62, 1], [1.1, .9], [1.6, .1]], { ...this.g, saat: s, rau: [[0, .3], [.6, .42], [1.4, .25], [2.2, .1]], hauch: .4, unter: [[0, .2], [.8, .5], [1.6, .1]] })], [2.2, schnauben(.5, { saat: s + 8, f: [360, 700], flatter: [27, .85] }), .4]], { warm: 1.7, hall: .24 }); },
        kurz(s) { return ruf(.8, [[0, schnauben(.34, { saat: s, f: [420, 820], flatter: [33, .85] }), .75], [.24, p(.5, [[0, 92], [.2, 116], [.5, 104]], [[0, 0], [.12, .9], [.5, 0]], [[0, .1], [.2, .45], [.5, .1]], { ...this.g, saat: s, rau: .3, hauch: .3 }), .8]], { mitten: 1.8 }); },
        freude(s) { return ruf(1.55, [[0, p(.42, [[0, 100], [.2, 138], [.42, 120]], [[0, 0], [.1, 1], [.42, 0]], [[0, .2], [.2, .8], [.42, .2]], { ...this.g, saat: s, rau: .2 })], [.42, p(.42, [[0, 112], [.2, 158], [.42, 132]], [[0, 0], [.1, 1], [.42, 0]], [[0, .2], [.2, .9], [.42, .2]], { ...this.g, saat: s + 1, rau: .2 })], [.95, schnauben(.55, { saat: s + 2, f: [460, 980], flatter: [28, .8] }), .55]]); }
    },
    // sleepy two-part groan with a rattle at the back: "mmm-rooo"
    stegosaurus: {
        g: { L: .82, offen: .66, brust: [230, .6], kante: [520, 1900], vokal: [[290, 480, 5, 1.3], [760, 880, 7, .8]] },
        bruellen(s) { return ruf(2.95, [[0, p(1.02, [[0, 74], [.5, 86], [1.02, 80]], [[0, 0], [.3, .7], [.75, .6], [1.02, 0]], [[0, 0], [.6, .1], [1.02, .3]], { ...this.g, saat: s, rau: .35, unter: .35, schnarr: [15, .85] }), .8],
            [1.02, p(1.95, [[0, 80], [.3, 118], [.85, 104], [1.25, 78], [1.5, 80], [1.95, 118]], [[0, 0], [.22, 1], [.85, .8], [1.25, .3], [1.6, .45], [1.95, 0]], [[0, .1], [.3, 1], [.85, .7], [1.25, .05], [1.65, .5], [1.95, .1]], { ...this.g, saat: s + 3, rau: [[0, .15], [.7, .45], [1.5, .2]], hauch: .3, schnarr: [13, [.7]], vib: [4.6, .35, [[0, 0], [.6, 1], [2, .6]]] })]], { warm: 1.8, mitten: 2 }); },
        kurz(s) { return ruf(.85, [[0, p(.85, [[0, 78], [.35, 96], [.85, 88]], [[0, 0], [.18, .9], [.5, .7], [.85, 0]], [[0, .1], [.35, .9], [.85, .1]], { ...this.g, saat: s, rau: .3, unter: .3, schnarr: [18, .4] })]], { mitten: 1.8 }); },
        freude(s) { return ruf(1.6, [[0, p(.55, [[0, 88], [.25, 120], [.55, 104]], [[0, 0], [.12, 1], [.55, 0]], [[0, .1], [.25, .85], [.55, .1]], { ...this.g, saat: s, rau: .2 })], [.55, p(.95, [[0, 100], [.3, 142], [.6, 128], [.95, 150]], [[0, 0], [.15, 1], [.6, .7], [.95, 0]], [[0, .2], [.3, .95], [.95, .15]], { ...this.g, saat: s + 1, rau: .15, vib: [5.5, .4] })]], { mitten: 1.8 }); }
    },
    // the longest throat: one deep far-reaching song that opens and closes like a gate
    brachiosaurus: {
        g: { L: 1.9, zahl: 18, offen: .6, brust: [180, .8], kante: [620, 1700], vokal: [[210, 430, 5, 1.6], [560, 760, 7, 1.1], [1150, 1350, 7, .4]] },
        bruellen(s) { return ruf(3.7, [[0, p(3.6, [[0, 52], [.6, 58], [1.1, 78], [1.9, 74], [2.6, 58], [3.1, 60], [3.6, 66]], [[0, 0], [.6, .4], [1.1, 1], [1.7, .7], [2.05, .85], [2.8, .4], [3.6, 0]], [[0, 0], [.55, .05], [1.1, 1], [1.6, .35], [2.05, .8], [2.7, .05], [3.6, 0]], { ...this.g, saat: s, rau: [[0, .12], [1.2, .2], [2.4, .1]], hauch: .14, vib: [3.2, .45, [[0, 0], [1.2, 1], [3.6, .5]]] })],
            [.75, p(2.2, [[0, 116], [.5, 156], [1.2, 148], [2.2, 118]], [[0, 0], [.6, 1], [1.3, .7], [2.2, 0]], [[0, .2], [.6, .9], [2.2, .1]], { ...this.g, L: 1.3, saat: s + 4, rau: .06, hauch: .1 }), .5]], { warm: 2.2, mitten: 1.8, hall: .34, lang: 1.4, gross: 2.3, ende: .8 }); },
        kurz(s) { return ruf(1.15, [[0, p(1.15, [[0, 62], [.4, 78], [1.15, 70]], [[0, 0], [.25, .9], [.7, .7], [1.15, 0]], [[0, .05], [.4, .7], [1.15, .05]], { ...this.g, saat: s, rau: .12, hauch: .15 })]], { warm: 2, mitten: 1.7, hall: .3, lang: 1.1, gross: 2 }); },
        freude(s) { return ruf(1.95, [[0, p(.8, [[0, 70], [.35, 94], [.8, 82]], [[0, 0], [.2, 1], [.8, 0]], [[0, .1], [.35, .9], [.8, .1]], { ...this.g, saat: s, rau: .1 })], [.75, p(1.15, [[0, 82], [.4, 112], [.8, 104], [1.15, 118]], [[0, 0], [.25, 1], [.8, .7], [1.15, 0]], [[0, .2], [.4, 1], [1.15, .1]], { ...this.g, saat: s + 2, rau: .1, vib: [4, .3] })]], { warm: 2, mitten: 1.7, hall: .3, lang: 1.1, gross: 2 }); }
    },
    // clever bird: a run of quick rolling syllables, a hiss of breath, a cooing question at the end
    velociraptor: {
        silbe(s, f, d, weit = 1.35, rau = .3) { return p(d, [[0, f * .82], [d * .3, f * weit], [d, f * .9]], [[0, 0], [d * .18, 1], [d * .55, .75], [d, 0]], [[0, .2], [d * .35, .9], [d, .2]], { L: .15, zahl: 5, saat: s, offen: .7, rau, hauch: .16, brust: [600, .35], kante: [900, 3300], schnarr: [58, .62], vokal: [[780, 1250, 4, 1], [1900, 2300, 5, .4]] }); },
        bruellen(s) { const r = zufall(s), t = []; let z = 0; t.push([0, schnauben(.4, { saat: s, f: [900, 1500], hell: 4200, q: 1.1 }), .22]); z = .3; for (let i = 0; i < 9; i++) { const u = i / 8, d = .1 + .05 * u + r() * .02; t.push([z, this.silbe(s + i, 330 + 190 * sin(u * PI) + r.pm(25), d + .03), .55 + .45 * sin(u * PI)]); z += d + .045 - .015 * sin(u * PI) + (i === 3 ? .1 : 0); } t.push([z + .08, this.gurr(s + 40), .75]); return ruf(z + .75, t, { warm: 1.2, hall: .18, lang: .45, gross: 1 }); },
        gurr(s) { return p(.62, [[0, 300], [.2, 350], [.4, 330], [.62, 470]], [[0, 0], [.1, .8], [.45, .8], [.62, 0]], [[0, .3], [.62, .6]], { L: .17, zahl: 4, saat: s, offen: .8, rau: .08, hauch: .1, brust: [600, .6], kante: [900, 2400], schnarr: [24, .7] }); },
        kurz(s) { return ruf(.6, [[0, this.silbe(s, 380, .12)], [.15, this.silbe(s + 1, 440, .13)], [.32, this.silbe(s + 2, 480, .22, 1.2, .15), .8]], { warm: 1.2, hall: .16, lang: .4, gross: .9 }); },
        freude(s) { const t = []; for (let i = 0; i < 6; i++) { t.push([i * .135, this.silbe(s + i, 360 + i * 42, .12, 1.4, .15), .7 + i * .05]); } t.push([.9, this.gurr(s + 30), .8]); return ruf(1.55, t, { warm: 1.2, hall: .18, lang: .45, gross: 1 }); }
    },
    // round little barrel with a finely formed voice: low honks tumbling downwards, then a cluck
    ankylosaurus: {
        g: { L: .42, offen: .56, brust: [300, .55], kante: [650, 2500], vokal: [[430, 700, 5, 1.2], [1050, 1500, 6, .7]] },
        hup(s, f, d, m = .9) { return p(d, [[0, f * .84], [d * .25, f * 1.12], [d, f * .86]], [[0, 0], [d * .15, 1], [d * .55, .8], [d, 0]], [[0, .1], [d * .3, m], [d, .1]], { ...this.g, saat: s, rau: .25, hauch: .15, unter: .3 }); },
        bruellen(s) { return ruf(2.7, [[0, p(.5, [[0, 92], [.5, 112]], [[0, 0], [.3, .5], [.5, 0]], .05, { ...this.g, saat: s, rau: .3, schnarr: [21, .6] }), .7], [.48, this.hup(s + 1, 196, .62)], [1.08, this.hup(s + 2, 172, .5), .92], [1.52, this.hup(s + 3, 150, .42), .82], [1.92, this.hup(s + 4, 132, .34, .5), .66], [2.26, p(.42, [[0, 118], [.42, 156]], [[0, 0], [.1, .7], [.42, 0]], [[0, .1], [.2, .35], [.42, .1]], { ...this.g, saat: s + 6, rau: .15 }), .7]], { warm: 1.7, mitten: 1.8 }); },
        kurz(s) { return ruf(.72, [[0, this.hup(s, 168, .3)], [.33, this.hup(s + 1, 190, .36, .6), .8]], { warm: 1.6, mitten: 1.6 }); },
        freude(s) { return ruf(1.45, [[0, this.hup(s, 158, .24)], [.27, this.hup(s + 1, 178, .24)], [.54, this.hup(s + 2, 204, .26)], [.86, this.hup(s + 3, 238, .55, 1), .95]], { warm: 1.6, mitten: 1.6 }); }
    },
    // the crest is a long bent horn: a trombone-like hoot sliding between two tones
    parasaurolophus: {
        g: { L: 1.45, zahl: 16, offen: .46, brust: [200, .5], kante: [900, 2300], blech: 3.4, vokal: [[240, 300, 6, 1.4], [480, 560, 7, 1.2], [880, 980, 8, .7]] },
        bruellen(s) { return ruf(2.7, [[.05, p(1.0, [[0, 87], [.16, 98], [.6, 98], [1, 104]], [[0, 0], [.16, .75], [.7, .9], [1, 0]], [[0, .3], [.2, .8], [1, .7]], { ...this.g, saat: s, rau: .06, hauch: .1 }), .85],
            [.92, p(1.75, [[0, 104], [.22, 147], [.85, 147], [1.25, 131], [1.75, 110]], [[0, 0], [.2, .95], [.85, 1], [1.3, .6], [1.75, 0]], [[0, .5], [.25, 1], [.9, .95], [1.75, .2]], { ...this.g, saat: s + 2, rau: .06, hauch: .1, vib: [5.2, .22, [[0, 0], [.4, 0], [.9, 1]]] })], [.96, p(1.6, [[0, 156], [.22, 220], [.85, 220], [1.6, 164]], [[0, 0], [.3, .8], [.9, .8], [1.6, 0]], .8, { ...this.g, L: 1, saat: s + 7, rau: .04, hauch: .06 }), .28]], { warm: 1.4, hall: .34, lang: 1.3, gross: 2.2, ende: .8 }); },
        kurz(s) { return ruf(.75, [[0, p(.75, [[0, 98], [.16, 131], [.5, 131], [.75, 123]], [[0, 0], [.1, .95], [.5, .8], [.75, 0]], [[0, .4], [.2, .9], [.75, .3]], { ...this.g, saat: s, rau: .06, hauch: .1 })]], { hall: .3, lang: 1, gross: 1.8 }); },
        freude(s) { return ruf(1.65, [[0, 98], [.36, 131], [.72, 165]].map(([t, f], i) => [t, p(i === 2 ? .85 : .37, [[0, f * .92], [.07, f], [i === 2 ? .85 : .37, f * (i === 2 ? 1.02 : 1)]], [[0, 0], [.07, 1], [i === 2 ? .5 : .25, .85], [i === 2 ? .85 : .37, 0]], [[0, .5], [.1, 1], [.5, .8]], { ...this.g, saat: s + i, rau: .05, hauch: .08, vib: i === 2 ? [5.4, .25] : null })]), { hall: .3, lang: 1, gross: 1.8 }); }
    },
    // crocodile manner: a growl so slow that single beats are heard, water dances, then a hoarse open call
    spinosaurus: {
        g: { L: .95, offen: .5, brust: [220, .7], kante: [600, 2200], vokal: [[360, 520, 5, 1.2], [900, 1180, 5, .8]] },
        bruellen(s) { const r = zufall(s); return ruf(3.3, [[0, p(1.25, [[0, 27], [.6, 34], [1.25, 52]], [[0, 0], [.3, .75], [.9, .8], [1.25, 0]], [[0, .12], [.7, .3], [1.25, .6]], { ...this.g, offen: .3, saat: s, rau: .35, hauch: .12, unter: .2 }), .95], [.1, perlen(.9, 26, r, 420), .1],
            [.72, p(1.8, [[0, 74], [.35, 122], [.9, 112], [1.4, 84], [1.8, 66]], [[0, 0], [.3, 1], [.95, .9], [1.4, .45], [1.8, 0]], [[0, .2], [.3, 1], [1, .95], [1.6, .15]], { ...this.g, saat: s + 1, rau: [[0, .4], [.5, .6], [1.4, .3]], hauch: [[0, .3], [.5, .75], [1.3, .5]], unter: [[0, .3], [.6, .6], [1.5, .2]], schnarr: [31, [.4]] })], [2.4, p(.9, [[0, 44], [.4, 38], [.9, 46]], [[0, 0], [.2, .6], [.9, 0]], .15, { ...this.g, offen: .3, saat: s + 2, rau: .25 }), .7]], { warm: 1.9, hall: .25, lang: .9, gross: 1.8 }); },
        kurz(s) { return ruf(.95, [[0, p(.95, [[0, 36], [.3, 58], [.95, 44]], [[0, 0], [.2, 1], [.6, .7], [.95, 0]], [[0, .15], [.3, .7], [.95, .1]], { ...this.g, offen: .34, saat: s, rau: .35, hauch: .25 })]], { warm: 1.8 }); },
        freude(s) { return ruf(1.65, [[0, p(.6, [[0, 60], [.25, 100], [.6, 76]], [[0, 0], [.12, 1], [.6, 0]], [[0, .2], [.25, .9], [.6, .1]], { ...this.g, saat: s, rau: .3, hauch: .3 })], [.58, p(1.05, [[0, 78], [.35, 128], [.7, 108], [1.05, 122]], [[0, 0], [.18, 1], [.65, .7], [1.05, 0]], [[0, .2], [.35, 1], [1.05, .15]], { ...this.g, saat: s + 1, rau: .25, hauch: .3 })]], { warm: 1.7 }); }
    },
    // sturdy and cheeky: grunts and a bleating shake
    pachycephalosaurus: {
        g: { L: .34, offen: .56, brust: [340, .5], kante: [720, 2700], vokal: [[520, 820, 5, 1.2], [1250, 1650, 6, .7]] },
        bruellen(s) { return ruf(2.35, [[0, p(.26, [[0, 132], [.26, 118]], [[0, 0], [.05, .8], [.26, 0]], .25, { ...this.g, saat: s, rau: .35 }), .7], [.28, p(.26, [[0, 140], [.26, 124]], [[0, 0], [.05, .8], [.26, 0]], .3, { ...this.g, saat: s + 1, rau: .35 }), .75], [.58, p(1.35, [[0, 150], [.22, 218], [.8, 200], [1.35, 158]], [[0, 0], [.15, 1], [.8, .85], [1.35, 0]], [[0, .15], [.22, 1], [.9, .8], [1.35, .2]], { ...this.g, saat: s + 2, rau: .22, hauch: .2, vib: [8.2, .75, [[0, 0], [.25, .5], [.8, 1]]], schnarr: [8.2, .35] })], [1.9, p(.4, [[0, 140], [.4, 182]], [[0, 0], [.08, .7], [.4, 0]], .35, { ...this.g, saat: s + 4, rau: .15 }), .7]], { warm: 1.5, hall: .2, lang: .6, gross: 1.2 }); },
        kurz(s) { return ruf(.62, [[0, p(.2, [[0, 138], [.2, 126]], [[0, 0], [.04, .9], [.2, 0]], .3, { ...this.g, saat: s, rau: .3 })], [.2, p(.42, [[0, 158], [.15, 196], [.42, 176]], [[0, 0], [.06, 1], [.42, 0]], [[0, .3], [.15, .8], [.42, .2]], { ...this.g, saat: s + 1, rau: .2, vib: [8.5, .6] })]], { hall: .18, lang: .5, gross: 1.1 }); },
        freude(s) { return ruf(1.4, [0, .24, .48].map((t, i) => [t, p(.23, [[0, 150 + i * 18], [.1, 196 + i * 24], [.23, 172 + i * 20]], [[0, 0], [.05, 1], [.23, 0]], [[0, .3], [.1, .9], [.23, .3]], { ...this.g, saat: s + i, rau: .18 })]).concat([[.76, p(.62, [[0, 196], [.18, 262], [.62, 236]], [[0, 0], [.08, 1], [.4, .8], [.62, 0]], [[0, .4], [.2, 1], [.62, .2]], { ...this.g, saat: s + 6, rau: .12, vib: [8.4, .8] })]]), { hall: .2, lang: .6, gross: 1.2 }); }
    },
    // broad and good-natured: a call that rises like a question and laughs its way down
    iguanodon: {
        g: { L: .55, offen: .6, brust: [280, .55], kante: [650, 2400], vokal: [[380, 640, 5, 1.3], [900, 1200, 6, .8]] },
        bruellen(s) { return ruf(2.75, [[0, schnauben(.36, { saat: s, f: [520, 900], flatter: [26, .6] }), .35], [.36, p(2.3, [[0, 112], [.35, 176], [.8, 208], [1.15, 176], [1.55, 142], [1.9, 126], [2.3, 140]], [[0, 0], [.22, .85], [.8, 1], [1.4, .7], [1.9, .4], [2.3, 0]], [[0, .1], [.35, .8], [.9, 1], [1.6, .4], [2.3, .15]], { ...this.g, saat: s, rau: [[0, .15], [.8, .3], [1.6, .15]], hauch: .2, schnarr: [6.4, .38], vib: [6.4, 1.2, [[0, 0], [.8, .1], [1.2, 1], [1.9, .7], [2.3, .1]]] })]], { warm: 1.6 }); },
        kurz(s) { return ruf(.75, [[0, p(.75, [[0, 128], [.25, 172], [.5, 158], [.75, 176]], [[0, 0], [.12, 1], [.45, .75], [.75, 0]], [[0, .2], [.25, .8], [.75, .2]], { ...this.g, saat: s, rau: .18, hauch: .18 })]]); },
        freude(s) { return ruf(1.6, [[0, p(1.55, [[0, 150], [.25, 214], [.5, 182], [.75, 232], [1, 196], [1.25, 246], [1.55, 226]], [[0, 0], [.12, 1], [.45, .55], [.7, 1], [.98, .55], [1.2, .95], [1.55, 0]], [[0, .2], [.25, .9], [.5, .4], [.75, 1], [1, .4], [1.25, 1], [1.55, .2]], { ...this.g, saat: s, rau: .16, hauch: .16 })]]); }
    },
    // hoarse sea bird, two cries from a long beak, no shrill highs
    pteranodon: {
        schrei(s, f, d, laut = 1) { return p(d, [[0, f * .72], [d * .18, f * 1.08], [d * .5, f], [d, f * .74]], [[0, 0], [d * .14, laut], [d * .6, laut * .8], [d, 0]], [[0, .25], [d * .2, 1], [d * .7, .8], [d, .2]], { L: .27, zahl: 6, saat: s, offen: .6, rau: [[0, .3], [d * .4, .65], [d, .35]], hauch: [[0, .4], [d * .4, .6], [d, .5]], unter: [[0, .2], [d * .4, .55], [d, .2]], brust: [520, .45], kante: [900, 2900], schnarr: [46, .4], vokal: [[720, 1080, 4, 1.1], [1700, 2000, 5, .4]] }); },
        bruellen(s) { return ruf(2.6, [[.12, this.schrei(s, 330, .5, .8), .8], [.68, this.schrei(s + 1, 392, 1.15)], [1.86, this.schrei(s + 2, 294, .62, .7), .6]], { warm: 1.4, hall: .3, lang: 1.1, gross: 1.9, ende: .7 }); },
        kurz(s) { return ruf(.6, [[0, this.schrei(s, 350, .52)]], { warm: 1.3, hall: .26, lang: .8, gross: 1.5 }); },
        freude(s) { return ruf(1.4, [[0, this.schrei(s, 330, .3)], [.32, this.schrei(s + 1, 370, .3)], [.66, this.schrei(s + 2, 440, .68)]], { warm: 1.3, hall: .26, lang: .9, gross: 1.6 }); }
    },
    // not a dinosaur, a swimmer: long gliding song under water, pearls of air
    plesiosaurus: {
        lied(d, f, laut, rest) { return p(d, f, laut, .7, Object.assign({ L: .6, zahl: 7, offen: .92, rau: .02, hauch: .03, brust: [900, 1.1], kante: [900, 1900], vib: [4.2, .3, [[0, 0], [d * .4, 1], [d, .4]]], vokal: [[420, 760, 3, .9], [1000, 1300, 4, .4]] }, rest)); },
        nass(x) { return raum(x, { nass: .55, lang: 1.9, gross: 2.4, dunkel: 1800 }); },
        bruellen(s) { const r = zufall(s), a = this.lied(1.55, [[0, 196], [.5, 330], [1, 294], [1.55, 392]], [[0, 0], [.35, .9], [1.1, .8], [1.55, 0]], { saat: s }), b = this.lied(1.9, [[0, 440], [.35, 494], [1.1, 262], [1.9, 220]], [[0, 0], [.25, 1], [1, .85], [1.9, 0]], { saat: s + 1 }), c = this.lied(1.5, [[0, 98], [.7, 131], [1.5, 110]], [[0, 0], [.5, .8], [1.5, 0]], { saat: s + 2, vib: null }), x = neu(4.2); dazu(x, a, 0); dazu(x, b, 1.35); dazu(x, c, 1.5, .5); dazu(x, perlen(2.6, 30, r, 480), .6, .09); return ruf(4.1, [[0, this.nass(x)]], { warm: 1.2, hall: 0, ende: .4 }); },
        kurz(s) { const x = neu(1.5); dazu(x, this.lied(.85, [[0, 262], [.3, 392], [.85, 330]], [[0, 0], [.2, 1], [.85, 0]], { saat: s })); return ruf(1.4, [[0, this.nass(x)]], { warm: 1.2, hall: 0, ende: .3 }); },
        freude(s) { const r = zufall(s), x = neu(2.4); [[0, 262, 392], [.42, 330, 494], [.86, 392, 588]].forEach(([t, a, b], i) => dazu(x, this.lied(i === 2 ? .85 : .5, [[0, a], [.22, b], [i === 2 ? .85 : .5, b * .84]], [[0, 0], [.12, 1], [i === 2 ? .85 : .5, 0]], { saat: s + i }), t)); dazu(x, perlen(1.4, 20, r, 560), .1, .1); return ruf(2.2, [[0, this.nass(x)]], { warm: 1.2, hall: 0, ende: .3 }); }
    }
};
