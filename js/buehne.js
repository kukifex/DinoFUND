/* buehne.js - renderer, final picture (glow, tone curve, warm grading, vignette) and the quality that sets itself.
     B.start(canvas)   B.male(szene, kamera)   B.takt(ms)   B.stufe 0 (full) .. 4 (thrifty)
   Everything is drawn into a half-float picture, then once onto the screen. */
import * as THREE from '../lib/three.module.js';
import { zeit } from './stoff.js';
const STUFEN = [{ px: 1.5, probe: 4, glanz: 1, schatten: 2048, menge: 1 }, { px: 1.25, probe: 4, glanz: 1, schatten: 2048, menge: .85 }, { px: 1.1, probe: 2, glanz: 1, schatten: 1024, menge: .65 }, { px: 1, probe: 0, glanz: 1, schatten: 1024, menge: .5 }, { px: .8, probe: 0, glanz: 0, schatten: 1024, menge: .35 }];
export const B = { stufe: 0, fest: false, stufen: STUFEN, b: 1194, h: 834, r: null, sek: 1, bild: 0 };
const VOLL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VOLL, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
let szP, kam, quad, rt, b1, b2, c1, c2, mHell, mBlur, mEnde;
const wert = v => ({ value: v });
B.start = function (leinwand, opt = {}) {
    const r = B.r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.halten });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.outputColorSpace = THREE.LinearSRGBColorSpace;
    szP = new THREE.Scene(); kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; szP.add(quad);
    mHell = pass('uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main() { vec3 c = vec3(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec3 q = min(texture2D(t, vUv + (vec2(float(x), float(y)) - .5) * px * 2.).rgb, vec3(12.)); if (!(q.r + q.g + q.b >= 0.)) q = vec3(0.); float h = max(q.r, max(q.g, q.b)); c += q * smoothstep(.85, 1.9, h); } gl_FragColor = vec4(c * .25, 1.); }', { t: wert(null), px: wert(new THREE.Vector2()) });
    mBlur = pass('uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main() { vec3 c = texture2D(t, vUv).rgb * .204; c += (texture2D(t, vUv + px * 1.41).rgb + texture2D(t, vUv - px * 1.41).rgb) * .304; c += (texture2D(t, vUv + px * 3.29).rgb + texture2D(t, vUv - px * 3.29).rgb) * .094; gl_FragColor = vec4(c, 1.); }', { t: wert(null), px: wert(new THREE.Vector2()) });
    mEnde = pass(`uniform sampler2D t, g1, g2; uniform float glanz, hell, vig, zeit, satt, blende; uniform vec3 ton, blendF; varying vec2 vUv;
        vec3 kurve(vec3 x) { x *= .72; vec3 a = x * (2.51 * x + .03), b = x * (2.43 * x + .59) + .14; return clamp(a / b, 0., 1.); }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() { vec3 c = texture2D(t, vUv).rgb; if (glanz > 0.) c += (texture2D(g1, vUv).rgb * .55 + texture2D(g2, vUv).rgb * .75) * glanz; c *= hell * ton; c = kurve(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, satt); vec2 q = vUv - .5; c *= 1. - vig * smoothstep(.18, .78, dot(q, q) * 2.1); c = mix(c, blendF, blende); c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (hash(vUv * 917. + fract(zeit)) - .5) / 140.; gl_FragColor = vec4(c, 1.); }`,
        { t: wert(null), g1: wert(null), g2: wert(null), glanz: wert(.5), hell: wert(1), vig: wert(.42), zeit, satt: wert(1.04), ton: wert(new THREE.Color(1.03, 1, .95)), blende: wert(0), blendF: wert(new THREE.Color('#120a05')) });
    B.ende = mEnde.uniforms; B.gross(leinwand.clientWidth || 1194, leinwand.clientHeight || 834, true); return B;
};
B.gross = function (b, h, neu) {
    if (!neu && b === B.b && h === B.h && rt) { return; }
    B.b = b; B.h = h; const s = STUFEN[B.stufe], dpr = B.dpr || Math.min(s.px, Math.max(1, window.devicePixelRatio || 1) * (s.px < 1 ? s.px : 1)); B.r.setPixelRatio(dpr); B.r.setSize(b, h, false); const W = Math.max(2, Math.round(b * dpr)), H = Math.max(2, Math.round(h * dpr));
    for (const x of [rt, b1, b2, c1, c2]) { if (x) { x.dispose(); } }
    const o = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false }; rt = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: s.probe });
    const v = n => new THREE.WebGLRenderTarget(Math.max(1, W >> n), Math.max(1, H >> n), o); b1 = v(2); b2 = v(2); c1 = v(4); c2 = v(4); B.pxB = W; B.pxH = H;
};
function lauf(m, ziel) { quad.material = m; B.r.setRenderTarget(ziel); B.r.render(szP, kam); }
B.male = function (sz, k) {
    const r = B.r; r.info.reset(); r.setRenderTarget(rt); r.clear(); r.render(sz, k); B.rufe = r.info.render.calls; B.dreiecke = r.info.render.triangles; const g = STUFEN[B.stufe].glanz ? 1 : 0;
    if (g) {
        mHell.uniforms.t.value = rt.texture; mHell.uniforms.px.value.set(1 / rt.width, 1 / rt.height); lauf(mHell, b1); const bl = (von, nach, x, y) => { mBlur.uniforms.t.value = von.texture; mBlur.uniforms.px.value.set(x / von.width, y / von.height); lauf(mBlur, nach); };
        bl(b1, b2, 1, 0); bl(b2, b1, 0, 1); bl(b1, c1, 1, 1); bl(c1, c2, 1.2, 0); bl(c2, c1, 0, 1.2); bl(c1, c2, 2.2, 0); bl(c2, c1, 0, 2.2);
    }
    const u = mEnde.uniforms; u.t.value = rt.texture; u.g1.value = b1.texture; u.g2.value = c1.texture; const gl = u.glanz.value; if (!g) { u.glanz.value = 0; } lauf(mEnde, null); u.glanz.value = gl;
};
/* ambient light from a small painted room / sky: list of coloured panels */
B.umgebung = function (oben, mitte, unten, lichter = []) {
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: wert(new THREE.Color(oben)), b: wert(new THREE.Color(mitte)), c: wert(new THREE.Color(unten)) }, vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b, c; varying vec3 p; void main() { float h = normalize(p).y; gl_FragColor = vec4(h > 0. ? mix(b, a, pow(h, .7)) : mix(b, c, pow(-h, .5)), 1.); }' });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), m));
    for (const l of lichter) { const q = new THREE.Mesh(new THREE.PlaneGeometry(l.b, l.h), new THREE.MeshBasicMaterial({ color: new THREE.Color(l.f).multiplyScalar(l.s || 1), side: THREE.DoubleSide })); q.position.set(...l.p); q.lookAt(0, 0, 0); s.add(q); }
    const p = new THREE.PMREMGenerator(B.r), t = p.fromScene(s, .03); p.dispose(); s.traverse(x => { if (x.geometry) { x.geometry.dispose(); x.material.dispose(); } }); t.texture.userData.ziel = t; return t.texture;      // free with texture.userData.ziel.dispose()
};
/* quality: median of the picture time; down quickly, up only once */
let zeiten = [], ruhe = 0, hoch = 0;
B.takt = function (ms) {
    if (B.fest || ms > 400) { return; } if (ruhe > 0) { ruhe -= ms; return; } zeiten.push(ms); if (zeiten.length < 80) { return; }
    const s = zeiten.slice().sort((a, b) => a - b), med = s[40], p90 = s[72]; zeiten = [];
    if (B.stufe < STUFEN.length - 1 && (med > 19.5 || p90 > 30)) { B.stufe++; hoch += 2; ruhe = 2500; B.neu(); } else if (B.stufe > 0 && med < 11 && hoch < 4) { B.stufe--; hoch++; ruhe = 4000; B.neu(); }
};
B.neu = function () { B.gross(B.b, B.h, true); if (B.beiStufe) { B.beiStufe(STUFEN[B.stufe]); } };
B.setzeStufe = function (n, fest) { B.stufe = Math.max(0, Math.min(STUFEN.length - 1, n)); B.fest = !!fest; if (B.r) { B.neu(); } };
