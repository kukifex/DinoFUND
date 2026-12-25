/* dino.js - loads a sculpted animal (modelle/<art>.bin, made by tools/bau) and shows it: skin and skeleton hang on the same joints.
     const d = await ladeDino('tyrannosaurus')         data and shared geometry, cached
     const t = new Dino(d); szene.add(t.wurzel)          one living animal; t.lauf = animation (lauf.js)
     t.farben({ a, b, muster })  t.wach = 0..1          0 = bare bones, 1 = alive; the border of light runs along the body
     teilNetz(d, 'schaedel')                             one bone part as its own mesh, centred, for digging and building
   No three.js bones: lauf.js writes the joint matrices itself (model space), see KetteSkelett. */
import * as THREE from '../lib/three.module.js';
import { flicken, zeit } from './stoff.js';
import { Lauf } from './lauf.js';

const lager = {}, V = THREE.Vector3;
let haut_tex = null;
export function hautTextur() {
    if (!haut_tex) {
        haut_tex = new THREE.TextureLoader().load('img/haut.webp'); haut_tex.wrapS = haut_tex.wrapT = THREE.RepeatWrapping; haut_tex.colorSpace = THREE.NoColorSpace; haut_tex.anisotropy = 2;
    }
    return haut_tex;
}
let schuppen_tex = null;
export function schuppenTextur() {
    if (!schuppen_tex) { schuppen_tex = new THREE.TextureLoader().load('img/hautn.webp'); schuppen_tex.wrapS = schuppen_tex.wrapT = THREE.RepeatWrapping; schuppen_tex.colorSpace = THREE.NoColorSpace; schuppen_tex.anisotropy = 2; }
    return schuppen_tex;
}
export async function holeBin(pfad) {
    const r = await fetch(pfad); if (!r.ok) { throw new Error(pfad + ' ' + r.status); }
    const strom = r.body.pipeThrough(new DecompressionStream('gzip'));
    return new Response(strom).arrayBuffer();
}
export function leseNetz(b, ab, nv, lo, sk) {
    const u16 = new DataView(b, ab, nv * 28), p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), j = new Uint8Array(nv * 4), w = new Uint8Array(nv * 4), m1 = new Uint8Array(nv * 4), m2 = new Uint8Array(nv * 4), roh = new Uint8Array(b, ab, nv * 28), rohS = new Int8Array(b, ab, nv * 28);
    for (let i = 0; i < nv; i++) {
        const o = i * 28;
        for (let k = 0; k < 3; k++) { p[i * 3 + k] = lo[k] + u16.getUint16(o + k * 2, true) / 65535 * sk; }
        for (let k = 0; k < 4; k++) { n[i * 4 + k] = rohS[o + 8 + k]; j[i * 4 + k] = roh[o + 12 + k]; w[i * 4 + k] = roh[o + 16 + k]; m1[i * 4 + k] = roh[o + 20 + k]; m2[i * 4 + k] = roh[o + 24 + k]; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(j, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true));
    g.setAttribute('maskeA', new THREE.BufferAttribute(m1, 4, true)); g.setAttribute('maskeB', new THREE.BufferAttribute(m2, 4, true));
    return g;
}
export function ladeDino(art) {
    if (!lager[art]) { lager[art] = lese(art).catch(e => { delete lager[art]; throw e; }); }
    return lager[art];
}
async function lese(art) {
    const b = await holeBin('modelle/' + art + '.bin'), lang = new DataView(b).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, lang)));
    let ab = 4 + lang;
    k.gHaut = leseNetz(b, ab, k.haut[0], k.lo, k.sk); ab += k.haut[0] * 28;
    k.gKnochen = leseNetz(b, ab, k.knochen[0], k.lo, k.sk); ab += k.knochen[0] * 28;
    k.gHaut.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(ab, ab + k.haut[1] * 2)), 1)); ab += k.haut[1] * 2;
    k.gKnochen.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(ab, ab + k.knochen[1] * 2)), 1));
    const u = k.kasten[0], o = k.kasten[1], m = new V((u[0] + o[0]) / 2, (u[1] + o[1]) / 2, 0), r = Math.hypot(o[0] - u[0], o[1] - u[1], o[2] - u[2]) / 2;
    k.kugel = new THREE.Sphere(m, r * 1.15); k.gHaut.boundingSphere = k.kugel; k.gKnochen.boundingSphere = k.kugel; k.laenge = o[0] - u[0]; k.hoch = o[1]; k.nr = {};
    k.gelenke.forEach((g, i) => { k.nr[g.n] = i; g.nr = i; }); k.gelenke.forEach(g => { g.vater = g.e == null ? -1 : k.nr[g.e]; });
    k.vorn = o[0]; k.hinten = u[0];
    return k;
}

/* joint matrices come ready in model space from lauf.js */
class KetteSkelett extends THREE.Skeleton {
    constructor(n) { super(Array.from({ length: n }, () => new THREE.Bone())); this.computeBoneTexture(); }
    update() { if (this.boneTexture) { this.boneTexture.needsUpdate = true; } }
}

// ---------- skin ----------
export const MUSTER = ['streifen', 'punkte', 'flecken', 'ruecken', 'ringe', 'wolken'];
const HAUT_KOPF = `
uniform sampler2D uHaut, uSchuppen; varying mat3 vDreh; uniform vec3 uA, uB, uBauch, uHorn, uIris; uniform float uMuster, uWach, uX0, uX1, uGross, uLid, uZeit, uFeder, uFarbWelle; uniform vec3 uAlt, uAltB;
varying vec3 vRuh, vRuhN; varying vec4 vMA, vMB;
vec3 tri(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(uHaut, p.zy).rgb * w.x + texture2D(uHaut, p.xz).rgb * w.y + texture2D(uHaut, p.xy).rgb * w.z; }
vec3 steigung(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; vec2 a = texture2D(uSchuppen, p.zy).rg - .5, b = texture2D(uSchuppen, p.xz).rg - .5, c = texture2D(uSchuppen, p.xy).rg - .5; return vec3(0., a.y, a.x) * w.x + vec3(b.x, 0., b.y) * w.y + vec3(c.xy, 0.) * w.z; }
vec3 gN; float rausch(vec3 p) { vec3 w = pow(abs(gN), vec3(3.)); w /= w.x + w.y + w.z; return texture2D(uHaut, p.xy).b * w.z + texture2D(uHaut, p.zy).b * w.x + texture2D(uHaut, p.xz).b * w.y; }
float musterWert(float art, vec3 p, float rueck) {        // p in body lengths
    float n = rausch(p * 1.7) - .5, m = 0.;
    if (art < .5) { float s = sin((p.x + n * .13 - abs(p.z) * .35) * 74.); m = smoothstep(-.1, .45, s + rueck * .95 - .75 + n * 1.4); }
    else if (art < 1.5) { vec3 q = p * 24.; vec2 c = vec2(q.x, q.y + q.z * sign(p.z) * .8); vec2 i = floor(c), f = fract(c) - .5; float d = 1.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)); vec2 h = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5); d = min(d, length(g + (h - .5) * .7 - f) / (.55 + h.x * .5)); } m = smoothstep(.40, .33, d) * smoothstep(-.35, .15, rueck); }
    else if (art < 2.5) { m = smoothstep(.0, .035, rausch(p * 1.25 + 4.) - .5 + rueck * .04); }
    else if (art < 3.5) { m = smoothstep(.32, .62, rueck + n * 2.2); }
    else if (art < 4.5) { float s = sin((p.x + n * .02) * 52.); m = smoothstep(.0, .3, s); }
    else { m = smoothstep(-.02, .12, n + rueck * .06); }
    return m;
}
`;
const HAUT_FARBE = `
    float ao = clamp(vMA.x, 0., 1.), horn = vMA.z, mund = vMA.w, falte = vMB.x, akz = vMB.y, feder = vMB.z, artM = vMB.w;
    vec3 rN = normalize(vRuhN); gN = rN; float lang = uX1 - uX0; vec3 pk = vRuh / lang;
    vec3 fein = tri(vRuh * uGross * 1.15, rN); vec3 falt = tri(vRuh * uGross * vec3(.34, .22, .22), rN);
    float rueck = 1. - vMA.y * 2.; float mus = musterWert(uMuster, pk, clamp(rN.y * .6 + .35 - vMA.y, -1., 1.)); mus = max(mus * (1. - vMA.y * .85), akz);
    float welle = smoothstep(uFarbWelle - .06, uFarbWelle, (vRuh.x - uX0) / lang + (rausch(pk * 3.) - .5) * .1);
    vec3 a = mix(uA, uAlt, welle), b2 = mix(uB, uAltB, welle);
    vec3 haut = mix(a, b2, mus); haut = mix(haut, mix(a, uBauch, .82), smoothstep(.15, .85, vMA.y)); haut *= .86 + .28 * (rausch(pk * 7.) ) ; haut *= mix(1., .66 + .5 * fein.r, .5 * (1. - feder)); haut *= 1. - .28 * falte * (1. - falt.g);
    haut *= mix(1., .7 + .5 * tri(vRuh * uGross * vec3(.12, .9, .9), rN).g, feder);
    float rauh = mix(.62, .5, fein.r); rauh = mix(rauh, .85, feder); float gluehKante = 0.; vec3 innen = vec3(0.);
    haut = mix(haut, uHorn * (.62 + .5 * smoothstep(0., 1., fein.b)), horn); rauh = mix(rauh, .34, horn);
    haut = mix(haut, vec3(.62, .17, .17), mund); rauh = mix(rauh, .28, mund);
    float istAuge = step(.9, artM), istZahn = step(.3, artM) * (1. - istAuge); float bump = falt.g * (.3 + falte) * (1. - horn * .8) * (1. - mund); float schupp = (1. - feder) * (1. - horn) * (1. - mund);
    haut = mix(haut, vec3(.93, .87, .72), istZahn); rauh = mix(rauh, .3, istZahn); bump *= 1. - max(istZahn, istAuge); schupp *= 1. - max(istZahn, istAuge);
    if (istAuge > .5) {
        vec3 blick = normalize(vec3(.38, .06, sign(vRuh.z))); float c = acos(clamp(dot(rN, blick), -1., 1.)); float kreis = smoothstep(1.0, .94, c), pup = smoothstep(.46, .41, c);
        vec3 ir = uIris * (.7 + .8 * smoothstep(.4, .9, c)) * (.8 + .4 * rausch(rN * 2.)); vec3 au = mix(vec3(.80, .76, .66), ir, kreis); au = mix(au, au * .25, smoothstep(.84, .98, c) * kreis); au = mix(au, vec3(.015), pup);
        vec3 gl = normalize(vec3(.62, .62, sign(vRuh.z) * .8)); au += vec3(1.) * smoothstep(.965, .978, dot(rN, gl)); float li = smoothstep(-.03, .03, rN.y - mix(.86, -.55, uLid)) + smoothstep(.03, -.03, rN.y + mix(.93, .55, uLid));
        li = clamp(li, 0., 1.); haut = mix(au, mix(a, b2, .35) * .72, li); rauh = mix(.06, .6, li); ao = 1.;
    }
    // awakening: the border of light runs from the tail to the nose
    float ort = (vRuh.x - uX0) / lang + (rausch(pk * 2.6) - .5) * .16; float da = uWach * 1.42 - .1 - ort; if (da < 0.) discard;
    float roh = 1. - smoothstep(.10, .24, da) ; if (uWach < .999) {
        float faser = .5 + .5 * sin(vRuh.y * uGross * 9. + vRuh.x * uGross * 3.5 + falt.g * 7.); vec3 mk = mix(vec3(.56, .13, .10), vec3(.93, .42, .28), faser * faser); mk *= .75 + .5 * falt.g;
        roh *= 1. - max(istAuge, istZahn); haut = mix(haut, mk, roh); rauh = mix(rauh, .38, roh); bump = mix(bump, faser * .8, roh); schupp *= 1. - roh;
        gluehKante = smoothstep(.05, .0, da) * 2.2 + smoothstep(.03, .0, abs(da - .16)) * .9; }
    diffuseColor.rgb = haut * mix(vec3(.40, .27, .27), vec3(1.), pow(ao, 1.15));
`;
export function hautStoff() {
    const s = new THREE.MeshStandardMaterial({ roughness: .6, metalness: 0, envMapIntensity: .9 });
    const u = s.userData.u = { uHaut: { value: hautTextur() }, uSchuppen: { value: schuppenTextur() }, uA: { value: new THREE.Color('#5d8f4a') }, uB: { value: new THREE.Color('#2f4a35') }, uAlt: { value: new THREE.Color('#5d8f4a') }, uAltB: { value: new THREE.Color('#2f4a35') }, uFarbWelle: { value: 2 }, uBauch: { value: new THREE.Color('#ead9ae') }, uHorn: { value: new THREE.Color('#b59a72') }, uIris: { value: new THREE.Color('#e8a21c') }, uMuster: { value: 0 }, uWach: { value: 1 }, uX0: { value: 0 }, uX1: { value: 1 }, uGross: { value: 1 }, uLid: { value: 0 }, uZeit: zeit, uFeder: { value: 0 }, uAtem: { value: 0 }, uBrust: { value: new THREE.Vector4(0, 3, 0, 1) }, uGlueh: { value: 0 } };
    flicken(s, u, {
        schluessel: 'haut',
        vKopf: 'attribute vec4 maskeA, maskeB; varying vec3 vRuh, vRuhN; varying vec4 vMA, vMB; varying mat3 vDreh; uniform float uWach, uX0, uX1, uAtem, uGross; uniform vec4 uBrust;',
        vAnfang: `vRuh = position; vRuhN = normal.xyz; vMA = maskeA; vMB = maskeB;
            { vec3 q = (position - uBrust.xyz) / uBrust.w; transformed += normal.xyz * uAtem * exp(-dot(q, q) * 1.6) * uBrust.w * .045;
              float o = (position.x - uX0) / (uX1 - uX0), da = uWach * 1.42 - .1 - o; float duenn = (1. - smoothstep(.02, .26, da)) * step(uWach, .999) * (1. - step(.3, maskeB.w)); transformed -= normal.xyz * duenn * .11 * maskeA.x * uBrust.w * .55; }`,
        vVorher: 'vDreh = normalMatrix * mat3(skinMatrix);', normal: 'if (schupp > .01) { vec3 st = vDreh * steigung(vRuh * uGross * 1.15, rN); normal = normalize(normal - (st - dot(st, normal) * normal) * schupp * 1.15); }',
        fKopf: HAUT_KOPF + ' uniform float uGlueh;', farbe: HAUT_FARBE, rauh: 'roughnessFactor = rauh;', bump: 'bump', bumpStaerke: '.022 / uGross',
        ende: 'vec3 kante = mix(vec3(1., .62, .18), vec3(1., .93, .62), clamp(gluehKante - .5, 0., 1.)); totalEmissiveRadiance += kante * gluehKante * 1.6 + haut * uGlueh * .35;'
    });
    return s;
}
// ---------- bones ----------
export function knochenStoff(opt = {}) {
    const s = new THREE.MeshStandardMaterial({ roughness: .55, metalness: 0, envMapIntensity: .85 });
    const u = s.userData.u = { uHaut: { value: hautTextur() }, uGross: { value: 1 }, uWach: { value: 0 }, uX0: { value: 0 }, uX1: { value: 1 }, uGlueh: { value: 0 }, uGluehF: { value: new THREE.Color('#ffcf6a') }, uAlter: { value: opt.alter == null ? .5 : opt.alter }, uZeit: zeit };
    if (opt.sand) { for (const n in opt.sand) { if (n[0] === 'u') { u[n] = opt.sand[n]; } } }
    flicken(s, u, {
        schluessel: 'knochen' + (opt.sand ? 'S' : ''), sandig: !!opt.sand,
        vKopf: 'attribute vec4 maskeA, maskeB; varying vec3 vRuh, vRuhN; varying vec4 vMA;' + (opt.sand ? ' varying vec3 vWeltS;' : ''), vAnfang: 'vRuh = position; vRuhN = normal.xyz; vMA = maskeA;', vEnde: opt.sand ? 'vWeltS = (modelMatrix * vec4(transformed, 1.)).xyz;' : '',
        fKopf: `uniform sampler2D uHaut; uniform float uGross, uWach, uX0, uX1, uGlueh, uAlter, uZeit; uniform vec3 uGluehF; varying vec3 vRuh, vRuhN; varying vec4 vMA;
            vec3 tri(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(uHaut, p.zy).rgb * w.x + texture2D(uHaut, p.xz).rgb * w.y + texture2D(uHaut, p.xy).rgb * w.z; }` + (opt.sand ? ' varying vec3 vWeltS; ' + opt.sand.glsl : ''),
        farbe: `if (uWach > .001 && uWach * 1.42 - .1 - (vRuh.x - uX0) / (uX1 - uX0) > .30) discard; vec3 rN = normalize(vRuhN); vec3 t1 = tri(vRuh * uGross * .23, rN), t2 = tri(vRuh * uGross * .9, rN); float ao = clamp(vMA.x, 0., 1.); float fleck = smoothstep(.35, .7, t1.b);
            vec3 kn = mix(vec3(.93, .85, .68), vec3(.80, .64, .42), uAlter * (.35 + .65 * fleck)); kn *= .84 + .26 * t2.b; float riss = smoothstep(.30, .12, t1.g) * .5; kn *= 1. - riss * .55; kn = mix(kn * vec3(.36, .22, .12), kn, pow(ao, 1.25)); kn = mix(kn, vec3(.12, .07, .04), vMA.y * .75); kn = mix(kn, vec3(.45, .33, .2), vMA.z * .7);
            float bump = t2.b * .5 + t1.g * .5 - riss; float rauh = .5 + .2 * t2.b;` + (opt.sand ? opt.sand.farbe : '') + ' diffuseColor.rgb = kn;',
        rauh: 'roughnessFactor = rauh;', bump: 'bump', bumpStaerke: '.014 / uGross',
        ende: (opt.sand ? opt.sand.ende : '') + `float gl = uGlueh; if (uWach > .001 && uWach < .999) { float da = uWach * 1.42 - .1 - (vRuh.x - uX0) / (uX1 - uX0); gl += smoothstep(-.16, .0, da) * 1.3; } totalEmissiveRadiance += uGluehF * gl * (.35 + .65 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 1.5));`
    });
    return s;
}

export function teilNetz(d, namen, stoff) {
    if (!Array.isArray(namen)) { namen = [namen]; }
    const t = namen.map(n => d.teile.find(x => x.name === n)), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const x of t) { for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], x.mitte[i] - x.halb[i]); hi[i] = Math.max(hi[i], x.mitte[i] + x.halb[i]); } }
    const mitte = new V((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), halb = new V((hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2), gruppe = new THREE.Group();
    for (const x of t) {
        const g = new THREE.BufferGeometry(), q = d.gKnochen;
        for (const a of ['position', 'normal', 'maskeA', 'maskeB']) { g.setAttribute(a, q.getAttribute(a)); }
        g.setIndex(q.index); g.setDrawRange(x.ab, x.n); g.boundingSphere = new THREE.Sphere(new V(...x.mitte), Math.hypot(...x.halb));
        const n = new THREE.Mesh(g, stoff); n.position.copy(mitte).negate(); n.castShadow = true; n.receiveShadow = true; gruppe.add(n);
    }
    gruppe.userData = { namen, mitte, halb }; return gruppe;
}

export class Dino {
    constructor(d, opt = {}) {
        this.d = d; const w = this.wurzel = new THREE.Group(); this.skelett = new KetteSkelett(d.gelenke.length); this.matrizen = this.skelett.boneMatrices;
        const ein = new THREE.Matrix4(); this.sHaut = hautStoff(); this.sKnochen = knochenStoff({ alter: .35 }); const gross = this.gross = 9 / Math.max(6, Math.min(16, d.laenge)) * 1.;
        const b = d.gelenke[d.nr.brust].p, r2 = d.gelenke[d.nr.ruecken1].p;
        for (const s of [this.sHaut, this.sKnochen]) { const u = s.userData.u; u.uX0.value = d.hinten; u.uX1.value = d.vorn; u.uGross.value = gross; }
        this.sHaut.userData.u.uBrust.value.set((b[0] + r2[0]) / 2, Math.min(b[1], r2[1]) * .92, 0, d.modus ? Math.max(.5, (b[0] - r2[0]) * 1.2) : Math.max(.5, d.kasten[1][2] * 1.5, (b[0] - r2[0]) * .9));
        this.mHaut = new THREE.SkinnedMesh(d.gHaut, this.sHaut); this.mKnochen = new THREE.SkinnedMesh(d.gKnochen, this.sKnochen);
        for (const m of [this.mHaut, this.mKnochen]) { m.bindMode = 'detached'; m.bind(this.skelett, ein); m.castShadow = opt.schatten !== false; m.receiveShadow = true; m.boundingSphere = d.kugel; m.frustumCulled = opt.immer !== true; w.add(m); }
        this.lauf = new Lauf(this); this._wach = 1; this.wach = 1; this.farben(d.farben || { a: '#769048', b: '#344a2c', muster: 0 }); this.lauf.schritt(0);
    }
    get wach() { return this._wach; }
    set wach(v) { this._wach = v; this.sHaut.userData.u.uWach.value = v; this.sKnochen.userData.u.uWach.value = v; this.mHaut.visible = v > .001; this.mKnochen.visible = v < .999; }
    farben(f, sofort = true) {
        const u = this.sHaut.userData.u; if (!sofort) { u.uAlt.value.copy(u.uA.value); u.uAltB.value.copy(u.uB.value); u.uFarbWelle.value = -.1; this._welle = -.1; } else { u.uFarbWelle.value = 2; this._welle = 2; }
        if (f.a) { u.uA.value.set(f.a); } if (f.b) { u.uB.value.set(f.b); } if (f.muster != null) { u.uMuster.value = f.muster; } if (f.bauch) { u.uBauch.value.set(f.bauch); } if (f.iris) { u.uIris.value.set(f.iris); } if (f.horn) { u.uHorn.value.set(f.horn); }
    }
    // joint matrix in model space (riders, effects)
    gelenk(name, aus = new THREE.Matrix4()) { return aus.fromArray(this.matrizen, this.d.nr[name] * 16); }
    punkt(p, name, aus = new V()) { return aus.set(p[0], p[1], p[2]).applyMatrix4(this.gelenk(name, _m)); }        // rest point on a joint -> model space now
    schritt(dt) {
        this.lauf.schritt(dt); const u = this.sHaut.userData.u; u.uLid.value = this.lauf.lid; u.uAtem.value = this.lauf.atemWert;
        if (this._welle < 1.3) { this._welle += dt * .9; u.uFarbWelle.value = this._welle; }
    }
    weg() { this.sHaut.dispose(); this.sKnochen.dispose(); this.skelett.dispose(); if (this.wurzel.parent) { this.wurzel.parent.remove(this.wurzel); } }
}
const _m = new THREE.Matrix4();
