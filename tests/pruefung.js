/* pruefung.js - loaded with ?test=<name>: drives the game without a person (k.schritt runs simulated time, no waiting for pictures).
   bild    ?test=bild&demo=graben-mitte&art=..&vor=2.5&name=x           one picture of the 3D view and the flat layer (posted to /_bild)
   film    ?test=film&demo=..&bilder=8&bis=4&spalten=4&tun=1.2:tipp:700,500;2:zieh:300,300,600,400                                     */
const DF = window.DF, q = DF.q, melde = o => fetch('/_bericht', { method: 'POST', body: JSON.stringify(Object.assign({ fertig: true, fehler: DF.fehler }, o)) });
const kon = console.error; console.error = (...a) => { DF.fehler.push(a.map(String).join(' ').slice(0, 1200)); kon(...a); };
export const warte = ms => new Promise(r => setTimeout(r, ms));
export async function start(k, B) {
    k.steht = true; const name = q.get('test'); try {
        if (name === 'bild' || name === 'film') { await film(k, B, name === 'bild'); } else { const m = await import('./t-' + name + '.js'); const r = await m.default(k, B, { warte, lauf, bereit }); await melde(r); }
    } catch (e) { DF.fehler.push(String(e.stack || e)); await melde({}); }
}
export async function bereit(k, name) { for (let i = 0; i < 4000; i++) { if (k.szene && (!name || k.name === name)) { return true; } k.schritt(1 / 60); await warte(4); } throw new Error('Szene kommt nicht: ' + name); }
export async function lauf(k, sek, dt = 1 / 60) { const n = Math.round(sek / dt); for (let i = 0; i < n; i++) { k.schritt(dt); if (i % 20 === 19) { await warte(0); } } }
async function film(k, B, eins) {
    await bereit(k); const vor = +(q.get('vor') || (eins ? 1.5 : 0)), n = eins ? 1 : +(q.get('bilder') || 8), bis = +(q.get('bis') || 4), sp = eins ? 1 : +(q.get('spalten') || 4), c = document.getElementById('feld'), W = c.clientWidth, H = c.clientHeight, g = document.createElement('canvas'), x = g.getContext('2d'); g.width = W * sp; g.height = H * Math.ceil(n / sp);
    const tun = (q.get('tun') || '').split(';').filter(Boolean).map(t => { const [a, w, p] = t.split(':'); return { t: +a, w, p: (p || '').split(',').map(Number) }; }); let t = 0; const schritt = async s => { const m = Math.max(1, Math.round(s * 60)); for (let i = 0; i < m; i++) { t += 1 / 60; for (const a of tun.filter(o => o.t <= t)) { tun.splice(tun.indexOf(a), 1); a.id = 90 + Math.floor(Math.random() * 1e6); if (a.w === 'tipp') { k.runter(a.id, a.p[0], a.p[1], 0); k.schritt(1 / 60); k.hoch(a.id); } else if (a.w === 'halt') { k.runter(a.id, a.p[0], a.p[1], 0); } else if (a.w === 'zieh') { k.runter(a.id, a.p[0], a.p[1], 0); for (let j = 1; j <= 24; j++) { k.zieh(a.id, a.p[0] + (a.p[2] - a.p[0]) * j / 24, a.p[1] + (a.p[3] - a.p[1]) * j / 24, 0); k.schritt(1 / 60); } k.hoch(a.id); } } k.schritt(1 / 60); if (i % 30 === 29) { await warte(1); } } };
    await schritt(vor || 1 / 60); await warte(120); let hudBild = null; if (q.get('hud') !== '0') { hudBild = await flach(W, H); }
    for (let i = 0; i < n; i++) { k.male(); x.drawImage(c, (i % sp) * W, Math.floor(i / sp) * H, W, H); if (hudBild) { if (i) { hudBild = await flach(W, H); } x.drawImage(hudBild, (i % sp) * W, Math.floor(i / sp) * H, W, H); } if (i + 1 < n) { await schritt(bis / (n - 1)); } }
    const b = await new Promise(r => g.toBlob(r)); await fetch('/_bild/' + (q.get('name') || k.name) + '.png', { method: 'POST', body: b }); await melde({ szene: k.name, rufe: B.rufe, dreiecke: B.dreiecke, geo: B.r.info.memory.geometries, tex: B.r.info.memory.textures });
}
// the flat layer as a picture: HTML in an SVG foreignObject with the style sheet inside
let stil = null;
async function flach(W, H) {
    if (stil == null) { stil = await (await fetch('css/app.css')).text(); } const h = document.getElementById('hud').cloneNode(true); for (const i of h.querySelectorAll('img')) { try { const b = await (await fetch(i.src)).blob(); i.src = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); } catch (e) { /* missing */ } } h.querySelectorAll('.knopf:not(.aus)').forEach(e => e.classList.add('da'));
    const xml = new XMLSerializer().serializeToString(h); const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:${W}px;height:${H}px;--s:${H / 1000}"><style>${stil.replace(/&/g, '&amp;').replace(/</g, '&lt;')} * { transition: none !important; animation: none !important; } .knopf.da { opacity: 1; } #hud { position: absolute; } .hand { opacity: 1 !important; }</style>${xml}</div></foreignObject></svg>`;
    const b = new Image(); b.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await b.decode().catch(e => DF.fehler.push('flach: ' + e)); return b;
}
