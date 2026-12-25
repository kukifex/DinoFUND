/* dinge.js - small finds and tools (modelle/dinge.bin from tools/bau/dinge.py).   await ladeDinge();   const m = ding('ammonit', { sand })  -> mesh, about 1 unit wide, lying on y = 0 */
import * as THREE from '../lib/three.module.js';
import { holeBin, hautTextur } from './dino.js'; import { stoff, zeit } from './stoff.js';
let daten = null, laedt = null; const geo = {}, stoffe = {};
export function ladeDinge() {
    if (!laedt) { laedt = holeBin('modelle/dinge.bin').then(b => { const l = new DataView(b).getUint32(0, true); daten = { b, kopf: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), ab: 4 + l }; daten.punkte = Object.values(daten.kopf).reduce((s, k) => s + k[1], 0); }).catch(e => { laedt = null; throw e; }); }
    return laedt;
}
function geometrie(n) {
    if (geo[n]) { return geo[n]; } const k = daten.kopf[n]; if (!k) { throw new Error('Ding fehlt: ' + n); } const [av, nv, ai, ni, x, y, z, sk] = k, o = daten.ab + av * 16, u = new Uint16Array(daten.b.slice(o, o + nv * 16)), s = new Int8Array(u.buffer), c = new Uint8Array(u.buffer), p = new Float32Array(nv * 3), nn = new Int8Array(nv * 4), f = new Uint8Array(nv * 4), ao = new Uint8Array(nv);
    for (let i = 0; i < nv; i++) { p[i * 3] = x + u[i * 8] / 65535 * sk; p[i * 3 + 1] = y + u[i * 8 + 1] / 65535 * sk; p[i * 3 + 2] = z + u[i * 8 + 2] / 65535 * sk; ao[i] = u[i * 8 + 3] >> 8; for (let j = 0; j < 4; j++) { nn[i * 4 + j] = s[i * 16 + 8 + j]; f[i * 4 + j] = c[i * 16 + 12 + j]; } }
    const g = geo[n] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('farbe', new THREE.BufferAttribute(f, 4, true)); g.setAttribute('schatt', new THREE.BufferAttribute(ao, 1, true)); const oi = daten.ab + daten.punkte * 16 + ai * 2; g.setIndex(new THREE.BufferAttribute(new Uint16Array(daten.b.slice(oi, oi + ni * 2)), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
function material(harz, sand, neu) {
    const key = (harz ? 'h' : 'n') + (sand ? 's' : ''); if (!sand && !neu && stoffe[key]) { return stoffe[key]; }
    const u = { uHaut: { value: hautTextur() }, uGlueh: { value: 0 } }; if (sand) { for (const n in sand) { if (n[0] === 'u') { u[n] = sand[n]; } } }
    const m = stoff({ roughness: .5, transparent: harz, envMapIntensity: 1.1 }, u, { schluessel: 'ding' + key, vKopf: 'attribute vec4 farbe; attribute float schatt; varying vec4 vF; varying vec3 vRuhN, vRuh; varying vec2 vS; ' + (sand ? 'varying vec3 vWeltS;' : ''), vAnfang: 'vF = farbe; vS = vec2(schatt, 0.); vRuhN = normal.xyz; vRuh = position;', vEnde: sand ? 'vWeltS = vWelt;' : '',
        fKopf: 'varying vec4 vF; varying vec2 vS; varying vec3 vRuhN, vRuh; uniform sampler2D uHaut; uniform float uGlueh; ' + (sand ? 'varying vec3 vWeltS; ' + sand.glsl : ''),
        farbe: 'float kind = floor(vF.a * 255. / 40. + .5); vec3 kn = pow(max(vF.rgb, 0.), vec3(2.2)); vec3 t2 = texture2D(uHaut, vRuh.xz * 1.7 + vRuh.y).rgb; kn *= .88 + .24 * t2.b; kn *= mix(vec3(.45, .34, .28), vec3(1.), clamp(vS.x, 0., 1.)); float bump = t2.b;' + (sand ? sand.farbe : '') + ' diffuseColor.rgb = kn;' + (harz ? ' if (kind > 2.5) diffuseColor.a = .30 + .45 * pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.6);' : ''),
        rauh: 'roughnessFactor = kind < .5 ? .78 : kind < 1.5 ? .24 : kind < 2.5 ? .26 : .07;', metall: 'metalnessFactor = kind > 1.5 && kind < 2.5 ? .9 : 0.;',
        ende: (sand ? sand.ende : '') + ' { float ff = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.); if (kind > 2.5 && kind < 3.5) totalEmissiveRadiance += kn * (.22 + .8 * ff); else if (kind > 3.5 && kind < 4.5) totalEmissiveRadiance += kn * (.10 + .5 * ff); else if (kind > 4.5) totalEmissiveRadiance += kn * 2.6; totalEmissiveRadiance += vec3(1., .82, .45) * uGlueh * (.25 + .8 * ff); }' });
    if (!sand && !neu) { stoffe[key] = m; } return m;
}
export function ding(n, opt = {}) { const h = n.startsWith('bernstein'); const m = new THREE.Mesh(geometrie(n), opt.stoff || (opt.sand ? material(h, opt.sand) : opt.eigen ? material(h, null, true) : material(h, null))); m.castShadow = true; m.receiveShadow = true; m.name = n; return m; }
export const dingStoff = material; export const dingNamen = () => Object.keys(daten.kopf);
void zeit;
