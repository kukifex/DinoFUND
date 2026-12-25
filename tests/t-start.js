/* t-start - how long does the museum with all animals take? (?alle=1) load, one step, one picture; objects and memory when coming back several times */
export default async function (k, B, h) {
    const o = {}, t = n => { const j = performance.now(); o[n] = Math.round(j - z); z = j; }; let z = performance.now(); await h.bereit(k, 'start'); t('laden'); for (let i = 0; i < 60; i++) { k.schritt(1 / 60); } t('60 Schritte'); k.male(); B.r.getContext().finish(); t('Bild 1'); k.male(); B.r.getContext().finish(); t('Bild 2'); o.rufe = B.rufe; o.dreiecke = B.dreiecke; o.dinos = k.szene.dinos.length; return o;
}
