/* t-wild - ten fingers without sense, palms included: ?test=wild&demo=graben&art=x&sek=120&geht=1   (geht = follow into the next scenes, otherwise the scene is started again)
   reports errors, scene changes, geometries / textures at the start and the end, fingers left over */
const DF = window.DF, q = DF.q;
export default async function (k, B, h) {
    await h.bereit(k); const start = k.name, art = q.get('art') || 'tyrannosaurus', land = q.get('land') || 'farn', dt = 1 / 30, R = Math.random, f = new Map(), folge = [k.name], mess = []; let id = 5000; const sek = +(q.get('sek') || 90), t0 = performance.now(); const info = () => [B.r.info.memory.geometries, B.r.info.memory.textures, performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0];
    for (let t = 0; t < sek; t += dt) {
        if (f.size < 10 && R() < .35) { const i = ++id, x = R() * k.w, y = R() * 1000, g = R() < .08 ? 150 : 20; if (!(k.name === 'start' && Math.hypot(x - k.w + 66, y - 66) < 90)) { k.runter(i, x, y, g); f.set(i, { x, y, vx: (R() - .5) * 60, vy: (R() - .5) * 60, t: R() * R() * 2 }); } }
        for (const [i, o] of f) { o.t -= dt; o.x += o.vx; o.y += o.vy; if (R() < .5) { k.zieh(i, o.x, o.y, R() < .004 ? 160 : 20); } if (o.t < 0) { k.hoch(i); f.delete(i); } }
        k.schritt(dt); while (k.wechselt && !k.szene) { k.schritt(dt); await h.warte(8); if (performance.now() - t0 > 60000) { throw new Error('Szene haengt: ' + k.name); } } if (k.szene && folge[folge.length - 1] !== k.name) { folge.push(k.name); if (!q.has('geht') && k.name !== start) { k.geh(start, { art, land }); } if (k.name === start) { mess.push(info()); } } if (Math.round(t / dt) % 15 === 0) { await h.warte(0); } if (Math.round(t / dt) % 240 === 0 && k.szene && q.has('male')) { k.male(); } if (performance.now() - t0 > 48000) { break; }
    }
    for (const i of f.keys()) { k.hoch(i); } return { folge: folge.join('>').slice(0, 600), wechsel: folge.length, finger: k.finger.size, mess: [mess[0], mess[1], mess[mess.length - 1]], ende: info(), echt: Math.round((performance.now() - t0) / 1000) };
}
