/* DinoFUND - usage statistics on this device (js/nutzung.js, same file in all kukifex web apps; kept 1 year, nothing is sent).
     DF.nutzung.aktiv(scene, animal)              time: art 'dino' was '<animal>-<section>', or art 'ort' was 'start' | 'wahl' | 'regal'
     DF.nutzung.ereignis('dino', animal, 'ausgegraben' | 'zusammengebaut' | 'erweckt' | 'geritten')     DF.nutzung.ereignis('fund', id, 'entdeckt')
   Parents' view: button "Nutzung ansehen" behind the gear, or ?nutzung=1 (&test=1 without the question). */
(function () {
    'use strict';
    var DF = window.DF, N = window.NUTZUNG, ABSCHNITT = { graben: 'graben', bauen: 'zusammenbauen', erwachen: 'aufwecken', farbe: 'anmalen', ritt: 'reiten' }, ORT = { start: 'Museum', wahl: 'Auswahl', regal: 'Fundregal' };
    function schoen(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function name(art, was) { var t = String(was).split('-'); if (art === 'ort') { return ORT[was] || was; } if (art === 'dino') { return schoen(t[0]) + (t[1] ? ': ' + (ABSCHNITT[t[1]] || t[1]) : ''); } if (art === 'fund') { return 'Fund: ' + schoen(String(was).replace(/_/g, ' ')); } return schoen(String(was)); }
    if (!N) { return; }
    N.start('DinoFUND', { farbe: '#4c8f3c', name: name, arten: { dino: 'Dinosaurier', fund: 'Kleine Funde', ort: 'Museum', land: 'Landschaften' }, bericht: function () { return { wach: DF.stand.wach, funde: DF.stand.funde, stufe: DF.stand.stufe, geritten: DF.stand.geritten, land: DF.stand.land, einstellungen: DF.einst }; } });
    DF.nutzung = {
        aktiv: function (szene, tier) { try { if (ORT[szene] || !tier) { N.aktiv('ort', szene, name('ort', szene)); } else { N.aktiv('dino', tier + '-' + szene, name('dino', tier + '-' + szene)); } } catch (e) { /* statistics never break the game */ } },
        ereignis: function (art, was, ergebnis) { try { N.ereignis(art, was, ergebnis, name(art, was)); } catch (e) { /* ignore */ } }
    };
})();
