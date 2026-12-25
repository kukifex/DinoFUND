/* welt.js - the primeval world of the ride: ground in pieces that are used again, forests as many copies, water, sky, far mountains, light, floating things.
     const w = new Welt(LAND.farn, { seed, menge, plan, sz });   w.boden(x, z)   w.weg(x) -> z of the path   w.schritt(dt, kam, x)   w.weg_()  frees everything
   The path is the curve z = weg(x); the world is described in (x, q) with q = z - weg(x), so nothing overlaps in the bends.
   Trees, stones ... stand in lists; six times a second the lists are sorted into near / far / not in view (Wald), so only what is seen costs triangles. */
import * as THREE from '../lib/three.module.js';
import { flicken, ort, zeit, LICHT } from './stoff.js'; import { hautTextur } from './dino.js'; import { FORMEN, FEIN2, zufall, glatt, F } from './welt-formen.js';
const V3 = THREE.Vector3, C = THREE.Color, wert = v => ({ value: v }), min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos, PI = Math.PI;
export const LG = 20, REIHEN = 28; const QS = []; { const h = [.35, 1, 1.7, 2.5, 3.5, 4.7, 6.2, 8, 10.2, 13, 16.5, 21, 27, 35, 46, 61, 82, 112, 155]; for (let i = h.length - 1; i >= 0; i--) { QS.push(-h[i]); } QS.push(...h); }
let sand_tex = null; export const sandTextur = () => { if (!sand_tex) { sand_tex = new THREE.TextureLoader().load('img/sand.webp'); sand_tex.wrapS = sand_tex.wrapT = THREE.RepeatWrapping; sand_tex.colorSpace = THREE.NoColorSpace; sand_tex.anisotropy = 4; } return sand_tex; };

/* smooth noise for the ground, computed (the same on every device) */
export class Rausch {
    constructor(seed) { const z = zufall(seed); this.t = new Float32Array(65536); for (let i = 0; i < 65536; i++) { this.t[i] = z() * 2 - 1; } }
    n(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const t = this.t, a = (j & 255) << 8, b = (j + 1 & 255) << 8, c = i & 255, d = i + 1 & 255; return (t[a | c] * (1 - u) + t[a | d] * u) * (1 - v) + (t[b | c] * (1 - u) + t[b | d] * u) * v; }
    f(x, y, o = 3) { let s = 0, a = .55; for (let k = 0; k < o; k++) { s += a * this.n(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; a *= .5; } return s; }
    g(x, y, o = 4) { let s = 0, a = .55; for (let k = 0; k < o; k++) { s += a * (1 - 2 * Math.abs(this.n(x, y))); x = x * 2.03 + 7.7; y = y * 2.03 + 3.1; a *= .5; } return s; }      // ridges
}
/* values shared by everything that grows and flows */
export const WELT = { uFuss: wert(Array.from({ length: 7 }, () => new THREE.Vector4(0, 0, 1, 0))), uWind: wert(new V3(.8, .3, .1)), uAmbO: wert(new C('#ffffff')), uAmbU: wert(new C('#555544')), uMoos: wert(new C('#5f8a30')), uMoosS: wert(.8), uGlut: wert(1), uStein: wert(null), uLage: wert(0), uRing: wert(Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 9, 0))) };

// ---------- sky ----------
const HIMMEL = { uH0: wert(new C()), uH1: wert(new C()), uH2: wert(new C()), uHS: wert(new C()), uWL: wert(new C()), uWD: wert(new C()), uWS: wert(1), uWolk: wert(null), uTrift: wert(0) };
const GLSL_HIMMEL = `uniform vec3 uH0, uH1, uH2, uHS, uWL, uWD; uniform float uWS, uTrift; uniform sampler2D uWolk;
vec3 himmelF(vec3 d, vec3 so) { float h = max(d.y, 0.); vec3 c = mix(uH2, uH1, smoothstep(0., .22, h)); c = mix(c, uH0, smoothstep(.10, .85, h)); float s = max(dot(d, so), 0.); c += uHS * (pow(s, 5.) * .28 + pow(s, 40.) * .55);
    vec4 w = texture2D(uWolk, vec2(atan(d.z, d.x) / 6.28318 + .5 + uTrift, sqrt(h) * .97 + .015)); vec3 wl = mix(uWD, uWL, w.g) + uHS * pow(s, 9.) * (.35 + .9 * (1. - w.r)); c = mix(c, wl, w.r * uWS); return c; }`;
const WOLKEN = `varying vec2 vUv; uniform vec3 so; uniform float deck, hoch, seed, fein;
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 7; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
float dichte(vec3 d) { vec2 p = d.xz / (d.y + .16) * 1.15 + seed; vec2 q = vec2(fb(p * .9 + 1.3), fb(p * .9 + 7.1)); float a = smoothstep(1. - deck, 1.18 - deck * .75, fb(p + q * 1.5) + .16 * fb(p * 5.)) ; 
    float az = atan(d.z, d.x), hh = d.y; vec2 r = vec2(cos(az), sin(az)); float berg = fb(r * 2.6 + seed) * .42 * hoch + fb(r * 9. + vec2(hh * 7.) + seed) * .16 * hoch; float t = smoothstep(berg, berg - .07, hh + (fb(vec2(az * 9., hh * 26.) + seed) - .5) * .13) * smoothstep(-.02, .05, hh) * hoch; return clamp(max(a, t), 0., 1.); }
void main() { float az = (vUv.x - .5) * 6.28318, h = vUv.y * vUv.y, r = sqrt(max(0., 1. - h * h)); vec3 d = vec3(cos(az) * r, h, sin(az) * r); float a = dichte(d); vec3 z = normalize(d + so * .11 + vec3(0., .035, 0.)); vec3 z2 = normalize(d + so * .03 + vec3(0., .012, 0.)); float b = dichte(z), c = dichte(z2); float l = clamp(.62 + (a - b) * .75 + (a - c) * 1.1 - a * .18 + .28 * (fb(d.xz / (d.y + .3) * 9.) - .5), 0., 1.); gl_FragColor = vec4(a * smoothstep(0., .03, h), l, 0., 1.); }`;
class Himmel {
    constructor(L, r, sz) {
        const H = L.himmel, u = HIMMEL; u.uH0.value.set(H.oben); u.uH1.value.set(H.mitte); u.uH2.value.set(H.unten); u.uHS.value.set(H.schein).multiplyScalar(H.scheinS || 1); u.uWL.value.set(H.wolkeL).multiplyScalar(H.hellW || 1); u.uWD.value.set(H.wolkeD).multiplyScalar(H.hellW || 1); u.uWS.value = H.wolken == null ? 1 : H.wolken;
        const so = new V3(...L.sonne).normalize(); this.rt = new THREE.WebGLRenderTarget(2048, 640, { type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
        const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: WOLKEN, uniforms: { so: wert(so), deck: wert(H.deck == null ? .5 : H.deck), hoch: wert(H.hoch == null ? .8 : H.hoch), seed: wert(H.seed || 3), fein: wert(1) }, depthTest: false, depthWrite: false }), s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), k = new THREE.Camera(); q.frustumCulled = false; s.add(q); const alt = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.render(s, k); r.setRenderTarget(alt); r.shadowMap.autoUpdate = auto; q.geometry.dispose(); m.dispose(); u.uWolk.value = this.rt.texture;
        const mond = H.mond ? new V3(...H.mond).normalize() : null;
        this.m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...HIMMEL, so: LICHT.uSonneR, uZeit: zeit, uMond: wert(mond || new V3(0, -1, 0)), uSterne: wert(H.sterne || 0), uScheibe: wert(H.scheibe == null ? 1 : H.scheibe) }, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 800. + cameraPosition, 1.); gl_Position = p.xyww; gl_Position.z *= .99999; }',
            fragmentShader: `varying vec3 vD; uniform vec3 so, uMond; uniform float uZeit, uSterne, uScheibe; ${GLSL_HIMMEL}
            float hs(vec3 p) { return fract(sin(dot(p, vec3(12.989, 78.233, 37.719))) * 43758.5453); }
            void main() { vec3 d = normalize(vD); vec3 c = himmelF(d, so); float w = texture2D(uWolk, vec2(atan(d.z, d.x) / 6.28318 + .5 + uTrift, sqrt(max(d.y, 0.)) * .97 + .015)).r; float s = dot(d, so); c += uHS * uScheibe * smoothstep(.99925, .99965, s) * 9. * (1. - w * .85);
                if (uSterne > 0.) { vec3 g = d * 95., i = floor(g), f = fract(g) - .5; float r = hs(i); float st = step(.965, r) * smoothstep(.34, .02, length(f + (vec3(hs(i + 3.), hs(i + 5.), hs(i + 9.)) - .5) * .5)); float fun = .72 + .28 * sin(uZeit * (1. + 2. * hs(i + 1.)) + r * 900.); c += vec3(.85, .92, 1.) * st * fun * uSterne * (.4 + 1.6 * hs(i + 7.)) * smoothstep(.02, .3, d.y) * (1. - w);
                    float band = exp(-pow(dot(d, normalize(vec3(.35, .45, -.82))) * 4.2, 2.)); c += vec3(.10, .13, .22) * band * uSterne * (1. - w * .7) * smoothstep(0., .35, d.y);
                    float m = dot(d, uMond); vec3 mq = normalize(cross(uMond, vec3(0., 1., 0.))); vec2 mp = vec2(dot(d, mq), dot(d, cross(mq, uMond))) * 21.; float ma = smoothstep(.99885, .99893, m); float fl = .5 + .5 * sin(mp.x * 5. + sin(mp.y * 6.)) * sin(mp.y * 4.3 + 1.); c = mix(c, vec3(1.35, 1.30, 1.12) * (.78 + .22 * smoothstep(.3, .6, fl)), ma * (1. - w * .7)); c += vec3(.35, .42, .55) * (pow(max(m, 0.), 90.) * .55 + pow(max(m, 0.), 9.) * .18); }
                gl_FragColor = vec4(max(c, 0.), 1.); }` });
        this.o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), this.m); this.o.frustumCulled = false; this.o.renderOrder = -5; sz.add(this.o);
    }
    weg() { this.rt.dispose(); this.m.dispose(); this.o.geometry.dispose(); HIMMEL.uWolk.value = null; }
}
/* under water: the light from above instead of a sky */
class Wasserhimmel {
    constructor(L, r, sz) {
        const H = L.himmel; this.m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: wert(new C(H.oben)), b: wert(new C(H.mitte)), c: wert(new C(H.unten)), so: LICHT.uSonneR, uZeit: zeit, uS: wert(H.scheinS || 1) }, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 800. + cameraPosition, 1.); gl_Position = p.xyww; gl_Position.z *= .99999; }',
            fragmentShader: `varying vec3 vD; uniform vec3 a, b, c, so; uniform float uZeit, uS; void main() { vec3 d = normalize(vD); vec3 f = mix(b, c, smoothstep(.0, -.35, d.y)); f = mix(f, a, pow(smoothstep(-.05, 1., d.y), .9)); if (d.y > .05) { vec2 p = d.xz / d.y * 1.5; float z = uZeit * .6; vec2 i = p; float k = 1.; for (int n = 0; n < 4; n++) { float t = z * (1. - .3 / float(n + 1)); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); k += 1. / length(p / (sin(i + t) * 50.)) * .012; } float g = pow(abs(1.2 - pow(k / 1.4, 1.4)), 6.); f += a * min(g, 2.5) * smoothstep(.12, .75, d.y) * .8 * uS; } float s = max(dot(d, normalize(so + vec3(0., .5, 0.))), 0.); f += a * pow(s, 14.) * .9 * uS; gl_FragColor = vec4(f, 1.); }` });
        this.o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), this.m); this.o.frustumCulled = false; this.o.renderOrder = -5; sz.add(this.o); this.rt = null;
    }
    weg() { this.m.dispose(); this.o.geometry.dispose(); }
}
/* surfaces, painted once at the start: R G = slope, B = brightness (stein 0: clumps of moss and litter, 1: layers and cracks of rock and bark), A = fine grain; repeat without a seam */
export function grundTextur(r, stein = 0) {
    const rt = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
    const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vUv; uniform float uSt; vec2 h22(vec2 p) { vec3 a = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); a += dot(a, a.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }
        float n(vec2 u, float f, float s) { vec2 p = u * f, i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); float a = h22(mod(i, f) + s).x, b = h22(mod(i + vec2(1., 0.), f) + s).x, c = h22(mod(i + vec2(0., 1.), f) + s).x, d = h22(mod(i + 1., f) + s).x; return mix(mix(a, b, q.x), mix(c, d, q.x), q.y); }
        float klump(vec2 u, float f, float s) { vec2 p = u * f, i = floor(p), q = fract(p); float d = 1.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), o = h22(mod(i + g, f) + s); d = min(d, length(g + o - q) / (.55 + .7 * o.x)); } return 1. - d; }
        float grat(vec2 u, float f, float s) { return 1. - abs(n(u, f, s) * 2. - 1.); }
        vec3 fels(vec2 u) { vec2 w = u + .06 * vec2(n(u, 4., 3.), n(u, 4., 9.)) + .02 * vec2(n(u, 13., 2.), n(u, 13., 5.)); float a = n(w, 3., 1.) * .30 + n(w, 7., 2.) * .26 + n(w, 15., 3.) * .18 + n(w, 32., 4.) * .14 + n(w, 70., 5.) * .12; float r = pow(grat(w, 5., 6.), 9.) * .75 + pow(grat(w, 11., 7.), 10.) * .5; float f = n(u, 90., 6.) * .5 + n(u, 170., 8.) * .5; float h = a * 1.15 - r * .30 + f * .10; return vec3(h, a * 1.1 - r * .36 + .12, f); }
        vec3 hoch(vec2 u) { if (uSt > .5) return fels(u); vec2 w = u + .03 * vec2(n(u, 7., 3.), n(u, 7., 9.)); float k = klump(w, 13., 1.) * .5 + klump(w, 29., 5.) * .3 + klump(w, 61., 8.) * .2; float f = n(u, 24., 2.) * .35 + n(u, 60., 4.) * .3 + n(u, 128., 6.) * .35; return vec3(k * .75 + f * .35, k, f); }
        void main() { float e = 1. / 512.; vec3 h = hoch(vUv); float x = hoch(vUv + vec2(e, 0.)).x - h.x, y = hoch(vUv + vec2(0., e)).x - h.x; gl_FragColor = vec4(clamp(x * 3.2 + .5, 0., 1.), clamp(y * 3.2 + .5, 0., 1.), clamp(h.y * .9 + .2, 0., 1.), h.z); }`, uniforms: { uSt: wert(stein) }, depthTest: false, depthWrite: false, blending: THREE.NoBlending }), s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); const alt = r.getRenderTarget(); r.setRenderTarget(rt); r.render(s, new THREE.Camera()); r.setRenderTarget(alt); q.geometry.dispose(); m.dispose(); return rt;
}
/* far mountains: rings of real relief around the eye, each further ring paler */
class Ferne {
    constructor(L, sz, rs) {
        const seg = 420, P = [], N = [], I = [], A = []; const R = L.ferne; let ab = 0;
        for (const [k, g] of R.entries()) {
            const Z = 5, hs = []; for (let i = 0; i <= seg; i++) { const w = i / seg * 2 * PI, x = cos(w), z = sin(w); hs.push(max(0, g.h(w, x, z, rs))); }
            for (let j = 0; j <= Z; j++) { const t = j / Z; for (let i = 0; i <= seg; i++) { const w = (i % seg) / seg * 2 * PI, h = hs[i % seg], f = j === Z ? 1 : t + (j ? .10 * rs.n(i * .31 + k * 9, j * 3.7) : 0), y = -14 + (h + 14) * f, r = g.r * (1 + .16 * t + .02 * rs.n(i * .23, j * 2.1 + k * 5)); P.push(cos(w) * r, y, sin(w) * r); A.push(g.dunst, g.gluehen ? g.gluehen(w) * (t > .9 ? 1 : 0) : 0, f * h); } }
            for (let j = 0; j < Z; j++) { for (let i = 0; i < seg; i++) { const a = ab + j * (seg + 1) + i; I.push(a, a + 1, a + seg + 2, a, a + seg + 2, a + seg + 1); } } ab += (Z + 1) * (seg + 1);
        }
        const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(new THREE.BufferAttribute(P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeVertexNormals(); const n = g.getAttribute('normal').array; for (let i = 0; i < n.length; i += 3) { if (n[i] * P[i] + n[i + 2] * P[i + 2] > 0) { n[i] *= -1; n[i + 1] *= -1; n[i + 2] *= -1; } } g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(A), 3)); void N;
        this.m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...HIMMEL, so: LICHT.uSonneR, uF1: wert(new C(L.ferneF[0])), uF2: wert(new C(L.ferneF[1])), uD: LICHT.uDunstF, uDS: LICHT.uDunstS, uSo: wert(new C(L.sonneF).multiplyScalar(L.sonneS / PI)), uAO: WELT.uAmbO, uHaut: wert(hautTextur()), uZeit: zeit, uGl: wert(new C('#ff6a1c')) },
            vertexShader: 'attribute vec3 aD; varying vec3 vN, vA, vW; void main() { vN = normal; vA = aD; vec3 p = position + vec3(cameraPosition.x, 0., cameraPosition.z); vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
            fragmentShader: `varying vec3 vN, vA, vW; uniform vec3 so, uF1, uF2, uD, uDS, uSo, uAO, uGl; uniform sampler2D uHaut; uniform float uZeit;
            void main() { vec3 d = normalize(vW - vec3(0., 4., 0.)), n = normalize(vN); float w = atan(vW.z, vW.x); vec2 q = vec2(w * 9., vW.y * .018); float t = texture2D(uHaut, q * vec2(1., 1.)).b, t2 = texture2D(uHaut, q * vec2(4.2, 3.)).r; vec3 f = mix(uF1, uF2, smoothstep(.3, .7, t + (n.y - .5) * .5)); f *= .72 + .5 * t2; float ru = texture2D(uHaut, vec2(w * 7. + t * .10, vW.y * .0042 + .3)).b * .6 + texture2D(uHaut, vec2(w * 17. + t * .16, vW.y * .007)).b * .4; f *= mix(1., .45 + 1.15 * smoothstep(.32, .68, ru), smoothstep(14., 60., vA.z)); float li = max(dot(n, so) * .8 + .2, 0.); vec3 c = f * (uAO * .8 + uSo * li); float s = pow(max(dot(d, so), 0.), 4.); vec3 du = mix(uD, uDS, s); float fd = clamp(vA.x + (1. - vA.x) * exp(-max(vA.z, 0.) * .055) * .95, 0., 1.); c = mix(c, du, fd); c += uGl * vA.y * (1.2 + .35 * sin(uZeit * 1.3 + w * 20.)); gl_FragColor = vec4(c, 1.); }` });
        this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = -4; sz.add(this.o);
        if (L.rauch) {      // slow clouds of smoke above the craters
            const q = this.rg = new THREE.BufferGeometry(), RP = [], RU = [], RI = []; for (const [w, r, h, gr] of L.rauch) { const a = RP.length / 3, B = 150 * gr, H = 330 * gr, rr = r * 1.10, sx = -sin(w), sz2 = cos(w); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { RP.push(cos(w) * rr + sx * u * B, h - 26 * gr + v * H, sin(w) * rr + sz2 * u * B); RU.push(u, v, w); } RI.push(a, a + 1, a + 2, a, a + 2, a + 3); } q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RP), 3)); q.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(RU), 3)); q.setIndex(RI);
            this.rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uZeit: zeit, uD: LICHT.uDunstF, uDS: LICHT.uDunstS, uGl: wert(new C('#ff7a2c')) }, vertexShader: 'attribute vec3 aU; varying vec3 vU; void main() { vU = aU; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(cameraPosition.x, 0., cameraPosition.z), 1.); }',
                fragmentShader: `varying vec3 vU; uniform float uZeit; uniform vec3 uD, uDS, uGl; float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); } float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.05 + 3.1; a *= .5; } return s; }
                void main() { float t = uZeit * .05, v = vU.y; vec2 p = vec2(vU.x - v * v * .55 + .10, v); float b = .07 + .55 * pow(v, .8); vec2 q = vec2(p.x * 2.4 + vU.z * 7., v * 3.2 - t * 1.6); float f = fb(q + fb(q * 1.6 + t)); float a = smoothstep(1., .35, abs(p.x) / b + (f - .5) * 1.3) * smoothstep(0., .04, v) * smoothstep(1., .45, v) * .9; float l = clamp(.5 + (f - fb(q + vec2(.22, .16) + fb(q * 1.6 + t))) * 3.4, 0., 1.); vec3 c = mix(vec3(.10, .085, .11), mix(uD, uDS, .6) * .95, pow(l, 1.4)); c += uGl * smoothstep(.16, 0., v) * (.35 + .9 * (1. - l)); gl_FragColor = vec4(c, a); }` });
            this.ro = new THREE.Mesh(q, this.rm); this.ro.frustumCulled = false; this.ro.renderOrder = -3; sz.add(this.ro);
        }
    }
    weg() { this.g.dispose(); this.m.dispose(); if (this.rg) { this.rg.dispose(); this.rm.dispose(); } }
}

// ---------- one material for everything that grows, for wood and stone ----------
const UMGEBUNG = 'vec3 nA = inverseTransformDirection(normal, viewMatrix); totalEmissiveRadiance += diffuseColor.rgb * mix(uAmbU, uAmbO, nA.y * .5 + .5);';
export function pflanzenStoff(o = {}) {
    const m = new THREE.MeshLambertMaterial({ side: o.einseitig ? THREE.FrontSide : THREE.DoubleSide });
    return flicken(m, { uFuss: WELT.uFuss, uWind: WELT.uWind, uAmbO: WELT.uAmbO, uAmbU: WELT.uAmbU, uMoos: WELT.uMoos, uMoosS: WELT.uMoosS, uGlut: WELT.uGlut, uStein: WELT.uStein, uLage: WELT.uLage }, {
        schluessel: 'pflanze', vKopf: 'attribute vec4 farbe; varying vec4 vF; varying vec3 vNW, vLO; varying vec2 vTo; uniform float uZeit; uniform vec4 uFuss[7]; uniform vec3 uWind;',
        vVorher: `{ mat4 im = modelMatrix;
            #ifdef USE_INSTANCING
                im = modelMatrix * instanceMatrix;
            #endif
            vF = farbe; vec3 u0 = im[3].xyz, wo = (im * vec4(transformed, 1.)).xyz; float fl = farbe.w > 9. ? farbe.w - 10. : max(0., farbe.w); vTo = fract(sin(vec2(dot(u0.xz, vec2(12.9, 78.2)), dot(u0.xz, vec2(39.3, 11.1)))) * 437.5); vNW = normalize(mat3(im) * normal.xyz); vLO = transformed * length(im[0].xyz);
            float ph = dot(u0.xz, vec2(.31, .47)) + vTo.x; vec3 o = vec3(uWind.x, 0., uWind.y) * (.45 + .6 * sin(uZeit * 1.25 + ph + wo.y * .22) + .28 * sin(uZeit * 3.4 + ph * 2.3 + wo.x * 1.1 + wo.y)) * fl * uWind.z; o.y -= abs(o.x) * .3 * fl;
            float tief = 1. - smoothstep(1.6, 3.6, wo.y - u0.y); if (fl > 0. && tief > 0.) for (int i = 0; i < 7; i++) { vec2 d = wo.xz - uFuss[i].xy; float a = dot(d, d) / (uFuss[i].z * uFuss[i].z); if (a < 4.) { float k = exp(-a * 1.3) * uFuss[i].w * min(1., fl * 1.6) * tief; o.xz += d / (length(d) + .05) * k; o.y -= abs(k) * .62; } }
            #ifdef USE_INSTANCING
            if (farbe.w > -.5 || wo.y - u0.y < 3.) transformed *= mix(smoothstep(1.4, 3.4, distance(cameraPosition, u0)), 1., step(4., length(im[0].xyz) * 1.));
            #endif
            transformed += (transpose(mat3(im)) * o) / dot(im[0].xyz, im[0].xyz); }`,
        fKopf: 'varying vec4 vF; varying vec3 vNW, vLO; varying vec2 vTo; uniform sampler2D uStein; uniform vec3 uAmbO, uAmbU, uMoos; uniform float uMoosS, uGlut, uLage;',
        farbe: `vec3 pf = clamp(vF.rgb, 0., 4.); float  istH = step(vF.w, -.5), istS = step(vF.w, -1.5), gl = step(9., vF.w); vec3 aN = abs(vNW); vec2 uvS = aN.y > max(aN.x, aN.z) ? vWelt.xz : aN.x > aN.z ? vWelt.zy : vWelt.xy; vec2 uvH = vec2((aN.x > aN.z ? vLO.z : vLO.x) * .62, vLO.y * .085); vec2 uvT = mix(uvH, uvS * vec2(.17, .23), istS); vec4 tx = texture2D(uStein, uvT);
            pf *= mix(vec3(1. + .5 * (vTo.x - .55), 1. + .06 * (vTo.y - .5), 1. - .5 * (vTo.x - .6)) * (.74 + .46 * vTo.y), vec3(1.), max(istH, gl));
            if (istH > .5) { float k = tx.b; pf *= .34 + 1.12 * k; pf *= 1. + uLage * istS * .32 * sin(vWelt.y * 5.5 + tx.b * 5. + vTo.x * 6.); float mo = smoothstep(.50, .74, vNW.y + (tx.b - .55) * .8 + (tx.a - .5) * .35) * uMoosS * istS * step(-2.5, vF.w); pf = mix(pf, uMoos * (.55 + .35 * tx.a + .35 * tx.b), mo); }
            diffuseColor.rgb = pf;`,
        normal: 'normal = normalize(vNormal); if (istH > .5) { vec2 sl = tx.rg - .5; vec3 tw = aN.y > max(aN.x, aN.z) ? vec3(sl.x, 0., sl.y) : aN.x > aN.z ? vec3(0., sl.y, sl.x) : vec3(sl.x, sl.y, 0.); normal = normalize((viewMatrix * vec4(normalize(vNW - tw * 1.5), 0.)).xyz); }', durch: '.34 * (1. - istH)',
        ende: UMGEBUNG + ' totalEmissiveRadiance += pf * gl * uGlut;'
    });
}
/* lists of plants, sorted into near and far copies */
const _m = new THREE.Matrix4();
export class Wald {
    constructor(sz, scheiben) { this.sz = sz; this.scheiben = scheiben; this.arten = {}; this.liste = []; this.m = pflanzenStoff(); this.t = 0; this.weite = 1; }
    neu(name, o) {      // o: nah, fern (geometries), jeScheibe, grenze = near up to (m at size 1), weit, r = radius, schatten
        const n = o.je * this.scheiben, a = { name, ...o, d: new Float32Array(n * 7), n: new Uint16Array(this.scheiben), kappeN: min(n, o.nahMax || 90) }; const mach = (g, k) => { const m = new THREE.InstancedMesh(g, this.m, k); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.sz.add(m); return m; };
        a.mN = mach(o.nah, a.kappeN); a.mN.castShadow = o.schatten !== false && !o.niedrig; a.mF = o.fern ? mach(o.fern, n) : null; a.kappeG = o.r > 3 ? 4 : 14; a.mG = o.ganz ? mach(o.ganz, a.kappeG) : null; if (a.mG) { a.mG.castShadow = a.mN.castShadow; } this.arten[name] = a; this.liste.push(a); return a;
    }
    leere(s) { for (const a of this.liste) { a.n[s] = 0; } }
    setz(name, s, x, y, z, dreh, gr, nx = 0, nz = 0, hy = 1) { const a = this.arten[name]; if (a.n[s] >= a.je) { return false; } const o = (s * a.je + a.n[s]++) * 7, d = a.d; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = dreh; d[o + 4] = gr; d[o + 5] = nx + Math.round(hy * 100) * 10; d[o + 6] = nz; return true; }
    sortiere(kam, tier) {
        const e = kam.matrixWorld.elements, fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1, dx = fx / fl, dz = fz / fl, px = kam.position.x, pz = kam.position.z, tn = Math.tan(kam.fov * PI / 360) * kam.aspect * 1.12; let summe = 0;
        for (const a of this.liste) {
            const v0 = this.weite, d = a.d, G = a.grenze * (.6 + .4 * v0), W = a.weit * (.72 + .28 * v0), duenn = a.niedrig ? Math.round(20 * v0) : 20, r = a.r, N = a.mN.instanceMatrix.array, Fe = a.mF && a.mF.instanceMatrix.array, Ga = a.mG && a.mG.instanceMatrix.array, G2 = a.ganzNah || 7.5; let n = 0, f = 0, gz = 0;
            for (let s = 0; s < this.scheiben; s++) { const st = s * a.je; for (let i = 0; i < a.n[s]; i++) {
                if (i % 20 >= duenn) { continue; } const o = (st + i) * 7, x = d[o] - px, z = d[o + 2] - pz, g = d[o + 4], v = x * dx + z * dz, q = Math.abs(x * dz - z * dx), R = r * g; const tx = d[o] - tier.x, tz = d[o + 2] - tier.z, schattig = a.schatten !== false && tx * tx + tz * tz < 26 * 26; if (v < -R - (schattig ? 14 : 1) || !schattig && q > max(0, v) * tn + R + 1.5) { continue; } const w = Math.hypot(x, z); if (w > W) { continue; }
                let nah = w < G * (.55 + .45 * g) && n < a.kappeN; if (!nah && !Fe) { if (n >= a.kappeN) { continue; } nah = true; } const ga = Ga && w < G2 && gz < a.kappeG, T = ga ? Ga : nah ? N : Fe, k = (ga ? gz++ : nah ? n++ : f++) * 16, c = cos(d[o + 3]), si = sin(d[o + 3]), hy = Math.floor((d[o + 5] + 5) / 10) / 100, nx = d[o + 5] - Math.round(hy * 1000), nz = d[o + 6], ein = glatt(W, W * .86, w), gg = g * (.25 + .75 * ein), gh = gg * hy;
                T[k] = c * gg; T[k + 1] = 0; T[k + 2] = -si * gg; T[k + 3] = 0; T[k + 4] = nx * gh; T[k + 5] = gh; T[k + 6] = nz * gh; T[k + 7] = 0; T[k + 8] = si * gg; T[k + 9] = 0; T[k + 10] = c * gg; T[k + 11] = 0; T[k + 12] = d[o]; T[k + 13] = d[o + 1]; T[k + 14] = d[o + 2]; T[k + 15] = 1;
            } }
            for (const [m, z] of [[a.mN, n], [a.mF, f], [a.mG, gz]]) { if (m) { m.count = z; m.visible = z > 0; const b = m.instanceMatrix; b.clearUpdateRanges(); if (z) { b.addUpdateRange(0, z * 16); b.needsUpdate = true; } } } summe += n + f + gz;
        }
        this.summe = summe;
    }
    weg() { for (const a of this.liste) { for (const m of [a.mN, a.mF, a.mG]) { if (m) { m.geometry.dispose(); m.dispose(); this.sz.remove(m); } } } this.m.dispose(); this.liste = []; }
}

const HOCH = { breitfarn: 1.75, schachtelhalm: 2.4, bluetenbusch: 1.15, palmfarn: 1.7, schilf: 2.5, farn: .85, toterbaum: 6, basalt: 2, tang: 8, leuchtblume: 1.0, trockenstrauch: .95, roehrenschwamm: 1.6, faecherkoralle: 1.3, fels: 1.1, tafelfels: 1, seegras: 1.3 };
// ---------- the world ----------
export class Welt {
    constructor(L, o) {
        const uhr = [performance.now()], tick = () => uhr.push(performance.now()); this.uhr = uhr; this.L = L; this.sz = o.sz; this.r = o.r; this.menge = o.menge == null ? 1 : o.menge; this.seed = o.seed || 7; this.rs = new Rausch(this.seed); const z = zufall(this.seed + 5); this.ph = [z() * 6, z() * 6, z() * 6, z() * 6]; this.mulden = o.mulden || []; this.frei = o.frei || []; this.x0 = o.x0 || 0; this.wasserY = L.wasser == null ? null : L.wasser;
        this.stein = grundTextur(this.r, 1); WELT.uStein.value = this.stein.texture; tick(); this.licht(); this.himmel = L.nass ? new Wasserhimmel(L, this.r, this.sz) : new Himmel(L, this.r, this.sz); this.ferne = L.ferne && L.ferne.length ? new Ferne(L, this.sz, this.rs) : null;
        tick(); this.vor = o.vor || 180; this.hinten = o.hinten || 80; this.ns = Math.ceil((this.vor + this.hinten) / LG) + 1; this.slots = Array.from({ length: this.ns }, () => ({ i: null, neu: 0 })); this.bodenBau(); if (L.wasser != null || this.mulden.some(m => m.wasser)) { this.wasserBau(); }
        tick(); this.wald = new Wald(this.sz, this.ns); this.pflanzen = []; for (const p of L.pflanzen) { const n = max(1, Math.round(p.je * (p.fest ? 1 : this.menge))); this.wald.neu(p.name, { nah: FORMEN[p.form || p.name](1, p.seed || 1, p.f1, p.f2), ganz: FEIN2.includes(p.form || p.name) ? FORMEN[p.form || p.name](2, p.seed || 1, p.f1, p.f2) : null, ganzNah: p.name === 'baumfarn' ? 11 : 6.5, fern: p.nurNah ? null : FORMEN[p.form || p.name](0, p.seed || 1, p.f1, p.f2), je: n + 3, grenze: p.grenze || 26, weit: p.weit || 150, r: p.r || 2, niedrig: p.niedrig && p.name !== 'palmfarn' && p.name !== 'fels', schatten: p.schatten, nahMax: p.nahMax || 70 }); this.pflanzen.push({ ...p, n }); }
        this.fuesse = []; this.ringe = []; this.takt = 9; tick();
    }
    // light of the place
    licht() {
        const L = this.L, so = new V3(...L.sonne).normalize(); this.so = so; ort({ art: L.nass ? 3 : 2, sonne: so, dunst: L.dunst, dunstF: L.dunstF, dunstS: L.dunstS, wolken: L.wolkenS == null ? .45 : L.wolkenS, kante: L.kante || '#ffd9a0', kanteS: L.kanteS == null ? .4 : L.kanteS });
        const s = this.sonne = new THREE.DirectionalLight(L.sonneF, L.sonneS); s.castShadow = true; Object.assign(s.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 110 }); s.shadow.camera.updateProjectionMatrix(); s.shadow.bias = -.0007; s.shadow.normalBias = .045; s.shadow.radius = 2; this.sz.add(s, s.target);
        WELT.uAmbO.value.set(L.ambO).multiplyScalar(L.ambS || 1); WELT.uAmbU.value.set(L.ambU).multiplyScalar(L.ambS || 1); WELT.uMoos.value.set(L.moos || '#5f8a30'); WELT.uMoosS.value = L.moosS == null ? .8 : L.moosS; WELT.uGlut.value = L.glut || 1; WELT.uLage.value = L.schicht || 0; WELT.uWind.value.set(...(L.wind || [.8, .35, .22]));
    }
    schattenGross(n) { const m = this.sonne.shadow; if (m.mapSize.x !== n) { m.mapSize.set(n, n); if (m.map) { m.map.dispose(); m.map = null; } } }
    // ---- shape of the land ----
    weg(x) { const p = this.ph; return 9 * sin(x / 33 + p[0]) + 4.4 * sin(x / 17.3 + p[1]); }
    wegS(x) { const p = this.ph; return 9 / 33 * cos(x / 33 + p[0]) + 4.4 / 17.3 * cos(x / 17.3 + p[1]); }      // slope dz/dx
    wegH(x) { const p = this.ph, w = this.L.welle == null ? 1 : this.L.welle; return (this.L.wegH || 0) + w * (.9 * sin(x / 21 + p[2]) + .45 * sin(x / 9.7 + p[3])); }
    muld(x, q) { let t = 0; for (const m of this.mulden) { if (x - m.x > 30 || m.x - x > 30) { continue; } const d = Math.abs(x - m.x - (sin(q * .21 + m.x) - sin(m.x)) * m.b * 1.3 - q * (m.schief || 0)); if (d < m.b * 2.2) { t = max(t, m.t * glatt(m.b * (m.wand || 1.7), m.b * .45, d) * (1 - .0 * q)); } } return t; }
    hoehe(x, q) {      // height at the place (x, q)
        const L = this.L, a = Math.abs(q), w = this.wegH(x), k = glatt(L.breit || 2.2, L.rand || 7, a + .7 * this.rs.n(x * .19, q * .07 + 3)); let h = k > 0 ? w + (L.hoehe(x, q, this.rs, w, this) - 0) * k : w; if (q > 1.8 && q < 24) { const o = h - (w - .10 - .022 * q); if (o > 0) { h -= o * glatt(1.8, 4.5, q) * (1 - glatt(13, 23, q)) * .92; } } h += .05 * this.rs.n(x * .9, q * .9) - .10 * glatt(2, .4, a); return h - this.muld(x, q);
    }
    boden(x, z) { return this.hoehe(x, z - this.weg(x)); }
    nass(x, q) {      // water level here or null
        for (const m of this.mulden) { if (m.wasser && Math.abs(x - m.x) < 16 + m.b * 3) { const d = Math.abs(x - m.x - (sin(q * .21 + m.x) - sin(m.x)) * m.b * 1.3); if (d < m.b * 2.4) { return this.wegH(m.x) - m.t * .42; } } } return this.wasserY;
    }
    // ---- ground ----
    bodenBau() {
        const nx = REIHEN, nq = QS.length, I = []; for (let i = 0; i < nx; i++) { for (let j = 0; j < nq - 1; j++) { const a = i * nq + j, b = a + nq; I.push(a, a + 1, b + 1, a, b + 1, b); } } const idx = this.idx = new THREE.BufferAttribute(new Uint16Array(I), 1);
        const L = this.L, u = { uB0: wert(new C(L.boden[0])), uB1: wert(new C(L.boden[1])), uB2: wert(new C(L.boden[2])), uWeg: wert(new C(L.boden[3])), uFels: wert(new C(L.boden[4])), uFels2: wert(new C(L.boden[5] || L.boden[4])), uRip: wert(L.rippel || 0), uSchicht: wert(L.schicht || 0), uGl: wert(new C(L.lava || '#ff6a18')), uHaut: wert(hautTextur()), uGrund: wert((this.grund = grundTextur(this.r)).texture), uSand: wert(sandTextur()), uAmbO: WELT.uAmbO, uAmbU: WELT.uAmbU, uNassD: wert(L.nassD == null ? .55 : L.nassD), uGruen: wert(L.gruenF || 0), uMoos: WELT.uMoos }; if (L.nass) { u.uNassD.value = 1; }
        this.mB = flicken(new THREE.MeshLambertMaterial(), u, { schluessel: 'boden', vKopf: 'attribute vec4 aB; varying vec4 vB; varying vec3 vNW;', vAnfang: 'vB = aB; vNW = normal;', fKopf: 'varying vec4 vB; varying vec3 vNW; uniform sampler2D uHaut, uSand, uGrund; uniform vec3 uB0, uB1, uB2, uWeg, uFels, uFels2, uGl, uAmbO, uAmbU; uniform float uRip, uSchicht, uNassD, uGruen; uniform vec3 uMoos;',
            farbe: `vec2 q = vWelt.xz; vec4 a = texture2D(uHaut, q * .013), b = texture2D(uHaut, q * .071 + .3), c = texture2D(uGrund, q * .33), e = texture2D(uGrund, q * .097 + .1); vec4 sa = texture2D(uSand, q * .31), sb = texture2D(uSand, q * .055); float n = a.b * .55 + b.b * .45; vec3 g = mix(uB0, uB1, smoothstep(.40, .60, n)); g = mix(g, uB2, smoothstep(.50, .80, e.b * .6 + b.b * .5) * .7);
                float korn = mix(c.b * .55 + e.b * .25 + c.a * .35, sa.r, uRip); float st = 1. - smoothstep(.58, .80, vNW.y + (b.b - .5) * .3); float ba = sin(vWelt.y * 2.6 + a.b * 7. + b.b * 2.) * .5 + .5; vec3 fe = mix(uFels, uFels2, mix(b.b, ba, uSchicht)); float weg = smoothstep(.38, .62, vB.x + (e.b - .5) * .7 + (c.b - .5) * .35); g = mix(g, uWeg * (.82 + .3 * e.b), weg * (1. - st)); if (uGruen > 0.) g = mix(g, uMoos * (.5 + .7 * e.b), uGruen * smoothstep(1.4, 3.6, vWelt.y + (b.b - .5) * 3.) * (1. - st)); g = mix(g, fe, st);
                g *= mix(.42 + .98 * korn, .80 + .22 * korn + .16 * sb.g * uRip, uRip); g *= vB.w * mix(.78, 1.14, smoothstep(.34, .66, b.b * .6 + a.g * .4)); float nah = 1. - smoothstep(6., 34., distance(cameraPosition, vWelt)); float nas = vB.y; g *= mix(1., uNassD, nas);
                float ri = smoothstep(.34, .12, texture2D(uHaut, q * .030 + .5).r) * smoothstep(.02, .35, vB.z) + smoothstep(.55, .95, vB.z); g *= 1. - .6 * min(1., vB.z * 1.4); diffuseColor.rgb = g;`,
            normal: '{ vec2 sl = (c.rg - .5) * 1.5 + (e.rg - .5) * 1.2; sl = mix(sl, vec2(texture2D(uSand, q * .055 + vec2(0., .012)).g - sb.g, 0.).yx * vec2(1.4) + sl * .25, uRip); normal = normalize((viewMatrix * vec4(normalize(vNW - vec3(sl.x, 0., sl.y) * (.15 + .6 * nah)), 0.)).xyz); }', ende: UMGEBUNG + ` { vec3 vS = normalize(vViewPosition); vec3 rf = reflect(-vS, normal); float gz = pow(max(dot(inverseTransformDirection(rf, viewMatrix), uSonneR), 0.), 24.); totalEmissiveRadiance += (uDunstS * gz * .9 + uDunstF * .22 * pow(1. - max(dot(normal, vS), 0.), 3.)) * nas * lichtHier; } totalEmissiveRadiance += uGl * ri * (1.6 + .5 * sin(uZeit * 1.4 + q.x * .7 + q.y * .5));` });
        for (const s of this.slots) { const g = new THREE.BufferGeometry(), n = (nx + 1) * nq; for (const [k, w, T] of [['position', 3, Float32Array], ['normal', 3, Float32Array], ['aB', 4, Float32Array]]) { g.setAttribute(k, new THREE.BufferAttribute(new T(n * w), w)); } g.setIndex(idx); g.boundingSphere = new THREE.Sphere(); s.o = new THREE.Mesh(g, this.mB); s.o.receiveShadow = true; s.o.visible = false; this.sz.add(s.o); }
        this.hf = new Float32Array((nx + 3) * nq);
    }
    fuelle(s, i, teil) {      // builds the piece number i into slot s; in four parts, so that no picture has to wait
        const nx = REIHEN, nq = QS.length, h = this.hf, dx = LG / nx, X0 = i * LG, g = s.o.geometry, P = g.getAttribute('position').array, N = g.getAttribute('normal').array, A = g.getAttribute('aB').array, L = this.L; let lo = 1e9, hi = -1e9;
        if (teil < 3) { for (let a = -1 + teil * 11; a <= min(nx + 1, 9 + teil * 11); a++) { for (let j = 0; j < nq; j++) { h[(a + 1) * nq + j] = this.hoehe(X0 + a * dx, QS[j]); } } return; }
        for (let a = 0; a <= nx; a++) { const x = X0 + a * dx, zz = this.weg(x), sl = this.wegS(x); for (let j = 0; j < nq; j++) {
            const o = a * nq + j, q = QS[j], y = h[(a + 1) * nq + j], j0 = max(0, j - 1), j1 = min(nq - 1, j + 1), hq = (h[(a + 1) * nq + j1] - h[(a + 1) * nq + j0]) / (QS[j1] - QS[j0]), hx = (h[(a + 2) * nq + j] - h[a * nq + j]) / (2 * dx) - hq * sl; P[o * 3] = x; P[o * 3 + 1] = y; P[o * 3 + 2] = zz + q; const l = Math.hypot(hx, 1, hq); N[o * 3] = -hx / l; N[o * 3 + 1] = 1 / l; N[o * 3 + 2] = -hq / l; lo = min(lo, y); hi = max(hi, y);
            const wy = this.nass(x, q), mu = this.muld(x, q); let na = wy == null ? 0 : glatt(.55, .0, y - wy); let glu = 0; for (const m of this.mulden) { if (m.glut && Math.abs(x - m.x) < 14) { glu = max(glu, glatt(.12, 1, mu / m.t)); } } if (L.glutF) { glu = max(glu, L.glutF(x, q, this.rs)); }
            A[o * 4] = glatt(2.6, 1.1, Math.abs(q)) * (L.wegS == null ? 1 : L.wegS); A[o * 4 + 1] = na; A[o * 4 + 2] = glu; A[o * 4 + 3] = 1 - .45 * min(1, mu * (glu ? 0 : 1)); } }
        for (const k of ['position', 'normal', 'aB']) { g.getAttribute(k).needsUpdate = true; } const zm = this.weg(X0 + LG / 2); g.boundingSphere.center.set(X0 + LG / 2, (lo + hi) / 2, zm); g.boundingSphere.radius = Math.hypot(LG / 2, (hi - lo) / 2, 160); s.o.visible = true; if (s.w) { this.fuelleWasser(s, i); }
    }
    bepflanze(s, k, i, von, bis) {
        const W = this.wald, X0 = i * LG;
        for (let pi = von; pi < min(bis, this.pflanzen.length); pi++) { const p = this.pflanzen[pi], z = zufall(i * 7919 + this.seed * 31 + pi * 977);
            for (let n = 0; n < p.n; n++) {
                const r1 = z(), r2 = z(), r3 = z(), r4 = z(), r5 = z(), r6 = z(); let x = X0 + r1 * LG, q; const li = r2 < (p.links == null ? .56 : p.links), b = li ? p.q : (p.qr || p.q), t = p.dicht ? Math.pow(r3, p.dicht) : r3; q = (b[0] + (b[1] - b[0]) * t) * (li ? -1 : 1);
                if (p.gruppe) { const m = this.rs.n(x * p.gruppe + p.je, q * p.gruppe + 7); if (m < (p.schwelle == null ? 0 : p.schwelle)) { continue; } } let gr = p.s[0] + (p.s[1] - p.s[0]) * r4 * (p.sq ? r4 : 1), R = (p.fuss || .4) * gr; let zu = false; for (const f of this.frei) { if (x + R > f.x - f.v && x - R < f.x + f.h && q + R > f.q0 && q - R < f.q1 && !(f.niedrig && p.niedrig)) { zu = true; break; } } if (zu || Math.abs(q) < 1.35 + R) { continue; }
                const HO = HOCH[p.form || p.name]; if (!li && q < 13 && HO) { const gm = (q < 3.4 ? .62 : .95) / HO; if (gm < p.s[0] * .55) { continue; } gr = min(gr, gm * (.8 + .2 * r6)); } const y = this.hoehe(x, q), wy = this.nass(x, q); if (p.amWasser ? wy == null || y - wy > (p.uferH || .5) || y - wy < -(p.tief || .5) : wy != null && y - wy < (p.trocken == null ? .08 : p.trocken)) { continue; } if (p.schwimmt) { if (wy == null || y > wy - .12) { continue; } } const steil = Math.abs(this.hoehe(x + .6, q) - y) + Math.abs(this.hoehe(x, q + .6) - y); if (steil > (p.steil || .9)) { continue; } if (p.minSteil && steil < p.minSteil) { continue; }
                W.setz(p.name, k, x, (p.schwimmt ? wy : y) - (p.ein || .04) * gr, this.weg(x) + q, r5 * 2 * PI, gr, (r6 - .5) * (p.neig || .12), (r5 - .5) * (p.neig || .12), p.hy ? p.hy[0] + (p.hy[1] - p.hy[0]) * r6 : 1);
            }
        }
        this.takt = 9;
    }
    // ---- water ----
    wasserBau() {
        const L = this.L, u = { ...HIMMEL, uTf: wert(new C(L.wasserF ? L.wasserF[0] : '#1c4a44')), uFl: wert(new C(L.wasserF ? L.wasserF[1] : '#6f9a72')), uRing: WELT.uRing, uHaut: wert(hautTextur()), uFluss: wert(new THREE.Vector2(...(L.fluss || [.3, -.6]))), uWell: wert(L.wellen == null ? 1 : L.wellen), uBr: wert(L.brandung || 0), uSoF: wert(new C(L.sonneF)) }; this.mW = flicken(new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }), u, { schluessel: 'wasser', ohneKante: true, vKopf: 'attribute float aT; varying float vT;', vAnfang: 'vT = aT;',
            fKopf: `varying float vT; uniform vec3 uTf, uFl, uSoF; uniform vec4 uRing[6]; uniform sampler2D uHaut; uniform vec2 uFluss; uniform float uWell, uBr; ${GLSL_HIMMEL}
                vec2 welle(vec2 p, float t) { vec2 g = vec2(0.); vec2 w = p + .35 * vec2(sin(p.y * .7 + t * .4), sin(p.x * .6 - t * .3)); vec2 d = vec2(.8, .6); float f = 1.1, a = .055; for (int i = 0; i < 5; i++) { float s = cos(dot(w, d) * f + t * (1. + f * .35)); g += d * s * a * f * .45; w += g * .5; d = mat2(-.74, .67, -.67, -.74) * d; f *= 1.63; a *= .62; } return g; }`,
            farbe: `vec3 wP = vWelt; vec3 ei = normalize(cameraPosition - wP); float dist = length(cameraPosition - wP); vec2 fl = wP.xz - uFluss * uZeit; vec2 gr = welle(fl * 1.7, uZeit * 1.1) * uWell; float fe = texture2D(uHaut, fl * .16).b - .5, fe2 = texture2D(uHaut, fl * .43 + uZeit * .03).b - .5; gr += vec2(fe, fe2) * .16 * uWell; for (int i = 0; i < 6; i++) { vec2 d = wP.xz - uRing[i].xy; float r = length(d) + .001, t = uRing[i].z; float k = sin((r - t * 1.9) * 7.5) * exp(-pow((r - t * 1.9) * 1.4, 2.)) * exp(-t * 1.5) * uRing[i].w; gr += d / r * k * .6; } gr *= 1. / (1. + dist * .025);
                vec3 nW = normalize(vec3(-gr.x, 1., -gr.y)); vec3 rr = reflect(-ei, nW); rr.y = abs(rr.y); float fr = .03 + .97 * pow(1. - max(dot(nW, ei), 0.), 5.); fr = min(fr * 1.15, .92); float ti = max(vT, 0.); vec3 tiefF = mix(uFl, uTf, smoothstep(.1, 1.5, ti)); vec3 wc = mix(tiefF, himmelF(normalize(rr), uSonneR), fr); float gz = pow(max(dot(rr, uSonneR), 0.), 260.); wc += uSoF * gz * 7. * smoothstep(-.1, .2, fe + .15); wc += uSoF * pow(max(dot(rr, uSonneR), 0.), 14.) * .16;
                float sch = smoothstep(.060, .008, ti + fe2 * .07 + .015 * sin(uZeit * 1.6 + wP.x * .8)) * .5; if (uBr > 0.) { float ph = ti * 1.5 - uZeit * .55 + fe * 1.6; float k = smoothstep(.62, 1., sin(ph * 2.2)) * smoothstep(2.6, .1, ti) ; sch = max(sch, k * uBr * smoothstep(-.12, .2, fe2 + fe + .18)); } wc = mix(wc, vec3(.93, .95, .9) * (uAmbW() ), sch); diffuseColor = vec4(0., 0., 0., clamp(max(smoothstep(.0, .06, vT) * (.42 + ti * .85), sch) , 0., .97) * step(0., vT)); if (diffuseColor.a < .01) discard;`.replace('uAmbW()', '(uH2 * .55 + uSoF * .45)'),
            ende: 'totalEmissiveRadiance = wc;' });
        const idx = this.idx; for (const s of this.slots) { const g = new THREE.BufferGeometry(), n = (REIHEN + 1) * QS.length; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(n * 4).map((v, i) => i % 4 === 1 ? 127 : 0), 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setIndex(idx); g.boundingSphere = s.o.geometry.boundingSphere; s.w = new THREE.Mesh(g, this.mW); s.w.visible = false; s.w.renderOrder = 2; this.sz.add(s.w); }
        if (L.meer) { const seg = 72, P = [], T = [], N = [], I = [], R = [118, 260, 700, 2400]; R.forEach((r, k) => { for (let i = 0; i <= seg; i++) { const w = i / seg * 2 * PI; P.push(cos(w) * r, 0, sin(w) * r); N.push(0, 1, 0); T.push(8); if (k && i) { const a = k * (seg + 1) + i; I.push(a - 1, a, a - seg - 1, a - 1, a - seg - 1, a - seg - 2); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T), 1)); g.setIndex(I); this.meer = new THREE.Mesh(g, this.mW); this.meer.frustumCulled = false; this.meer.renderOrder = 1; this.sz.add(this.meer); }
    }
    fuelleWasser(s, i) {
        const nx = REIHEN, nq = QS.length, h = this.hf, g = s.w.geometry, P = g.getAttribute('position').array, T = g.getAttribute('aT').array, X0 = i * LG, dx = LG / nx; let da = false; for (let a = 0; a <= nx; a++) { const x = X0 + a * dx, zz = this.weg(x); for (let j = 0; j < nq; j++) { const o = a * nq + j, wy = this.nass(x, QS[j]), y = h[(a + 1) * nq + j], t = wy == null ? -1 : wy - y; P[o * 3] = x; P[o * 3 + 1] = wy == null ? y - .5 : wy; P[o * 3 + 2] = zz + QS[j]; T[o] = t; if (t > 0) { da = true; } } } g.getAttribute('position').needsUpdate = true; g.getAttribute('aT').needsUpdate = true; s.w.visible = da;
    }
    // ---- feet: bend the ferns, make rings on the water ----
    tritt(x, z, r, k) { const f = this.fuesse; f.push({ x, z, r, k, t: 0 }); if (f.length > 6) { f.shift(); } }
    ring(x, z, k = 1) { this.ringe.push({ x, z, t: 0, k }); if (this.ringe.length > 6) { this.ringe.shift(); } }
    // ---- every picture ----
    sofort(x) { for (let i = Math.floor((x - this.hinten) / LG); i <= Math.floor((x + this.vor) / LG); i++) { this._eins(i, true); } }
    _eins(i, alles) {      // one small part of the work for piece i; false = nothing to do
        const k = ((i % this.ns) + this.ns) % this.ns, s = this.slots[k]; if (s.i === i && s.neu < 0) { return false; } if (s.i !== i) { this.wald.leere(k); s.i = i; s.neu = 0; s.o.visible = false; if (s.w) { s.w.visible = false; } }
        do { if (s.neu < 4) { this.fuelle(s, i, s.neu); s.neu++; } else { const p = (s.neu - 4) * 2; this.bepflanze(s, k, i, p, p + 2); s.neu = p + 2 >= this.pflanzen.length ? -1 : s.neu + 1; } } while (alles && s.neu >= 0); return true;
    }
    schritt(dt, kam, p) {      // p = place of the animal
        const a = Math.floor((p.x - this.hinten) / LG), b = Math.floor((p.x + this.vor) / LG); for (let i = a; i <= b; i++) { if (this._eins(i, false)) { break; } }
        HIMMEL.uTrift.value = zeit.value * .0006; const U = WELT.uFuss.value; U[0].set(p.x, p.z, p.r || 1.2, p.k == null ? .5 : p.k); for (let i = 0; i < 6; i++) { const f = this.fuesse[i]; if (f) { f.t += dt; const k = f.t < .12 ? f.t / .12 : Math.exp(-(f.t - .12) * 1.5) * cos((f.t - .12) * 5.2); U[i + 1].set(f.x, f.z, f.r, f.k * k); } else { U[i + 1].w = 0; } }
        const Ri = WELT.uRing.value; for (let i = 0; i < 6; i++) { const f = this.ringe[i]; if (f) { f.t += dt; Ri[i].set(f.x, f.z, f.t, f.k); } else { Ri[i].w = 0; } }
        const s = this.sonne, t = 38 / 1024, r = _r.set(1, 0, 0).cross(this.so).normalize(), o = _o.copy(this.so).cross(r).normalize(), u = Math.round(r.dot(_p.copy(p)) / t) * t, v = Math.round(o.dot(_p) / t) * t, w = this.so.dot(_p); s.target.position.set(0, 0, 0).addScaledVector(r, u).addScaledVector(o, v).addScaledVector(this.so, w); s.position.copy(s.target.position).addScaledVector(this.so, 60); s.target.updateMatrixWorld(); s.updateMatrixWorld();
        if (this.meer) { this.meer.position.set(kam.position.x, this.wasserY - .05, kam.position.z); }
        this.takt += dt; if (this.takt > .16) { this.takt = 0; kam.updateMatrixWorld(); this.wald.sortiere(kam, p); }
    }
    ende() { this.himmel.weg(); if (this.ferne) { this.ferne.weg(); } this.wald.weg(); for (const s of this.slots) { s.o.geometry.dispose(); if (s.w) { s.w.geometry.dispose(); } } this.mB.dispose(); this.grund.dispose(); this.stein.dispose(); WELT.uStein.value = null; if (this.mW) { this.mW.dispose(); } if (this.meer) { this.meer.geometry.dispose(); } if (this.sonne.shadow.map) { this.sonne.shadow.map.dispose(); } this.sonne.dispose(); WELT.uFuss.value.forEach(f => { f.w = 0; }); WELT.uRing.value.forEach(f => { f.w = 0; }); }
}
const _r = new V3(), _o = new V3(), _p = new V3(); void _m; void F;
