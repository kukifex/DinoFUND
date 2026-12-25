/* DinoFUND - eltern.js: the page for parents behind the gear (hold 3 s): sounds, music, voice, picture quality, usage, version. */
(function () {
    'use strict';
    var DF = window.DF, k = null, offen = null;
    DF.eltern = function (kontext) { k = kontext; if (DF.q.has('eltern')) { DF.elternAuf(); } };
    DF.elternAuf = function () {
        if (offen) { return; } var e = offen = document.createElement('div'); e.className = 'eltern'; k.steht = true;
        function schalter(n, t) { return '<div class="zeile"><span>' + t + '</span><span class="wahl"><button class="taste" data-s="' + n + '" data-w="1">An</button><button class="taste" data-s="' + n + '" data-w="0">Aus</button></span></div>'; }
        e.innerHTML = '<div class="blatt"><h2>Für Eltern</h2>' + schalter('ton', 'Geräusche') + schalter('musik', 'Musik') + schalter('stimme', 'Sprecherstimme') +
            '<div class="zeile"><span>Bildqualität</span><span class="wahl"><button class="taste" data-q="auto">Automatisch</button><button class="taste" data-q="hoch">Hoch</button><button class="taste" data-q="spar">Sparsam</button></span></div>' +
            '<p><b>Zu zweit an einem iPad:</b> Mit vier oder fünf Fingern wechselt das iPad die App. Dagegen hilft der geführte Zugriff: Einstellungen, Bedienungshilfen, Geführter Zugriff. Danach im Spiel dreimal die obere Taste drücken.</p>' +
            '<p>Lautstärke über die Tasten am Gerät. Läuft ohne Internet. Kein Konto, keine Werbung, keine Daten verlassen das Gerät. Die Sprecherstimme ist computererzeugt. Farben und Rufe der Tiere sind erfunden, Körperbau und Wissenssätze nach heutigem Wissensstand.</p><p id="e-version"></p>' +
            '<div class="unten"><button class="taste" data-t="nutzung">Nutzung ansehen</button><button class="taste" data-t="neu">Neu laden</button><button class="taste schluss" data-t="zu">Fertig</button></div></div>';
        document.body.appendChild(e); mal();
        e.querySelector('#e-version').textContent = 'Fassung ' + (window.FRISCH && window.FRISCH.text ? window.FRISCH.text() : DF.VERSION);
        e.addEventListener('click', function (ev) {
            var b = ev.target.closest('button'); if (!b) { return; }
            if (b.dataset.s) { DF.einst[b.dataset.s] = b.dataset.w === '1'; } else if (b.dataset.q) { DF.einst.qualitaet = b.dataset.q; DF.sende('qualitaet', b.dataset.q); }
            else if (b.dataset.t === 'zu') { zu(); } else if (b.dataset.t === 'neu') { DF.speichere(); location.reload(); } else if (b.dataset.t === 'nutzung' && window.NUTZUNG) { zu(); window.NUTZUNG.ansicht(true); }
            DF.speichere(); DF.sende('einstellung'); mal();
        });
    };
    function mal() { if (!offen) { return; } offen.querySelectorAll('[data-s]').forEach(function (b) { b.classList.toggle('an', DF.einst[b.dataset.s] === (b.dataset.w === '1')); }); offen.querySelectorAll('[data-q]').forEach(function (b) { b.classList.toggle('an', DF.einst.qualitaet === b.dataset.q); }); }
    function zu() { if (offen) { offen.remove(); offen = null; k.steht = false; DF.speichere(); } }
    DF.elternZu = zu;
})();
