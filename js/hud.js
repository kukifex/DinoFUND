/* hud.js - everything flat in front of the 3D picture: medallion buttons, pointing hand, counters. Own drawings (bilder.js), no HTML controls.
   Units: the screen is 1000 high and hud.w wide (1333..2170 by shape). All touches go through haupt.js, which asks hud.treffer(x, y).
     const b = hud.knopf({ x, y, r: 62, bild: 'pinsel', art: 'messing', bei: f => {...}, halten: 3, wert: 'text for tests' })
        anker: 'l' | 'm' | 'r' (x counts from the left edge, the middle, the right edge)   ein: pressed look   puls: draws attention
     b.setz({ x, y, bild, ein, puls, sicht, r })   b.weg()   hud.leer() removes all of a scene
     hud.hand({ x, y, x2, y2, art: 'tipp' | 'zieh' | 'wisch', kind: 0 | 1 })  hud.keineHand(kind)      colours of the children: hud.FARBE[0 | 1] */
import { bild } from './bilder.js';
const FARBE = ['#2fb5a8', '#f08a2c'];
export const hud = { w: 1432, h: 1000, FARBE, knoepfe: [], el: null, s: 1 };
let hand = [null, null];
hud.start = el => { hud.el = el; };
hud.mass = (b, h) => { hud.s = h / 1000; hud.w = b / hud.s; hud.el.style.setProperty('--s', hud.s); for (const k of hud.knoepfe) { k._ort(); } };
class Knopf {
    constructor(o) {
        Object.assign(this, { anker: 'm', art: 'messing', r: 62, sicht: true, x: 0, y: 0 }, o); const e = this.e = document.createElement('div'); e.className = 'knopf ' + this.art + (this.klasse ? ' ' + this.klasse : '');
        this.inn = document.createElement('div'); this.inn.className = 'inn'; e.appendChild(this.inn); hud.el.appendChild(e); hud.knoepfe.push(this); this._bild(); this._ort(); this.setz({}); if (this.halten) { const u = 2 * Math.PI * 47; e.insertAdjacentHTML('beforeend', `<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="none" stroke="#ffe08a" stroke-width="6" stroke-linecap="round" stroke-dasharray="${u}" stroke-dashoffset="${u}" transform="rotate(-90 50 50)"/></svg>`); this.ring = e.querySelector('.ring circle'); this.u = u; }
        requestAnimationFrame(() => e.classList.add('da'));
    }
    get mx() { return this.anker === 'l' ? this.x : this.anker === 'r' ? hud.w - this.x : hud.w / 2 + this.x; }
    _bild() { this.inn.innerHTML = this.html || (this.bild ? bild(this.bild) : ''); }
    _ort() { const s = hud.s; this.e.style.width = this.e.style.height = this.r * 2 * s + 'px'; if (this.b) { this.e.style.width = this.b * s + 'px'; this.e.style.height = this.h * s + 'px'; } const w = (this.b || this.r * 2) * s, h = (this.h || this.r * 2) * s; this.e.style.left = this.mx * s - w / 2 + 'px'; this.e.style.top = this.y * s - h / 2 + 'px'; this.e.style.fontSize = 10 * s + 'px'; }
    setz(o) { const altB = this.bild, altH = this.html; Object.assign(this, o); if (this.bild !== altB || this.html !== altH) { this._bild(); } this._ort(); const c = this.e.classList; c.toggle('ein', !!this.ein); c.toggle('puls', !!this.puls); c.toggle('aus', !this.sicht); if (this.farbe) { this.e.style.setProperty('--f', this.farbe); } return this; }
    trifft(x, y) { if (!this.sicht || !this.bei) { return -1; } const dx = Math.abs(x - this.mx), dy = Math.abs(y - this.y); if (this.b) { return dx < this.b / 2 + 12 && dy < this.h / 2 + 12 ? Math.hypot(dx, dy) : -1; } const d = Math.hypot(dx, dy); return d < this.r + 16 ? d : -1; }
    druck() { this.e.classList.remove('druck'); void this.e.offsetWidth; this.e.classList.add('druck'); }
    fortschritt(t) { if (this.ring) { this.ring.setAttribute('stroke-dashoffset', this.u * (1 - t)); } }
    weg() { const i = hud.knoepfe.indexOf(this); if (i >= 0) { hud.knoepfe.splice(i, 1); } this.e.classList.remove('da'); const e = this.e; setTimeout(() => e.remove(), 260); }
}
hud.knopf = o => new Knopf(o);
hud.treffer = (x, y) => { let b = null, d = 1e9; for (const k of hud.knoepfe) { const t = k.trifft(x, y); if (t >= 0 && t < d) { d = t; b = k; } } return b; };
hud.leer = () => { for (const k of hud.knoepfe.slice()) { if (!k.fest) { k.weg(); } } hud.keineHand(0); hud.keineHand(1); hud.el.querySelectorAll('.frei').forEach(e => e.remove()); };
hud.html = (html, klasse = '') => { const e = document.createElement('div'); e.className = 'frei ' + klasse; e.innerHTML = html; hud.el.appendChild(e); return e; };      // free drawing, removed with the scene
hud.hand = o => {
    const k = o.kind || 0; let h = hand[k]; if (!h) { h = hand[k] = document.createElement('div'); hud.el.appendChild(h); h.innerHTML = bild('hand'); } h.className = 'hand ' + (o.art || 'tipp') + ' k' + k;
    const s = hud.s, x2 = o.x2 == null ? o.x : o.x2, y2 = o.y2 == null ? o.y : o.y2; h.style.setProperty('--dx', (x2 - o.x) * s + 'px'); h.style.setProperty('--dy', (y2 - o.y) * s + 'px'); h.style.left = o.x * s + 'px'; h.style.top = o.y * s + 'px'; h.style.width = h.style.height = 130 * s + 'px'; h.style.setProperty('--f', FARBE[k]);
};
hud.keineHand = k => { if (hand[k]) { hand[k].remove(); hand[k] = null; } };
hud.hatHand = k => !!hand[k];
