/* ton-dsp.js - building blocks for computed sound: everything works on Float32Array at 48 kHz (SR), runs in the worker ton-werk.js, never touches Web Audio.
   A "Spur" (track) is a curve over time with one value per sample; most functions take a number or a track. */
export const SR = 48000, TAU = Math.PI * 2;
const { sin, cos, exp, min, max, abs, sqrt, tan, pow, floor, round, PI } = Math;
export function zufall(saat) { let a = (saat * 2654435761) >>> 0 || 1; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.v = (u, o) => u + (o - u) * r(); r.pm = b => (r() * 2 - 1) * b; return r; }
export const neu = s => new Float32Array(round(s * SR));
export const db = x => pow(10, x / 20), halb = n => pow(2, n / 12), hz = midi => 440 * pow(2, (midi - 69) / 12);
// curve through [[t, v], ...]; form 0 = eased (cosine), 1 = straight, 2 = geometric (pitch)
export function spur(n, pkt, form = 0) {
    const a = new Float32Array(n); if (typeof pkt === 'number') { return a.fill(pkt); } let i = 0; const erst = pkt[0]; for (; i < min(n, round(erst[0] * SR)); i++) { a[i] = erst[1]; }
    for (let k = 0; k + 1 < pkt.length; k++) { const [t0, v0] = pkt[k], [t1, v1] = pkt[k + 1], s0 = round(t0 * SR), s1 = min(n, round(t1 * SR)), w = 1 / max(1, round(t1 * SR) - s0), q = form === 2 ? v1 / v0 : 0; for (i = max(i, s0); i < s1; i++) { const u = (i - s0) * w, e = u * u * (3 - 2 * u); a[i] = form === 2 ? v0 * pow(q, e) : v0 + (v1 - v0) * (form === 1 ? u : e); } }
    const l = pkt[pkt.length - 1][1]; for (; i < n; i++) { a[i] = l; } return a;
}
// slow random wandering around 0, about -1..1, rate in Hz
export function wandern(n, rate, r) { const a = new Float32Array(n), w = SR / rate; let v0 = r.pm(1), v1 = r.pm(1), p = r(); for (let i = 0; i < n; i++) { p += 1 / w; if (p >= 1) { p -= 1; v0 = v1; v1 = r.pm(1); } const e = p * p * (3 - 2 * p); a[i] = v0 + (v1 - v0) * e; } return a; }
export function rauschen(n, r) { const a = new Float32Array(n); for (let i = 0; i < n; i++) { a[i] = r() * 2 - 1; } return a; }
export function rosa(n, r) { const a = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + w * .5362) * .22; } return a; }
export function braun(n, r) { const a = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) { v = v * .9985 + (r() * 2 - 1) * .055; a[i] = v; } return a; }
// state variable filter in place; f, q = number or track; art 'tp' | 'hp' | 'bp' (peak 1)
export function filter(x, art, f, q = .707) {
    let e1 = 0, e2 = 0, g = 0, k = 0, a1 = 0, a2 = 0, a3 = 0; const fs = typeof f !== 'number', qs = typeof q !== 'number', m = art === 'tp' ? 0 : art === 'hp' ? 1 : 2;
    for (let i = 0; i < x.length; i++) {
        if (!(i & 15) && (i === 0 || fs || qs)) { g = tan(PI * min(.46, (fs ? f[i] : f) / SR)); k = 1 / (qs ? q[i] : q); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
        const v0 = x[i], v3 = v0 - e2, v1 = a1 * e1 + a2 * v3, v2 = e2 + a2 * e1 + a3 * v3; e1 = 2 * v1 - e1; e2 = 2 * v2 - e2; x[i] = m === 0 ? v2 : m === 1 ? v0 - k * v1 - v2 : k * v1;
    } return x;
}
export const kopie = x => Float32Array.from(x);
export function mal(x, y) { if (typeof y === 'number') { for (let i = 0; i < x.length; i++) { x[i] *= y; } } else { const n = min(x.length, y.length); for (let i = 0; i < n; i++) { x[i] *= y[i]; } for (let i = n; i < x.length; i++) { x[i] = 0; } } return x; }
export function dazu(ziel, x, t = 0, g = 1) { const s = round(t * SR), n = min(x.length, ziel.length - s); for (let i = max(0, -s); i < n; i++) { ziel[s + i] += x[i] * g; } return ziel; }
export const huelle = (x, pkt, form) => mal(x, spur(x.length, pkt, form));
// exponential decay with a soft attack
export function ausklang(x, an, tau) { const na = max(1, an * SR), d = exp(-1 / (tau * SR)); let e = 1; for (let i = 0; i < x.length; i++) { x[i] *= i < na ? .5 - .5 * cos(PI * i / na) : (e *= d); } return x; }
// one ringing mode (decaying sine), added into ziel. d = time constant in s, gl = glide: frequency factor at the start, falls to 1 within gt seconds
export function klang(ziel, t0, f, d, a, { ph = 0, an = .0008, gl = 1, gt = .03 } = {}) {
    if (f > SR * .45 || a === 0) { return ziel; } const s = round(t0 * SR), n = min(ziel.length - s, round(d * 7 * SR)), na = max(1, an * SR), dk = exp(-1 / (d * SR)), gk = exp(-1 / (gt * SR)); let e = a, p = ph, w = TAU * f / SR, u = gl - 1;
    for (let i = 0; i < n; i++) { ziel[s + i] += sin(p) * e * (i < na ? i / na : 1); e *= dk; p += w * (1 + u); u *= gk; } return ziel;
}
export const klaenge = (ziel, t0, liste, g = 1, opt) => { for (const [f, d, a] of liste) { klang(ziel, t0, f, d, a * g, opt); } return ziel; };
export function saettigen(x, k) { const n = 1 / Math.tanh(k); for (let i = 0; i < x.length; i++) { x[i] = Math.tanh(x[i] * k) * n; } return x; }
export function rand(x, ein = .002, aus = .02) { const a = min(x.length >> 1, round(ein * SR)), b = min(x.length >> 1, round(aus * SR)); for (let i = 0; i < a; i++) { x[i] *= .5 - .5 * cos(PI * i / a); } for (let i = 0; i < b; i++) { x[x.length - 1 - i] *= .5 - .5 * cos(PI * i / b); } return x; }
export function spitze(x) { let s = 0; for (let i = 0; i < x.length; i++) { const a = abs(x[i]); if (a > s) { s = a; } } return s; }
export const norm = (x, z = 1) => { const s = spitze(x); return s > 1e-9 ? mal(x, z / s) : x; };
// level: loudest 0.2 s as a small tablet speaker gives it back (mostly above 350 Hz), set to dB; the peak never exceeds hoch
export function pegel(x, dB, hoch = .92) { const y = filter(kopie(x), 'hp', 300), b = round(.05 * SR), e = []; for (let i = 0; i < x.length; i += b) { let s = 0; for (let j = i; j < min(x.length, i + b); j++) { s += y[j] * y[j] + .12 * x[j] * x[j]; } e.push(s / b); } let l = 0; for (let i = 0; i < e.length; i++) { let s = 0; for (let j = i; j < min(e.length, i + 4); j++) { s += e[j]; } l = max(l, s / 4); } const g = l > 0 ? db(dB) / sqrt(l) : 0; mal(x, g); const s = spitze(x); return s > hoch ? mal(x, hoch / s) : x; }
// makes a loop of length n - naht out of x: the overlap is blended into the start (equal power for noise)
export function naht(x, s = .5) { const o = round(s * SR), n = x.length - o, y = x.slice(0, n); for (let i = 0; i < o; i++) { const u = i / o * PI / 2; y[i] = x[i] * sin(u) + x[n + i] * cos(u); } return y; }
// a small room inside the buffer: early reflections and four damped feedback lines. lang = seconds to -60 dB, dunkel = cut-off
export function raum(x, { nass = .3, lang = .5, gross = 1, dunkel = 3500 } = {}) {
    const L = [.0297, .0371, .0411, .0437].map(t => round(t * gross * SR)), D = L.map(l => new Float32Array(l)), P = [0, 0, 0, 0], F = [0, 0, 0, 0], g = L.map(l => pow(10, -3 * l / SR / lang)), k = 1 - exp(-TAU * dunkel / SR), n = x.length, y = new Float32Array(n), fr = [.0071, .0113, .0179, .0231].map(t => round(t * gross * SR)), fg = [.6, -.45, .4, -.3];
    for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < 4; j++) { if (i >= fr[j]) { e += x[i - fr[j]] * fg[j]; } } let s = 0; const o = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) { o[j] = D[j][P[j]]; F[j] += (o[j] - F[j]) * k; s += F[j]; } for (let j = 0; j < 4; j++) { D[j][P[j]] = (F[j] - s * .5) * g[j] + e * .5; P[j] = (P[j] + 1) % L[j]; } y[i] = x[i] + nass * (e * .6 + (o[0] - o[1] + o[2] - o[3]) * .6); } return y;
}
// impulse response for the big halls: two independent channels, highs die first, soft onset
export function hallAntwort(sr, { lang, dunkel, vor = .012, tief = 90, saat = 7 }) {
    return [0, 1].map(c => {
        const r = zufall(saat + c * 31), n = round(sr * lang), a = new Float32Array(n), v = round(vor * sr); let l1 = 0, l2 = 0, h = 0, e = 0;
        for (let i = v; i < n; i++) { const t = (i - v) / sr, u = t / lang, f = dunkel * exp(-2.6 * u), k = 1 - exp(-TAU * f / sr), w = (r() * 2 - 1) * exp(-6.4 * u) * min(1, .25 + t / .03); l1 += (w - l1) * k; l2 += (l1 - l2) * k; h += (l2 - h) * (TAU * tief / sr); a[i] = l2 - h; }
        for (let q = 0; q < 9; q++) { const s = v + round(sr * (.004 + .055 * r())); a[s] += r.pm(.35) * (1 - q * .07); }
        for (let i = 0; i < n; i++) { e += a[i] * a[i]; } const g = .5 / sqrt(e), aus = round(sr * .05); for (let i = 0; i < n; i++) { a[i] *= g * min(1, (n - i) / aus); } return a;
    });
}
export { floor, round };
