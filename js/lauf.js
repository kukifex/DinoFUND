/* lauf.js - moves an animal: legs by computed foot placement (nothing slides, nothing floats), tail and neck follow with springs,
   breathing, blinking, and the deeds (roar, jump, duck, eat, shake, special ...). Writes the joint matrices in model space.
     l.tempo        world units per second along the heading (the scene moves dino.wurzel itself)
     l.boden(x, z)  height of the ground in the world       l.tu('bruellen')      l.blick = { x, y } where it looks (yaw, pitch; radians)
     l.aufTritt(bein, x, y, z)  a foot comes down            l.modus 'lauf' | 'flug' | 'schwimm' */
const PI = Math.PI, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max;
const klemm = (v, a, b) => v < a ? a : v > b ? b : v, misch = (a, b, t) => a + (b - a) * t;
const glatt = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const huelle = (t, auf, zu, ende) => glatt(0, auf, t) * (1 - glatt(zu, ende, t));      // up, hold, down
// quaternions [x y z w] and vectors as plain arrays
const qmul = (a, b, o = [0, 0, 0, 0]) => { const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b; o[0] = ax * bw + aw * bx + ay * bz - az * by; o[1] = ay * bw + aw * by + az * bx - ax * bz; o[2] = az * bw + aw * bz + ax * by - ay * bx; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
const qdreh = (q, v) => { const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2]; return [ix * w - iw * x - iy * z + iz * y, iy * w - iw * y - iz * x + ix * z, iz * w - iw * z - ix * y + iy * x]; };
const qinv = q => [-q[0], -q[1], -q[2], q[3]];
export const euler = (rx, ry, rz) => { const a = [sin(rx / 2), 0, 0, cos(rx / 2)], b = [0, sin(ry / 2), 0, cos(ry / 2)], c = [0, 0, sin(rz / 2), cos(rz / 2)]; return qmul(qmul(b, c), a); };    // yaw, then pitch, then roll
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mal = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function qBasis(x, y, z) {      // columns = axes
    const t = x[0] + y[1] + z[2]; let s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    if (x[0] > y[1] && x[0] > z[2]) { s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    if (y[1] > z[2]) { s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}
// rotation that turns the pair (direction a, side pole p) into (b, q)
function qPaar(a, p, b, q) {
    const x1 = norm(a), z1 = norm(kreuz(x1, p)), y1 = kreuz(z1, x1), x2 = norm(b), z2 = norm(kreuz(x2, q)), y2 = kreuz(z2, x2);
    return qmul(qBasis(x2, y2, z2), qinv(qBasis(x1, y1, z1)));
}

/* deeds: every entry gives, for the time t, additions to the pose.
   hals neck pitch, kopf head pitch, maul mouth 0..1, duck 0..1 lower, hoch lift (leg lengths), nick body pitch, schwanz tail pitch, schwanzY tail swing, zitter, roll, dreh yaw of the body, arm */
export const TATEN = {
    bruellen: { dauer: 2.6, pose(t) { const vor = huelle(t, .35, .5, .75), k = huelle(t - .55, .18, 1.35, 1.9); return { hals: -.18 * vor + .22 * k, kopf: -.12 * vor + .20 * k, maul: .1 * vor + 1.05 * k, nick: -.05 * vor + .09 * k, duck: .22 * vor + .05 * k, schwanz: .10 * k, zitter: k, schwanzY: .12 * k * sin(t * 9) }; } },
    springen: { dauer: 1.25, pose(t) { const vor = huelle(t, .16, .2, .34), l = klemm((t - .26) / .74, 0, 1), h = 4 * l * (1 - l), nach = huelle(t - .96, .08, .12, .3); return { duck: .42 * vor + .34 * nach, hoch: h * .46, nick: .16 * (l > 0 && l < 1 ? cos(l * PI) : 0), schwanz: -.16 * h, maul: .35 * h, hals: .1 * h, arm: h }; } },
    ducken: { dauer: 1.35, pose(t) { const k = huelle(t, .2, .95, 1.3); return { duck: .52 * k, hals: -.55 * k, kopf: .38 * k, nick: -.04 * k, schwanz: .10 * k, lid: .35 * k }; } },
    fressen: { dauer: 1.9, pose(t) { const k = huelle(t, .4, .75, 1.15), ka = glatt(.75, .85, t) * (1 - glatt(1.75, 1.9, t)); return { hals: .30 * k, kopf: .12 * k, maul: .9 * huelle(t, .3, .6, .74) + ka * (.18 + .18 * sin(t * 19)), nick: .05 * k }; } },
    unten: { dauer: 2.4, pose(t) { const k = huelle(t, .5, 1.2, 1.7), ka = glatt(1.05, 1.15, t) * (1 - glatt(2.2, 2.4, t)); return { hals: -.72 * k, kopf: .22 * k, maul: .8 * huelle(t, .4, .85, 1.05) + ka * (.18 + .18 * sin(t * 19)), nick: -.13 * k, duck: .12 * k }; } },
    schuetteln: { dauer: 1.8, pose(t) { const k = huelle(t, .25, 1.2, 1.7), s = sin(t * 21); return { roll: .085 * k * s, kopfR: .30 * k * sin(t * 21 - .7), schwanzY: .32 * k * sin(t * 21 - 1.4), hals: -.1 * k, duck: .08 * k, lid: k, maul: .15 * k }; } },
    freuen: { dauer: 1.5, pose(t) { const k = huelle(t, .2, 1.1, 1.45); return { hals: .16 * k, kopf: .12 * k + .06 * k * sin(t * 13), maul: .4 * k, schwanzY: .34 * k * sin(t * 10), duck: .10 * k * (1 + sin(t * 13)), dreh: 0 }; } },
    stampfen: { dauer: 1.7, pose(t) { const a = huelle(t, .3, .42, .56), b = huelle(t - .5, .06, .1, .5), c = huelle(t - .75, .3, .42, .56), d = huelle(t - 1.24, .06, .1, .4); return { hoch: .0, nick: .16 * (a + c), duck: .3 * (b + d), hals: .12 * (a + c) - .1 * (b + d), maul: .5 * (a + c), schwanz: -.1 * (a + c), vorn: a + c }; } },
    schweif: { dauer: 1.7, pose(t) { const vor = huelle(t, .4, .5, .8), k = huelle(t - .55, .16, .5, 1.1); return { schwanzY: -.42 * vor + .72 * k * cos(t * 1.2), dreh: .16 * vor - .22 * k, duck: .16 * vor, hals: -.05 * vor, maul: .3 * k, kopfY: -.4 * k }; } },
    rammen: { dauer: 1.6, pose(t) { const vor = huelle(t, .35, .5, .7), k = huelle(t - .55, .12, .4, .9); return { hals: -.25 * vor - .35 * k, kopf: -.35 * vor - .55 * k, duck: .3 * vor + .12 * k, nick: -.08 * k, schwanz: -.12 * k, vorstoss: .5 * k - .2 * vor, lid: .5 * k }; } },
    aufrichten: { dauer: 2.5, pose(t) { const k = huelle(t, .7, 1.6, 2.3); return { nick: .40 * k, hals: .22 * k, kopf: -.18 * k, schwanz: .16 * k, vorn: k, maul: .6 * k, arm: k }; } },
    rufen: { dauer: 2.4, pose(t) { const k = huelle(t, .45, 1.8, 2.3); return { hals: .24 * k, kopf: .16 * k, maul: .55 * k, zitter: .35 * k, nick: .04 * k, lid: .3 * k }; } },
    rolle: { dauer: 1.5, pose(t) { const l = glatt(.1, 1.4, t); return { rolle: l * 2 * PI, hoch: .25 * sin(l * PI), arm: sin(l * PI) }; } }
};

export class Lauf {
    constructor(dino) {
        const d = this.d = dino.d; this.dino = dino; this.n = d.gelenke.length; this.zeit = Math.random() * 50; this.ruh = d.gelenke.map(g => g.p); this.vater = d.gelenke.map(g => g.vater);
        this.p = this.ruh.map(r => r.slice()); this.q = this.ruh.map(() => [0, 0, 0, 1]); this.tempo = 0; this.phase = Math.random(); this.boden = () => 0; this.blick = { x: 0, y: 0 }; this._blick = { x: 0, y: 0 }; this.taten = []; this.aufTritt = null; this.modus = d.modus || 'lauf';
        this.lid = 0; this.blinz = 1 + Math.random() * 3; this.atem = Math.random() * 6; this.atemWert = 0; this.maul = 0; this.kraft = 1; this.wank = 0; this.leben = 1;
        const nr = d.nr; this.nr = nr; this.H = this.ruh[nr.ho_r][1] || 1; this.wurzelY = 0;
        this.feder = {}; for (let i = 1; i < 7; i++) { this.feder['schwanz' + i] = { y: 0, vy: 0, z: 0, vz: 0 }; } for (const h of ['hals1', 'hals2', 'hals3', 'kopf']) { this.feder[h] = { y: 0, vy: 0, z: 0, vz: 0 }; }
        this.beine = [];
        const vier = d.beine.includes('v') && !d.zweibeinig;
        for (const v of d.beine) {
            for (const s of ['r', 'l']) {
                const g = ['o', 'u', 'f', 'z'].map(x => nr[v + x + '_' + s]), [A, B, C, D] = g.map(i => this.ruh[i]); const pol = sub(B, mal(add(A, C), .5));
                this.beine.push({ v, s, g, A, B, C, D, L1: len(sub(B, A)), L2: len(sub(C, B)), pol: len(pol) > .02 ? pol : [v === 'h' ? 1 : -1, 0, 0], frei: v === 'v' && !vier, aus: vier ? ({ hr: 0, vr: .27, hl: .5, vl: .77 })[v + s] : (s === 'r' ? 0 : .5), w: null, ab: null, stand: true, hoehe: 0, zehe: 0 });
            }
        }
        this.lauftBeine = this.beine.filter(b => !b.frei); this.schritt0 = this.H * (d.schritt || (vier ? 1.05 : 1.45)); this.pos = null; this.grad = 0;
        this._welt = [0, 0, 0];
    }
    tu(name, opt) { if (!TATEN[name]) { return 0; } this.taten = this.taten.filter(t => t.t > t.d.dauer * .8); this.taten.push(Object.assign({ name, d: TATEN[name], t: 0 }, opt)); return TATEN[name].dauer; }
    tut(name) { return this.taten.some(t => (!name || t.name === name) && t.t < t.d.dauer); }
    // ---- one step ----
    schritt(dt) {
        const d = this.d, nr = this.nr, w = this.dino.wurzel, S = w.scale.x || 1, th = w.rotation.y, W = [w.position.x, w.position.y, w.position.z], ct = cos(th), st = sin(th); dt = min(dt, .1); this.zeit += dt; const z = this.zeit;
        const zuWelt = m => [W[0] + S * (m[0] * ct + m[2] * st), W[1] + S * m[1], W[2] + S * (-m[0] * st + m[2] * ct)], zuModell = a => { const x = (a[0] - W[0]) / S, y = (a[1] - W[1]) / S, q = (a[2] - W[2]) / S; return [x * ct - q * st, y, x * st + q * ct]; };
        // deeds
        const P = { hals: 0, kopf: 0, maul: 0, duck: 0, hoch: 0, nick: 0, schwanz: 0, schwanzY: 0, zitter: 0, roll: 0, dreh: 0, kopfR: 0, kopfY: 0, lid: 0, arm: 0, vorn: 0, vorstoss: 0, rolle: 0 };
        for (const t of this.taten) { t.t += dt; const q = t.d.pose(t.t); for (const k in q) { P[k] += q[k]; } }
        this.taten = this.taten.filter(t => t.t < t.d.dauer); const leb = this.leben, H = this.H;
        // turning: springs feel it
        const neuTh = this.alt == null ? 0 : ((th - this.alt.th + PI * 3) % (2 * PI)) - PI, dy = this.alt == null ? 0 : (W[1] - this.alt.y) / S; this.alt = { th, y: W[1] };
        const kopfZ = this._blick; kopfZ.x += (this.blick.x - kopfZ.x) * min(1, dt * 3.5); kopfZ.y += (this.blick.y - kopfZ.y) * min(1, dt * 3.5);
        // gait
        const geh = klemm(Math.abs(this.tempo) / S / H * 1.4, 0, 1), rasch = klemm(Math.abs(this.tempo) / S / H / 2.2 - .35, 0, 1), schrittL = this.schritt0 * (1 + rasch * .55), anteil = misch(.66, .5, rasch); this.anteil = anteil;
        let unruhig = 0; if (this.modus === 'lauf') { for (const b of this.lauftBeine) { if (b.w) { const s0 = zuWelt([b.D[0], 0, b.D[2]]); unruhig = max(unruhig, Math.hypot(b.w[0] - s0[0], b.w[2] - s0[2]) / S / H); } } }
        const rate = Math.abs(this.tempo) / S / schrittL; let takt = max(rate, geh < .12 && unruhig > .10 ? .85 : 0); if (geh < .12 && unruhig <= .10 && this.lauftBeine.some(b => !b.stand)) { takt = max(takt, .85); } if (this.modus !== 'lauf') { takt = this.modus === 'flug' ? klemm(rate, .42, 1.15) : klemm(rate, .30, .95); }
        const vorPh = this.phase; this.phase += takt * dt; const phi = this.phase * 2 * PI;
        // body
        const q = this.q, p = this.p, ruh = this.ruh; const atem = this.atem += dt * (1.5 + geh * 1.4 + rasch); this.atemWert = (sin(atem) * .5 + .5) * leb; const zi = P.zitter * leb;
        const flug = this.modus !== 'lauf', wipp = flug ? 0 : geh * (this.lauftBeine.length === 2 ? .030 : .020) * (1 + rasch * 1.2) * H, bobY = -Math.abs(wipp) + wipp * cos(phi * 2 + .6), duck = min(.62, P.duck) * H * .82, hoch = P.hoch * H;
        let bodenM = 0, neig = 0;
        if (this.modus === 'lauf') { const a = zuWelt([H * .8, 0, 0]), b = zuWelt([-H * .8, 0, 0]), ha = this.boden(a[0], a[2]), hb = this.boden(b[0], b[2]); bodenM = ((ha + hb) / 2 - W[1]) / S; neig = Math.atan2(ha - hb, S * H * 1.6) * .75; }
        this.neig = misch(this.neig || 0, neig, min(1, dt * 5)); this.bodenM = misch(this.bodenM == null ? bodenM : this.bodenM, bodenM, min(1, dt * 9));
        const roll = (flug ? 0 : geh * .035 * sin(phi)) + P.roll + this.wank + P.rolle, gier = (flug ? 0 : geh * .045 * sin(phi + .4)) + P.dreh, nick = this.neig + P.nick + geh * .012 * sin(phi * 2) + .006 * leb * sin(atem);
        let hub = 0; if (flug) { const g = this.modus === 'flug' ? glatt(.45, .85, sin(z * .55)) : 0; this.schlag = this.kraft * (1 - .72 * g); hub = this.modus === 'flug' ? cos(phi + .8) * .085 * H * this.schlag : -sin(phi) * .035 * H * this.kraft; }      // flying: now and then a glide; the body rises with the downstroke
        const R0 = euler(roll, gier, nick); q[nr.becken] = R0; p[nr.becken] = add(ruh[nr.becken], [P.vorstoss * H, bobY - duck + hoch + this.bodenM + hub, geh * .02 * H * sin(phi)]);
        const setz = (name, lq) => { const i = nr[name], v = this.vater[i]; p[i] = add(p[v], qdreh(q[v], sub(ruh[i], ruh[v]))); q[i] = qmul(q[v], lq); };
        const at = .010 * leb * sin(atem);
        setz('ruecken1', euler(0, -gier * .5 , at)); setz('ruecken2', euler(-roll * .2, -gier * .4 + .02 * geh * sin(phi + PI), at)); setz('brust', euler(-roll * .3, 0, at - P.nick * .12));
        // neck and head: look, nod, and keep the head level
        const nHals = d.halsStark || 1, sY = kopfZ.x, sZ = kopfZ.y; const ruheN = leb * .02 * sin(z * .7) + leb * .012 * sin(z * 1.9), ruheY = leb * .05 * sin(z * .43) * (1 - geh * .5);
        const fd = (n, zy, zz, k, c) => { const f = this.feder[n]; f.y -= neuTh * .5; f.z -= dy * .35 / H; const u = max(1, Math.ceil(dt / .02)), h = dt / u; for (let i = 0; i < u; i++) { f.vy += ((zy - f.y) * k - f.vy * c) * h; f.vz += ((zz - f.z) * k - f.vz * c) * h; f.y += f.vy * h; f.z += f.vz * h; } f.y = klemm(f.y, -.75, .75); f.z = klemm(f.z, -.8, .8); return f; };
        let hs = ['hals1', 'hals2', 'hals3'], pit = P.hals * nHals - this.neig * .55 - geh * .02 * sin(phi * 2 + .8);
        hs.forEach((h, i) => { const f = fd(h, (sY * .24 + ruheY * .4), pit * [.45, .32, .23][i] + sZ * .24 + ruheN * .3, 70 - i * 10, 13); setz(h, euler(0, f.y, f.z)); });
        const fk = fd('kopf', sY * .30 + ruheY * .5 + P.kopfY, P.kopf + sZ * .3 + ruheN + geh * .02 * sin(phi * 2 + 1.6), 90, 15);
        setz('kopf', euler(P.kopfR + zi * .03 * sin(z * 47) - roll * .4 * (P.rolle ? 0 : 1), fk.y + zi * .025 * sin(z * 41), fk.z + zi * .02 * sin(z * 53)));
        this.maul += (klemm(P.maul + this.maulAuf || P.maul, 0, 1.2) - this.maul) * min(1, dt * 22); const offen = d.offen * PI / 180, zu = (d.zu == null ? 5 : d.zu) * PI / 180; setz('kiefer', euler(0, 0, (offen + zu) * (1 - this.maul) - offen * .55 * this.maul - .02 * this.atemWert * leb - zi * .03 * sin(z * 38)));
        // tail: every link follows later
        for (let i = 1; i < 7; i++) {
            const n = 'schwanz' + i, f = this.feder[n]; f.y += neuTh * .42; f.z += dy * .5 / H * (i > 2 ? 1 : .5); const zy = (geh * .055 + leb * .016) * sin((geh > .1 ? phi : z * 1.1) - i * .62) + P.schwanzY * (.35 + i * .13) - gier * .5 * (i === 1 ? 1 : 0), zz = -(P.schwanz * .4) + leb * .012 * sin(z * .9 - i * .5) + (i < 3 ? this.neig * .15 + P.nick * .3 : 0), k = 62 - i * 6, c = 9 - i * .55, u = max(1, Math.ceil(dt / .02)), h = dt / u;
            for (let j = 0; j < u; j++) { f.vy += ((zy - f.y) * k - f.vy * c) * h; f.vz += ((zz - f.z) * k - f.vz * c) * h; f.y += f.vy * h; f.z += f.vz * h; }
            f.y = klemm(f.y, -.5, .5); f.z = klemm(f.z, -.42, .42); setz(n, euler(0, f.y * (d.schwanzSteif || 1), f.z * (d.schwanzSteif || 1)));
        }
        // legs
        if (flug) { this._schwingen(P, phi, geh, z, setz); } else {
            const imFlug = P.hoch > .02;
            for (const b of this.beine) {
                const [io, iu, jf, iz] = b.g, eltern = this.vater[io]; p[io] = add(p[eltern], qdreh(q[eltern], sub(b.A, ruh[eltern])));
                if (b.frei) {      // arms that carry nothing
                    const sw = (b.s === 'r' ? 1 : -1) * geh * .16 * sin(phi), a = P.arm * .5 + P.duck * .9 + .04 * leb * sin(z * 1.3 + (b.s === 'r' ? 0 : 1)); setz(d.gelenke[io].n, euler((b.s === 'r' ? -1 : 1) * a * .35, 0, sw + a * .8)); setz(d.gelenke[iu].n, euler(0, 0, sw * .4 + a * .3)); setz(d.gelenke[jf].n, euler(0, 0, -.12 * sin(z * 1.7) * leb - a * .2)); setz(d.gelenke[iz].n, euler(0, 0, .1 * sin(z * 1.7 + 1) * leb)); continue;
                }
                const ph = ((this.phase + b.aus) % 1 + 1) % 1, imStand = ph < anteil || takt === 0 && b.stand; const heim = zuWelt([b.D[0], 0, b.D[2]]);
                if (!b.w) { b.w = [heim[0], 0, heim[2]]; b.w[1] = this.boden(b.w[0], b.w[2]); }
                let ziel, zehe = 0;
                if (imFlug) {
                    const zug = min(1, P.hoch / .3); b.w = null; b.stand = true; b.luft = true; ziel = [b.D[0] - H * .10 * zug * (b.v === 'h' ? 1 : -1), p[nr.becken][1] - ruh[nr.becken][1] + H * .16 * zug, b.D[2]]; zehe = -.5 * zug;
                } else {
                    if (b.luft) { b.luft = false; if (this.aufTritt) { this.aufTritt(b, heim[0], b.w[1], heim[2], 2); } }
                    if (P.vorn > .03 && b.v === 'v') { ziel = [b.D[0] + H * .16 * P.vorn, this.bodenM + H * .48 * P.vorn, b.D[2]]; zehe = -.6 * P.vorn; b.w = [heim[0], this.boden(heim[0], heim[2]), heim[2]]; b.hob = true; }
                    else if (imStand) {
                        if (!b.stand || b.hob) { b.stand = true; if (b.ziel && !b.hob) { b.w = b.ziel.slice(); } b.hob = false; if (this.aufTritt) { this.aufTritt(b, b.w[0], b.w[1], b.w[2], 1); } }
                        ziel = zuModell(b.w); const ende = klemm((ph / anteil - .72) / .28, 0, 1); zehe = geh * .55 * ende * ende;
                    } else {
                        if (b.stand) { b.stand = false; b.ab = b.w.slice(); }
                        const t = (ph - anteil) / (1 - anteil), vorsprung = this.tempo * (anteil * .5 / max(rate, .3) * (rate > 0 ? 1 : 0) + (1 - t) * (1 - anteil) / max(takt, .3)); const zx = heim[0] + ct * vorsprung, zz = heim[2] - st * vorsprung; b.ziel = [zx, this.boden(zx, zz), zz];
                        const s = glatt(0, 1, t), hz = sin(PI * Math.pow(t, .8)) * H * (d.heb || 1) * (.13 + .13 * geh + .1 * rasch); ziel = zuModell([misch(b.ab[0], zx, s), misch(b.ab[1], b.ziel[1], s), misch(b.ab[2], zz, s)]); ziel[1] += hz; b.w = [misch(b.ab[0], zx, s), 0, misch(b.ab[2], zz, s)]; zehe = geh * (.55 * (1 - glatt(0, .35, t)) + .75 * sin(PI * klemm(t * 1.25, 0, 1)) - .28 * glatt(.6, .95, t));
                    }
                }
                this._bein(b, ziel, zehe, imFlug);
            }
        }
        // eyes
        this.blinz -= dt; if (this.blinz < 0) { this.blinz = 2 + Math.random() * 4; this._lidT = 0; } let lid = 0; if (this._lidT != null) { this._lidT += dt; lid = huelle(this._lidT, .07, .10, .22); if (this._lidT > .24) { this._lidT = null; } } this.lid = max(this.lidZu || 0, klemm(max(lid, P.lid), 0, 1));
        this._schreibe();
    }
    _bein(b, ziel, zehe, luft) {
        const { p, q, ruh } = this, [io, iu, jf, iz] = b.g, A = p[io]; const D = [ziel[0], ziel[1] + b.D[1], ziel[2]]; const cd = sub(b.C, b.D);      // toes -> ankle in the rest pose
        let c = cos(-zehe), s = sin(-zehe), C = add(D, [cd[0] * c - cd[1] * s, cd[0] * s + cd[1] * c, cd[2]]); if (zehe > 0 && !luft) { const k = zehe * .12 * this.H; C[1] += k * .3; }
        let v = sub(C, A), L = len(v); const m = (b.L1 + b.L2) * .998;
        if (L > m) { // out of reach: the foot tips up on its toes, the rest is given by the ankle
            const zu = L - m; C = sub(C, mal(v, zu / L)); v = sub(C, A); L = m; }
        L = max(L, Math.abs(b.L1 - b.L2) * 1.05); const a = norm(v), body = q[this.vater[io]]; let pol = qdreh(body, b.pol); pol = sub(pol, mal(a, dot(pol, a))); pol = norm(pol);
        const x = (b.L1 * b.L1 - b.L2 * b.L2 + L * L) / (2 * L), y = Math.sqrt(max(0, b.L1 * b.L1 - x * x)), K = add(A, add(mal(a, x), mal(pol, y)));
        q[io] = qPaar(sub(b.B, b.A), b.pol, sub(K, A), pol); p[iu] = K; q[iu] = qPaar(sub(b.C, b.B), b.pol, sub(C, K), pol); p[jf] = C;
        const Z = luft ? add(C, qdreh(q[iu], sub(b.D, b.C))) : D, sol = [0, 1, 0]; const seit = [0, 0, 1], quer = u => norm(kreuz(seit, u)); const r = sub(b.D, b.C), n = sub(Z, C); q[jf] = qPaar(r, quer(r), n, quer(n)); p[iz] = add(C, qdreh(q[jf], r)); q[iz] = luft ? qmul(q[jf], euler(0, 0, -.5)) : zehe > .02 ? euler(0, 0, -zehe * .22) : zehe < 0 ? euler(0, 0, -zehe * .5) : [0, 0, 0, 1];
        void sol; void ruh;
    }
    /* wings and flippers: every joint follows the one before a little later, so the beat runs outwards as a soft wave.
       phi = 90 degrees: wing up; cos(phi) < 0: downstroke. Wing up = -v about x; v about y = forward; + about z = front edge up */
    _schwingen(P, phi, geh, z, setz) {
        const flug = this.modus === 'flug', st = flug ? this.schlag : this.kraft;
        for (const s of ['r', 'l']) {
            const v = s === 'r' ? 1 : -1;
            if (flug) {      // stretched on the way down, half folded on the way up
                const f = cos(phi), falt = (.5 + .5 * cos(phi - .4)) * st, spr = P.arm * .12, ruhe = .012 * sin(z * 1.7 + v * .4);
                setz('vo_' + s, euler(-v * (sin(phi) * .38 * st + .07 + ruhe + spr), v * (.07 * f * st + .02 * falt), .13 * f * st)); setz('vu_' + s, euler(-v * (sin(phi - .45) * .25 * st + .02), v * .20 * falt, 0));
                setz('vf_' + s, euler(-v * (sin(phi - .9) * .27 * st - .02), -v * .30 * falt, .05 * cos(phi - .9) * st)); setz('vz_' + s, euler(-v * (sin(phi - 1.4) * .30 * st - .05 + ruhe), -v * .16 * falt, .05 * cos(phi - 1.4) * st));
                setz('ho_' + s, euler(0, 0, .06 * sin(phi - .8) * st + .02 * sin(z * 1.1 + v))); setz('hu_' + s, euler(0, 0, .08 * sin(phi - 1.4) * st)); setz('hf_' + s, euler(0, 0, .06 * sin(z * 1.3 + v))); setz('hz_' + s, euler(0, 0, .05 * sin(z * 1.3 + v - .7)));
            } else {         // four flippers fly through the water: the hind pair beats later than the front pair
                for (const [b, ph, k] of [['v', phi, 1], ['h', phi - 1.9, .9]]) {
                    setz(b + 'o_' + s, euler(-v * (sin(ph) * .50 * st + .04 + P.arm * .15), v * .10 * cos(ph) * st * k, cos(ph) * .34 * st)); setz(b + 'u_' + s, euler(-v * sin(ph - .5) * .20 * st * k, 0, cos(ph - .4) * .08 * st)); setz(b + 'f_' + s, euler(-v * sin(ph - .95) * .22 * st * k, 0, 0)); setz(b + 'z_' + s, euler(-v * sin(ph - 1.4) * .24 * st * k, 0, 0));
                }
            }
        }
    }
    _schreibe() {
        const M = this.dino.matrizen;
        for (let i = 0, o = 0; i < this.n; i++, o += 16) {
            const [x, y, z, w] = this.q[i], P = this.p[i], r = this.ruh[i], x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
            const a = 1 - yy - zz, b = xy + wz, c = xz - wy, d = xy - wz, e = 1 - xx - zz, f = yz + wx, g = xz + wy, h = yz - wx, k = 1 - xx - yy;
            M[o] = a; M[o + 1] = b; M[o + 2] = c; M[o + 3] = 0; M[o + 4] = d; M[o + 5] = e; M[o + 6] = f; M[o + 7] = 0; M[o + 8] = g; M[o + 9] = h; M[o + 10] = k; M[o + 11] = 0;
            M[o + 12] = P[0] - (a * r[0] + d * r[1] + g * r[2]); M[o + 13] = P[1] - (b * r[0] + e * r[1] + h * r[2]); M[o + 14] = P[2] - (c * r[0] + f * r[1] + k * r[2]); M[o + 15] = 1;
        }
    }
    vergissFuesse() { for (const b of this.beine) { b.w = null; b.stand = true; } this.alt = null; }     // after placing the animal somewhere else
}
