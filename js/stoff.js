/* stoff.js - one light for everything: every material goes through flicken(), which adds
     - the light of the place: window light of the museum, moving cloud shadows outside, caustics under water (LICHT)
     - haze that glows towards the sun (DUNST)
     - own shader pieces (spec): vKopf vAnfang vEnde fKopf farbe rauh bump ende
   All these uniforms are shared, a scene sets them once with ort({...}). */
import * as THREE from '../lib/three.module.js';
export const zeit = { value: 0 };
export const LICHT = {
    uZeit: zeit, uOrt: { value: 0 }, uSonneR: { value: new THREE.Vector3(.5, .7, .3).normalize() },
    uDunstF: { value: new THREE.Color('#cfd8d2') }, uDunstS: { value: new THREE.Color('#ffe2ae') }, uDunst: { value: new THREE.Vector3(.0, .05, 0) },      // density, falloff with height, base height
    uFenster: { value: new THREE.Vector4(-9, 6, 5, 2.4) },            // window wall z, middle height, half height, half width
    uFensterT: { value: 7 }, uWolken: { value: .5 }, uKante: { value: new THREE.Color('#ffd9a0') }, uKanteS: { value: .35 }
};
/* light that reaches a point: 0..1 */
const GLSL_LICHT = `
uniform float uOrt; uniform vec3 uSonneR, uDunstF, uDunstS, uDunst, uKante; uniform vec4 uFenster; uniform float uFensterT, uWolken, uKanteS; varying vec3 vWelt;
#ifndef ZEIT_DA
uniform float uZeit;
#endif
float fensterForm(vec2 q, float w) {            // arched window, q from its middle, w = softness
    vec2 h = uFenster.wz; q.x = abs(q.x); float bogen = h.y - h.x; float d = q.y > bogen ? length(vec2(q.x, q.y - bogen)) - h.x : max(q.x - h.x, -q.y - h.y);
    float o = smoothstep(w, -w, d); float sp = .07 + w * .3; float st = smoothstep(sp, sp + w, abs(q.x - h.x * .5 * step(h.x * .25, q.x))) ; float qu = abs(fract((q.y + h.y) / 1.7) - .5) * 1.7; float sq = smoothstep(.85 + w * .2, .85 - sp - w, qu); return o * mix(1., st, .8 / (1. + w * 3.)) * mix(1., sq, .8 / (1. + w * 3.));
}
float lichtOrt(vec3 p) {
    if (uOrt < .5) return 1.;
    if (uOrt < 1.5) { float t = (p.z - uFenster.x) / uSonneR.z * -1.; vec3 f = p + uSonneR * t; float dist = max(0., t); if (t < 0.) return 0.; float x = mod(f.x + uFensterT * .5, uFensterT) - uFensterT * .5; return fensterForm(vec2(x, f.y - uFenster.y), .05 + dist * .022); }
    if (uOrt < 2.5) { vec2 q = p.xz * .035 + uZeit * vec2(.02, .008); float n = sin(q.x * 2.1 + sin(q.y * 1.7)) * sin(q.y * 2.3 + sin(q.x * 1.3 + 2.)); return 1. - uWolken * smoothstep(.05, .75, n); }
    vec2 q = p.xz * .55 + p.y * .2; float z = uZeit * .7; vec2 i = q; float c = 1.; for (int n = 0; n < 3; n++) { float t = z * (1. - .35 / float(n + 1)); i = q + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1. / length(q / (sin(i + t) * 70.) ) * .012; } return clamp(.35 + pow(abs(1.25 - pow(c / 1.35, 1.4)), 5.) * .9, 0., 2.2);
}
vec3 dunst(vec3 farbe, vec3 w) {
    vec3 k = w - cameraPosition; float d = length(k); k /= d; float hh = max(.0, (w.y + cameraPosition.y) * .5 - uDunst.z); float f = 1. - exp(-pow(d * uDunst.x, 1.35) * exp(-hh * uDunst.y)); float s = pow(max(dot(k, uSonneR), 0.), 5.); return mix(farbe, mix(uDunstF, uDunstS, s), f);
}`;
export function flicken(m, uniforms, spec = {}) {
    m.customProgramCacheKey = () => (spec.schluessel || '') + '|' + (m.side || 0); m.userData.u = Object.assign(m.userData.u || {}, uniforms || {});
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, LICHT, m.userData.u); const u = m.userData.u;
        let v = s.vertexShader, f = s.fragmentShader; const zeitDa = 'uZeit' in u && /uniform[^;]*\buZeit\b/.test(spec.fKopf || '');
        v = v.replace('#include <common>', '#include <common>\nvarying vec3 vWelt;\n' + (spec.vKopf || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (spec.vAnfang || ''));
        v = v.replace('#include <project_vertex>', (spec.vVorher || '') + '\n#include <project_vertex>\n{ vec4 wl = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wl = instanceMatrix * wl;\n#endif\n vWelt = (modelMatrix * wl).xyz; }\n' + (spec.vEnde || ''));
        f = f.replace('#include <common>', '#include <common>\n' + (zeitDa ? '#define ZEIT_DA\n' : '') + (spec.fKopf || '') + '\n' + GLSL_LICHT);
        f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + (spec.farbe || '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (spec.rauh || ''));
        if (spec.metall) { f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + spec.metall); }
        if (spec.normal) { f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + spec.normal); }
        if (spec.bump) { f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            { vec3 sx = dFdx(vWelt), sy = dFdy(vWelt); vec3 nw = inverseTransformDirection(normal, viewMatrix); float hx = dFdx(${spec.bump}) * (${spec.bumpStaerke || '.02'}), hy = dFdy(${spec.bump}) * (${spec.bumpStaerke || '.02'}); vec3 r1 = cross(sy, nw), r2 = cross(nw, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (hx * r1 + hy * r2); float gl = length(gr), gm = abs(det) * 1.2; gr *= min(1., gm / max(gl, 1e-12)); vec3 nn = abs(det) * nw - gr; float ln = length(nn); if (ln > 1e-12) normal = normalize((viewMatrix * vec4(nn / ln, 0.)).xyz); }`); }
        f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat lichtHier = lichtOrt(vWelt);\n' + (spec.ende || ''));
        f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= lichtHier;' + (spec.durch ? ' irradiance_durch += directLight.color * pow(max(0., dot(-directLight.direction, normal) * .6 + .4), 1.5) * ' + spec.durch + ';' : '')));
        if (spec.durch) { f = f.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>'); f = f.replace('vec3 outgoingLight =', 'totalEmissiveRadiance += irradiance_durch * diffuseColor.rgb;\nvec3 outgoingLight ='); f = f.replace('float lichtHier = lichtOrt(vWelt);', 'float lichtHier = lichtOrt(vWelt); vec3 irradiance_durch = vec3(0.);'); }
        // soft rim of light, then haze (before tone mapping)
        f = f.replace('#include <opaque_fragment>', (spec.ohneKante ? '' : `{ float kr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.5); vec3 wn = inverseTransformDirection(normal, viewMatrix); outgoingLight += uKante * kr * uKanteS * (.35 + .65 * max(0., wn.y * .5 + .5)) * (.3 + diffuseColor.rgb); }`) + '\n#include <opaque_fragment>\ngl_FragColor.rgb = dunst(gl_FragColor.rgb, vWelt);' + (spec.schluss || ''));
        f = f.replace('#include <fog_fragment>', '');
        s.vertexShader = v; s.fragmentShader = f; m.userData.shader = s;
    };
    m.needsUpdate = true; return m;
}
/* plain patched material */
export function stoff(opt = {}, uniforms, spec) { return flicken(new THREE.MeshStandardMaterial(opt), uniforms, Object.assign({ schluessel: 'einfach' }, spec)); }
export function ort(o) {
    if (o.art != null) { LICHT.uOrt.value = o.art; } if (o.sonne) { LICHT.uSonneR.value.copy(o.sonne).normalize(); } if (o.dunst) { LICHT.uDunst.value.set(o.dunst[0], o.dunst[1], o.dunst[2] || 0); } if (o.dunstF) { LICHT.uDunstF.value.set(o.dunstF); } if (o.dunstS) { LICHT.uDunstS.value.set(o.dunstS); } if (o.fenster) { LICHT.uFenster.value.set(...o.fenster); } if (o.fensterT) { LICHT.uFensterT.value = o.fensterT; } if (o.wolken != null) { LICHT.uWolken.value = o.wolken; } if (o.kante) { LICHT.uKante.value.set(o.kante); } if (o.kanteS != null) { LICHT.uKanteS.value = o.kanteS; }
}
