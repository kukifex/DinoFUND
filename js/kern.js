/* DinoFUND - kern.js: version, settings, progress on this device, small event bus. Classic script, loaded first; everything hangs on window.DF.
   Progress (localStorage 'dinofund-stand'): wach = awakened animals with their colours, funde = small finds, stufe = bones per child. */
(function () {
    'use strict';
    var DF = window.DF = {
        VERSION: '1.0.1',
        q: new URLSearchParams(location.search), hoerer: {}, fehler: [],
        einst: { ton: true, musik: true, stimme: true, qualitaet: 'auto' },
        stand: { v: 1, wach: {}, funde: {}, stufe: [0, 0], land: {}, geritten: {}, zuletzt: null }
    };
    function lies(k, ziel) { try { var o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && typeof o === 'object') { for (var n in ziel) { if (o[n] != null && typeof o[n] === typeof ziel[n]) { ziel[n] = o[n]; } } if (ziel.zuletzt === null && typeof o.zuletzt === 'string') { ziel.zuletzt = o.zuletzt; } } } catch (e) { /* starts fresh */ } }
    lies('dinofund-einst', DF.einst); lies('dinofund-stand', DF.stand);
    if (DF.q.has('leer')) { DF.stand = { v: 1, wach: {}, funde: {}, stufe: [0, 0], land: {}, geritten: {}, zuletzt: null }; }
    DF.speichere = function () { if (DF.q.has('demo')) { return; } try { localStorage.setItem('dinofund-stand', JSON.stringify(DF.stand)); localStorage.setItem('dinofund-einst', JSON.stringify(DF.einst)); } catch (e) { /* full or private mode: goes on without */ } };
    DF.an = function (was, fn) { (DF.hoerer[was] = DF.hoerer[was] || []).push(fn); };
    DF.sende = function (was) { var a = [].slice.call(arguments, 1); (DF.hoerer[was] || []).forEach(function (f) { try { f.apply(null, a); } catch (e) { DF.fehler.push(String(e && e.stack || e)); } }); };
    window.addEventListener('error', function (e) { DF.fehler.push((e.message || e) + ' ' + (e.filename || '') + ':' + (e.lineno || '')); zeig(); });
    window.addEventListener('unhandledrejection', function (e) { DF.fehler.push('Promise: ' + String(e.reason && e.reason.stack || e.reason)); zeig(); });
    function zeig() { if (!DF.q.has('zeig')) { return; } var d = document.getElementById('fehler') || document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'fehler' })); d.style.cssText = 'position:fixed;left:0;bottom:0;right:0;z-index:99998;background:#a00;color:#fff;font:12px monospace;margin:0;padding:8px;white-space:pre-wrap'; d.textContent = DF.fehler.slice(-6).join('\n'); }
    // usage statistics: no-ops until nutzung-app.js replaces them
    DF.nutzung = { aktiv: function () { }, ereignis: function () { } };
})();
