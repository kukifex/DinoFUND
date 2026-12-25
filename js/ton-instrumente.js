/* ton-instrumente.js - the little orchestra as computed samples (runs in the worker). INSTRUMENTE[name] = { u, o range (midi), raster (half-tones between two samples),
   m(midi) => { x samples, von, bis loop points in samples (sustained instruments) } }. Loops are exactly periodic, so they never click. */
import { SR, TAU, zufall, neu, spur, wandern, rauschen, rosa, filter, mal, dazu, huelle, ausklang, saettigen, rand, norm, raum, klang, klaenge, naht, hz } from './ton-dsp.js';
const { sin, cos, exp, min, max, pow, round, floor, PI, abs, sqrt } = Math;
const ANFANG = .3;          // seconds before the loop starts

function rms(x, von) { let s = 0; for (let i = von; i < x.length; i++) { s += x[i] * x[i]; } return sqrt(s / (x.length - von)); }
const eben = (x, von, ziel) => { const g = ziel / (rms(x, von) || 1); mal(x, g); let s = 0; for (const v of x) { s = max(s, abs(v)); } return s > .95 ? mal(x, .95 / s) : x; };
/* wind instruments and voices: partials with their own onset, vibrato and a breath that loops too.
   teil(k, f) = strength of partial k at frequency f; stimmen = detuned players in cents */
function blaeser(midi, { L = 3, teil, vib = [5, .1], stimmen = [0], luft = .02, luftf = 2, traege = .012, saat = 3 }) {
    const f0 = hz(midi), A = round(ANFANG * SR), n = A + L * SR, x = new Float32Array(n), r = zufall(saat + midi), tab = 2048;
    for (const c of stimmen) {
        const f = round(f0 * pow(2, c / 1200) * L) / L, rate = round((vib[0] + r.pm(.5)) * L) / L, tief = pow(2, vib[1] / 12) - 1, ph = r(), vp = r() * TAU, K = min(26, floor(7500 / f)), welle = [], phas = [];
        for (let k = 1; k <= K; k++) { welle.push(teil(k, f * k)); phas.push(stimmen.length > 1 ? r() * TAU : k * .7); }
        // two tables: dark for the onset, full for the tone
        const T = [0, 1].map(v => { const t = new Float32Array(tab + 1); for (let k = 1; k <= K; k++) { const a = welle[k - 1] * (v ? 1 : pow(.55, k - 1)); if (a < .0004) { continue; } for (let i = 0; i <= tab; i++) { t[i] += a * sin(TAU * k * i / tab + phas[k - 1]); } } return t; });
        let p = ph; for (let i = 0; i < n; i++) { const t = (i - A) / SR, v = min(1, i / A), hell = min(1, i / (traege * SR * 6)); p += f / SR; p -= p | 0; let q = p + f * tief * v * v * (-cos(TAU * rate * t + vp)) / (TAU * rate); q -= floor(q); const u = q * tab, j = u | 0, w = u - j, a = T[0][j] + (T[0][j + 1] - T[0][j]) * w, b = T[1][j] + (T[1][j + 1] - T[1][j]) * w; x[i] += (a + (b - a) * hell) * (1 + .04 * sin(TAU * rate * t + vp + 1) * v); }
    }
    if (luft) { const h = rauschen(L * SR + round(.5 * SR), r); filter(h, 'bp', min(6000, f0 * luftf), 1.2); const y = naht(h, .5), g = luft * 12; for (let i = 0; i < n; i++) { x[i] += y[(i - A + 2 * y.length) % y.length] * g * (i < A ? 1.6 - .6 * i / A : 1); } }
    eben(x, A, .16); return { x, von: A, bis: n };
}
// string section: many saws, each with its own small vibrato, wooden body
function streicher(midi, { stimmen = 6, breit = 11, hell = 2600, L = 3, saat = 11 } = {}) {
    const f0 = hz(midi), n = L * SR, x = new Float32Array(n), r = zufall(saat + midi);
    for (let s = 0; s < stimmen; s++) { const f = round(f0 * pow(2, (s / (stimmen - 1) * 2 - 1) * breit / 1200 + r.pm(1.5) / 1200) * L) / L, rate = round((4.6 + r() * 1.5) * L) / L, vp = r() * TAU, tief = .0035 + r() * .002, w = f / SR; let p = r(); for (let i = 0; i < n; i++) { p += w; if (p >= 1) { p -= 1; } let q = p - f * tief * cos(TAU * rate * i / SR + vp) / (TAU * rate); q -= floor(q); let v = 2 * q - 1; if (q < w) { const u = q / w; v -= u + u - u * u - 1; } else if (q > 1 - w) { const u = (q - 1) / w; v -= u * u + u + u + 1; } x[i] += v; } }
    const z = new Float32Array(n * 2); z.set(x); z.set(x, n); const a = Float32Array.from(z), k = Float32Array.from(z), d = Float32Array.from(z); filter(a, 'tp', min(hell, f0 * 5 + 700), .6); filter(a, 'tp', hell * 1.7, .6); filter(k, 'bp', 480, 2.2); filter(d, 'bp', 1150, 2.6); for (let i = 0; i < z.length; i++) { a[i] += k[i] * .5 + d[i] * .28; } filter(a, 'hp', max(60, f0 * .6), .7);
    const y = a.slice(n); eben(y, 0, .16); return { x: y, von: 0, bis: n };
}
const gezupft = (d, midi, teile, { noise = 0, nf = 1500, nd = .004, an = .001, laut = .75, raumOpt = null } = {}) => { const x = neu(d), f = hz(midi), r = zufall(midi * 3 + 1); for (const [k, t, a] of teile) { klang(x, 0, f * k, t, a, { an, ph: k * .9 }); } if (noise) { const h = rauschen(round(.09 * SR), r); filter(h, 'bp', nf, .8); dazu(x, ausklang(h, .0005, nd), 0, noise); } const y = raumOpt ? raum(x, raumOpt) : x; return { x: rand(norm(y, laut), .0004, d * .3) }; };
const reihe = (K, a, t) => Array.from({ length: K }, (_, i) => [i + 1, t(i + 1), a(i + 1)]);
const FORM = (f, l) => l.reduce((s, [c, b, g]) => s + g * exp(-pow((f - c) / b, 2)), 0);

export const INSTRUMENTE = {
    streicher: { u: 36, o: 88, raster: 4, m: k => streicher(k) },
    horn: { u: 40, o: 77, raster: 4, m: k => blaeser(k, { teil: (n, f) => pow(n, -.35) * (exp(-pow(f / 760, 1.5)) + .05 * exp(-f / 1500)) + (n === 1 ? .12 : 0), vib: [4.6, .05], luft: .010, luftf: 3, traege: .02 }) },
    blech: { u: 40, o: 79, raster: 4, m: k => blaeser(k, { teil: (n, f) => pow(n, -.25) * (exp(-pow(f / 1500, 1.4)) + .10 * exp(-f / 2800)), vib: [5, .08], stimmen: [-4, 5], luft: .008, luftf: 4, traege: .012 }) },
    floete: { u: 60, o: 96, raster: 4, m: k => blaeser(k, { teil: (n, f) => [1, .42, .2, .07, .035, .015][n - 1] || 0, vib: [5.1, .16], luft: .035, luftf: 2.4, traege: .01 }) },
    klarinette: { u: 48, o: 86, raster: 4, m: k => blaeser(k, { teil: (n, f) => (n & 1 ? 1 : .09 + .3 * min(1, f / 2600)) * pow(n, -.95) * exp(-f / 3400), vib: [4.8, .05], luft: .012, luftf: 3.5, traege: .01 }) },
    fagott: { u: 34, o: 67, raster: 4, m: k => blaeser(k, { teil: (n, f) => pow(n, -.2) * (FORM(f, [[470, 210, 1], [1180, 280, .42]]) + .12 * exp(-f / 900)), vib: [4.9, .07], luft: .010, luftf: 5, traege: .008 }) },
    oboe: { u: 58, o: 86, raster: 4, m: k => blaeser(k, { teil: (n, f) => pow(n, -.25) * (FORM(f, [[1150, 520, 1], [2700, 520, .22]]) + .16 * exp(-f / 900)), vib: [5.3, .11], luft: .010, luftf: 3, traege: .008 }) },
    chor: { u: 48, o: 84, raster: 4, m: k => blaeser(k, { L: 3, teil: (n, f) => pow(n, -.5) * (FORM(f, [[420, 190, 1], [860, 230, .5], [2550, 380, .05]]) + .10 * exp(-f / 700)), vib: [4.9, .22], stimmen: [-13, -5, 3, 11], luft: .030, luftf: 4, traege: .03 }) },
    harfe: { u: 36, o: 96, raster: 4, m: k => gezupft(k < 60 ? 3 : 2.3, k, reihe(16, n => abs(sin(n * PI * .29)) * pow(n, -1.15), n => (1.25 - (k - 36) * .012) / (1 + .22 * (n - 1))), { noise: .10, nf: 1900, an: .0012, laut: .7 }) },
    pizz: { u: 34, o: 84, raster: 4, m: k => gezupft(1, k, reihe(14, n => abs(sin(n * PI * .19)) * pow(n, -.95), n => (.24 - (k - 34) * .0026) / (1 + .28 * (n - 1))), { noise: .35, nf: 700, nd: .008, an: .0012, laut: .75, raumOpt: { nass: .16, lang: .25, gross: .6 } }) },
    marimba: { u: 40, o: 92, raster: 4, m: k => gezupft(1.5, k, [[1, .42 - (k - 40) * .005, 1], [2, .1, .1], [3.94, .085, .42], [9.4, .025, .2], [16, .009, .08]], { noise: .16, nf: 1300, nd: .006, laut: .75 }) },
    xylo: { u: 52, o: 98, raster: 4, m: k => gezupft(.7, k, [[1, .12, 1], [3.01, .055, .6], [6.2, .024, .34], [10.1, .011, .16]], { noise: .3, nf: 2100, nd: .003, laut: .75 }) },
    glocken: { u: 67, o: 103, raster: 4, m: k => gezupft(2.6, k, [[1, .75, 1], [2.756, .3, .3], [5.404, .11, .15], [8.93, .04, .05]], { an: .0008, laut: .6 }) },
    celesta: { u: 55, o: 98, raster: 4, m: k => gezupft(2, k, [[1, .5, 1], [2.0, .28, .22], [3.98, .13, .3], [7.9, .04, .07]], { noise: .04, nf: 2400, an: .0015, laut: .65 }) },
    pauke: { u: 36, o: 55, raster: 3, m: k => { const x = neu(2), f = hz(k), r = zufall(k); klaenge(x, 0, [[f, .55, 1], [f * 1.5, .42, .62], [f * 1.99, .3, .46], [f * 2.44, .22, .34], [f * 2.89, .16, .28], [f * 4.2, .08, .24], [f * 5.9, .05, .18]], 1, { gl: 1.05, gt: .05, an: .002 }); const h = rauschen(round(.2 * SR), r); filter(h, 'bp', 620, .8); dazu(x, ausklang(h, .001, .02), 0, .8); norm(x, 1); saettigen(x, 1.5); return { x: rand(norm(x, .85), .0005, .5) }; } },
    // instruments without pitch: the midi number picks the variant
    trommel: { u: 0, o: 3, raster: 1, m: v => { const x = neu(.8), f = [92, 118, 150, 196][v], r = zufall(v + 9); klaenge(x, 0, [[f, .15, 1], [f * 1.59, .1, .55], [f * 2.14, .075, .42], [f * 2.65, .055, .36], [f * 3.6, .035, .28], [f * 5.2, .02, .2]], 1, { gl: 1.35, gt: .03, an: .001 }); const h = rauschen(round(.1 * SR), r); filter(h, 'bp', 900, .7); dazu(x, ausklang(h, .0005, .009), 0, .6); norm(x, 1); saettigen(x, 1.6); return { x: rand(norm(x, .8), .0004, .2) }; } },
    tek: { u: 0, o: 1, raster: 1, m: v => { const x = neu(.25), r = zufall(v + 3); klaenge(x, 0, [[520 + v * 90, .03, .7], [930 + v * 120, .02, .5], [1650, .012, .3]]); const h = rauschen(round(.06 * SR), r); filter(h, 'bp', 2300, .8); dazu(x, ausklang(h, .0004, .008), 0, .8); return { x: rand(norm(x, .7), .0003, .08) }; } },
    shaker: { u: 0, o: 2, raster: 1, m: v => { const d = .13, r = zufall(v + 21), h = rauschen(round(d * SR), r); filter(h, 'bp', 5200, .9); filter(h, 'hp', 2500, .7); return { x: rand(norm(huelle(h, [[0, 0], [.028, 1], [.05, .4], [d, 0]]), .5), .002, .03) }; } },
    block: { u: 0, o: 3, raster: 1, m: v => { const x = neu(.22), f = [620, 780, 940, 1120][v]; klaenge(x, 0, [[f, .024, 1], [f * 1.48, .016, .5], [f * 2.6, .008, .3]]); return { x: rand(norm(x, .7), .0003, .06) }; } },
    knochen: { u: 0, o: 2, raster: 1, m: v => { const x = neu(.2), f = [1250, 1480, 1050][v]; klaenge(x, 0, [[f, .016, 1], [f * 1.7, .01, .6], [f * 2.9, .006, .4]]); klaenge(x, .017, [[f * 1.1, .012, .4]]); return { x: rand(norm(x, .6), .0003, .05) }; } },
    triangel: { u: 0, o: 0, raster: 1, m: () => { const x = neu(2.2); klaenge(x, 0, [[2650, .5, .4], [4130, .7, 1], [5480, .5, .6], [6900, .3, .3], [8250, .2, .2]]); return { x: rand(norm(x, .4), .0004, .5) }; } },
    becken: { u: 0, o: 1, raster: 1, m: v => { const d = 3.4, r = zufall(5 + v), h = rauschen(round(d * SR), r), w = rauschen(round(d * SR), r); filter(h, 'hp', 3400, .7); filter(h, 'tp', 9500, .7); filter(w, 'bp', 1900, .6); dazu(h, w, 0, .4); ausklang(h, .003, v ? .35 : .85); const x = neu(d); for (let i = 0; i < 24; i++) { klang(x, 0, r.v(900, 7600), r.v(.2, .9), .05 * r()); } dazu(x, h, 0, .8); return { x: rand(norm(x, .6), .0008, 1) }; } },
    schwell: { u: 0, o: 0, raster: 1, m: () => { const d = 3, r = zufall(77), n = round(d * SR), h = rauschen(n, r), w = rauschen(n, r); filter(h, 'bp', spur(n, [[0, 1700], [d, 5200]], 2), .6); filter(w, 'bp', spur(n, [[0, 420], [d, 1300]], 2), .8); dazu(h, w, 0, .7); for (let i = 0; i < n; i++) { h[i] *= pow(i / n, 2.6); } return { x: rand(norm(h, .7), .05, .05) }; } },
    grosse: { u: 0, o: 0, raster: 1, m: () => { const x = neu(2.2), r = zufall(8); klaenge(x, 0, [[52, .5, 1], [78, .36, .7], [121, .24, .5], [175, .15, .4], [262, .09, .34], [410, .05, .3], [640, .03, .2]], 1, { gl: 1.4, gt: .05, an: .002 }); const h = rauschen(round(.3 * SR), r); filter(h, 'bp', 420, .6); dazu(x, ausklang(h, .001, .04), 0, .9); norm(x, 1); saettigen(x, 1.7); return { x: rand(norm(x, .88), .0006, .6) }; } }
};
