/* t-stand - does the progress survive a reload? ?test=stand   phase 1 writes and loads the page again, phase 2 compares */
const DF = window.DF;
export default async function (k, B, h) {
    if (DF.q.get('phase') !== '2') { await h.bereit(k, 'start'); DF.stand.wach.triceratops = { a: '#c9683a', b: '#1f4f7a', muster: 1 }; DF.stand.funde.ammonit = 2; DF.stand.stufe[1] = 1; DF.stand.zuletzt = 'triceratops'; DF.einst.musik = false; DF.speichere(); location.replace('index.html?test=stand&phase=2&b=480&h=336'); await h.warte(60000); }
    await h.bereit(k, 'start'); const s = DF.stand, d = k.szene.dinos.map(o => [o.a.id, o.t.sHaut.userData.u.uA.value.getHexString(), o.t.sHaut.userData.u.uMuster.value]); const ok = s.wach.triceratops && s.wach.triceratops.muster === 1 && s.funde.ammonit === 2 && s.stufe[1] === 1 && s.zuletzt === 'triceratops' && DF.einst.musik === false && d.length === 1 && d[0][0] === 'triceratops'; if (!ok) { DF.fehler.push('Spielstand verloren'); } return { ok, d, version: DF.VERSION };
}
