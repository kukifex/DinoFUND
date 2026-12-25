/* DinoFUND - sw.js: offline. The app files are stored at installation; a new version replaces them.
   VERSION, STAND and the list are written by tools\Update-Dateilisten.ps1 - do not edit by hand. */
var VERSION = '1.0.2';
var STAND = 'ce66666b76';
var KERN = 'dinofund-' + VERSION + '-' + STAND;
var STIMME = 'dinofund-stimme';      // the voice files survive app updates: their names carry a checksum
var STIMMEN = ['stimme/s0-99f9f507.bin'];
// the sculpted animals and three.js: big and rarely changed, so they have a store of their own; the check sum decides whether one is fetched again
var MODELL = 'dinofund-modelle';
var MODELLE = { 'lib/three.core.js': 'd1b3990884', 'lib/three.module.js': '39285d39d3', 'modelle/ankylosaurus.bin': 'c113f17bbb', 'modelle/brachiosaurus.bin': 'cac6659524', 'modelle/dinge.bin': '0e023dffd3', 'modelle/iguanodon.bin': 'cf613f026a', 'modelle/pachycephalosaurus.bin': 'f445557427', 'modelle/parasaurolophus.bin': '36a6620e4e', 'modelle/plesiosaurus.bin': '53b5704ef9', 'modelle/pteranodon.bin': '6c42f3aa23', 'modelle/reiter0.bin': '2f81d203a7', 'modelle/reiter1.bin': '12d35cf595', 'modelle/spinosaurus.bin': 'bcec51eb09', 'modelle/stegosaurus.bin': '882e51598a', 'modelle/triceratops.bin': '4bc122e5de', 'modelle/tyrannosaurus.bin': 'cd998e477a', 'modelle/velociraptor.bin': 'd53e04e359' };
var LISTE = [
    /* LISTE-ANFANG */
    './',
    'css/app.css',
    'img/app-120.png',
    'img/app-152.png',
    'img/app-167.png',
    'img/app-180.png',
    'img/app-192.png',
    'img/app-512.png',
    'img/app-maske-512.png',
    'img/dinos/ankylosaurus-k.webp',
    'img/dinos/ankylosaurus.webp',
    'img/dinos/brachiosaurus-k.webp',
    'img/dinos/brachiosaurus.webp',
    'img/dinos/iguanodon-k.webp',
    'img/dinos/iguanodon.webp',
    'img/dinos/pachycephalosaurus-k.webp',
    'img/dinos/pachycephalosaurus.webp',
    'img/dinos/parasaurolophus-k.webp',
    'img/dinos/parasaurolophus.webp',
    'img/dinos/plesiosaurus-k.webp',
    'img/dinos/plesiosaurus.webp',
    'img/dinos/pteranodon-k.webp',
    'img/dinos/pteranodon.webp',
    'img/dinos/spinosaurus-k.webp',
    'img/dinos/spinosaurus.webp',
    'img/dinos/stegosaurus-k.webp',
    'img/dinos/stegosaurus.webp',
    'img/dinos/triceratops-k.webp',
    'img/dinos/triceratops.webp',
    'img/dinos/tyrannosaurus-k.webp',
    'img/dinos/tyrannosaurus.webp',
    'img/dinos/velociraptor-k.webp',
    'img/dinos/velociraptor.webp',
    'img/haut.webp',
    'img/hautn.webp',
    'img/holz.webp',
    'img/laender/farn.webp',
    'img/laender/fluss.webp',
    'img/laender/kueste.webp',
    'img/laender/nacht.webp',
    'img/laender/vulkan.webp',
    'img/laender/wueste.webp',
    'img/sand.webp',
    'js/arten.js',
    'js/bilder.js',
    'js/buehne.js',
    'js/dinge.js',
    'js/dino.js',
    'js/eltern.js',
    'js/frisch.js',
    'js/funken.js',
    'js/halle.js',
    'js/haupt.js',
    'js/hud.js',
    'js/kern.js',
    'js/lauf.js',
    'js/nutzung-app.js',
    'js/nutzung.js',
    'js/reiter.js',
    'js/sand.js',
    'js/stimme.js',
    'js/stoff.js',
    'js/szenen/bauen.js',
    'js/szenen/erwachen.js',
    'js/szenen/farbe.js',
    'js/szenen/graben.js',
    'js/szenen/regal.js',
    'js/szenen/ritt.js',
    'js/szenen/start.js',
    'js/szenen/wahl.js',
    'js/texte.js',
    'js/ton-dsp.js',
    'js/ton-instrumente.js',
    'js/ton-klaenge.js',
    'js/ton-musik.js',
    'js/ton-orte.js',
    'js/ton-rufe.js',
    'js/ton-werk.js',
    'js/ton.js',
    'js/welt-ereignisse.js',
    'js/welt-formen.js',
    'js/welt-laender.js',
    'js/welt-leben.js',
    'js/welt.js',
    'kukifex.json',
    'lib/three-LICENSE.txt',
    'manifest.webmanifest',
    'stimme/index.js'
    /* LISTE-ENDE */
];

self.addEventListener('install', function (ev) {
    ev.waitUntil(caches.open(KERN).then(function (c) { return c.addAll(LISTE.map(function (u) { return new Request(u, { cache: 'reload' }); }));   // past the browser cache: never mix files of two versions
    }).then(function () { return self.skipWaiting(); }));
});
// the voice (2 MB) comes after the start, so that it does not hold up a new version (js/frisch.js sends the message)
self.addEventListener('message', function (ev) { if (ev.data === 'nachladen') { ev.waitUntil(stimmeHolen().then(modelleHolen)); } });
// fetch missing voice files, drop old ones; if one fails it comes with its first use
function stimmeHolen() {
    return caches.open(STIMME).then(function (c) {
        return c.keys().then(function (da) {
            var hat = da.map(function (r) { return new URL(r.url).pathname.replace(/^.*\/(stimme\/)/, '$1'); });
            return Promise.all(da.filter(function (r, i) { return STIMMEN.indexOf(hat[i]) < 0; }).map(function (r) { return c.delete(r); }).concat(
                STIMMEN.filter(function (s) { return hat.indexOf(s) < 0; }).map(function (s) { return c.add(s).catch(function () { /* later */ }); })));
        });
    }).catch(function () { /* works without */ });
}
function modellSchluessel(n) { return new URL(n + '?h=' + MODELLE[n], self.registration.scope).href; }
function modellAntwort(n) {
    return caches.open(MODELL).then(function (c) {
        return c.match(modellSchluessel(n)).then(function (da) {
            return da || fetch(new Request(n, { cache: 'reload' })).then(function (r) { if (r && r.status === 200) { c.put(modellSchluessel(n), r.clone()); } return r; });
        });
    });
}
// one after the other in the background, so that the game has the line for itself; stops when a newer worker wants to take over
// (the browser waits with the change until the old one has finished its work)
function modelleHolen() {
    var l = Object.keys(MODELLE), gut = l.map(modellSchluessel);
    return caches.open(MODELL).then(function (c) {
        return c.keys().then(function (da) { return Promise.all(da.filter(function (r) { return gut.indexOf(r.url) < 0; }).map(function (r) { return c.delete(r); })); });
    }).then(function () { return l.reduce(function (p, n) { return p.then(function () { return self.registration.installing || self.registration.waiting ? null : modellAntwort(n); }).catch(function () { /* comes with its first use */ }); }, Promise.resolve()); });
}
self.addEventListener('activate', function (ev) {
    var gabAlte = false;
    ev.waitUntil(caches.keys().then(function (namen) {
        return Promise.all(namen.map(function (n) {
            if (n !== KERN && n !== STIMME && n !== MODELL && n.indexOf('dinofund-') === 0) { gabAlte = true; return caches.delete(n); }
        }));
    }).then(function () { return self.clients.claim(); }).then(function () { return gabAlte ? alteSeiten() : null; }));
});
// Pages of versions before frisch.js do not know how to renew themselves: whoever does not answer is loaded again, once.
function alteSeiten() {
    return self.clients.matchAll({ type: 'window' }).then(function (l) {
        return Promise.all(l.map(function (s) {
            return new Promise(function (ok) {
                var k = new MessageChannel(), uhr = setTimeout(function () { try { if (s.navigate) { s.navigate(s.url).catch(function () { /* next start */ }); } } catch (e) { /* next start */ } ok(); }, 1500);
                k.port1.onmessage = function () { clearTimeout(uhr); ok(); };
                s.postMessage({ frisch: 'neu' }, [k.port2]);
            });
        }));
    });
}
self.addEventListener('fetch', function (ev) {
    var anfrage = ev.request;
    if (anfrage.method !== 'GET') { return; }
    var url = new URL(anfrage.url);
    if (url.origin !== self.location.origin || /\/sw\.js$/.test(url.pathname)) { return; }      // sw.js = the question for a new version
    var mo = url.href.split('?')[0].replace(self.registration.scope, '');
    if (MODELLE[mo]) { ev.respondWith(modellAntwort(mo)); return; }
    ev.respondWith(caches.match(anfrage, { ignoreSearch: true }).then(function (treffer) {
        if (treffer) { return treffer; }
        return fetch(anfrage).then(function (antwort) {
            if (antwort && antwort.status === 200 && antwort.type === 'basic') {
                var kopie = antwort.clone();
                caches.open(/\/stimme\/[^/]+\.bin$/.test(url.pathname) ? STIMME : KERN).then(function (c) { c.put(anfrage, kopie); });
            }
            return antwort;
        });
    }));
});
