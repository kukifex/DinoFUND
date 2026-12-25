/* texte.js - everything the voice says about animals and finds. Every sentence is a plain literal: tools/stimme/korpus.py collects them, tests fail on a sentence without a clip.
   Facts and sources: entwurf/wissen.md */
export const WISSEN = {
    tyrannosaurus: [
        'Das ist ein Tyrannosaurus!',
        'Seine Arme waren winzig, aber seine Beine waren riesig.',
        'Er konnte viel fester zubeißen als ein Löwe!',
        'Mit seinem langen Schwanz hielt er das Gleichgewicht.'
    ],
    triceratops: [
        'Das ist ein Triceratops!',
        'Er hatte drei Hörner und einen großen Schild am Kopf.',
        'Sein riesiger Kopf war länger als dein Bett!',
        'Mit seinem Schnabel rupfte er harte Blätter ab.'
    ],
    stegosaurus: [
        'Das ist ein Stegosaurus!',
        'Auf seinem Rücken standen große Platten aus Knochen.',
        'Mit den Stacheln am Schwanz konnte er sich wehren!',
        'Sein Gehirn war nur so klein wie eine Pflaume.'
    ],
    brachiosaurus: [
        'Das ist ein Brachiosaurus!',
        'Er war höher als ein Haus mit drei Stockwerken!',
        'Er pflückte Blätter hoch oben in den Bäumen.',
        'Seine Vorderbeine waren länger als seine Hinterbeine.'
    ],
    velociraptor: [
        'Das ist ein Velociraptor!',
        'Er hatte Federn, konnte aber nicht fliegen.',
        'Sein Rücken reichte dir nur etwa bis zum Bauch.',
        'An jedem Fuß hatte er eine große gebogene Kralle!'
    ],
    ankylosaurus: [
        'Das ist ein Ankylosaurus!',
        'Er war gepanzert wie ein Ritter!',
        'Am Schwanz hatte er eine dicke Keule aus Knochen.',
        'Er fraß Farne und kleine Büsche.'
    ],
    parasaurolophus: [
        'Das ist ein Parasaurolophus!',
        'Auf dem Kopf trug er einen langen hohlen Kamm.',
        'Damit konnte er vielleicht tuten wie eine Posaune!',
        'Er lief mal auf vier Beinen und mal auf zwei.'
    ],
    spinosaurus: [
        'Das ist ein Spinosaurus!',
        'Das Segel auf seinem Rücken war viel höher als du!',
        'Mit seiner langen Schnauze schnappte er Fische.',
        'Sein Schwanz sah aus wie ein großes Paddel.'
    ],
    pachycephalosaurus: [
        'Das ist ein Pachycephalosaurus!',
        'Oben auf dem Kopf hatte er eine dicke Knochenkuppel.',
        'Vielleicht stießen sie mit den Köpfen zusammen. Bumm!',
        'Er lief auf zwei Beinen und fraß Pflanzen.'
    ],
    iguanodon: [
        'Das ist ein Iguanodon!',
        'An jedem Daumen hatte er einen spitzen Stachel!',
        'Mit dem kleinen Finger konnte er Zweige greifen.',
        'Früher dachte man, der Stachel gehört auf die Nase.'
    ],
    pteranodon: [
        'Das ist ein Pteranodon!',
        'Er ist kein Dinosaurier, sondern ein Flugsaurier!',
        'Seine Flügel waren zusammen breiter als ein Auto lang ist.',
        'Er hatte keine Zähne und fraß gern Fische.'
    ],
    plesiosaurus: [
        'Das ist ein Plesiosaurus!',
        'Er ist kein Dinosaurier, sondern ein Meeressaurier!',
        'Mit seinen vier Flossen flog er durch das Wasser.',
        'Seine Babys kamen im Wasser zur Welt.'
    ]
};
// the forty small finds: id, name, sentence
export const FUNDE = [
    ['ammonit', 'ein Ammonit', 'Der sieht aus wie eine aufgerollte Schnecke!'],
    ['ammonit_schimmer', 'ein schimmernder Ammonit', 'Der glitzert in allen Regenbogenfarben!'],
    ['muschel', 'eine Muschel', 'Hier war früher einmal das Meer.'],
    ['faechermuschel', 'eine Fächermuschel', 'Die sieht aus wie ein kleiner Fächer.'],
    ['schnecke', 'ein Schneckenhaus', 'Darin wohnte eine Schnecke aus Urzeiten.'],
    ['trilobit', 'ein Trilobit', 'Der ist sogar älter als alle Dinosaurier!'],
    ['seeigel', 'ein Seeigel', 'Seine Stacheln sind schon lange abgefallen.'],
    ['seestern', 'ein Seestern', 'Ein Stern, der im Meer lebte!'],
    ['seelilie', 'eine Seelilie', 'Sieht aus wie eine Blume, ist aber ein Tier.'],
    ['haizahn', 'ein Haizahn', 'Autsch, der ist immer noch spitz!'],
    ['raubsaurierzahn', 'ein Raubsaurierzahn', 'Der gehörte einem großen Fleischfresser!'],
    ['triceratopszahn', 'ein Zahn vom Triceratops', 'Damit zerkaute er harte Blätter.'],
    ['bernstein', 'ein Bernstein', 'Das war einmal klebriges Harz vom Baum.'],
    ['bernstein_muecke', 'ein Bernstein mit Mücke', 'Da ist eine echte Mücke drin!'],
    ['bernstein_blatt', 'ein Bernstein mit Blatt', 'Das kleine Blatt klebt schon ewig fest.'],
    ['farnabdruck', 'ein Farnabdruck', 'Farne gab es schon bei den Dinosauriern.'],
    ['blattabdruck', 'ein Blattabdruck', 'Schau, man sieht noch jede Ader!'],
    ['libelle', 'ein Libellenabdruck', 'Ihre zarten Flügel sind noch zu sehen.'],
    ['feder', 'ein Federabdruck', 'Die Feder ist jetzt ein Bild im Stein.'],
    ['fisch', 'ein versteinerter Fisch', 'Man kann alle seine Gräten zählen!'],
    ['fussspur', 'eine kleine Fußspur', 'Hier ist ein kleiner Dinosaurier gelaufen!'],
    ['ei', 'ein Dinosaurier-Ei', 'Darin wuchs einmal ein Dinobaby.'],
    ['eierschale', 'eine Eierschale aus dem Nest', 'Da ist wohl jemand geschlüpft!'],
    ['kothaufen', 'ein versteinerter Kothaufen', 'Igitt, das ist uralte Dinokacke!'],
    ['kralle', 'eine Kralle', 'Die war scharf und krumm wie ein Haken.'],
    ['wirbel', 'ein Wirbelknochen', 'Der saß mitten in einem Dinosaurierrücken.'],
    ['zapfen', 'ein versteinerter Zapfen', 'Der fiel von einem uralten Baum.'],
    ['holz', 'versteinertes Holz', 'Aus dem Baum ist ein Stein geworden!'],
    ['bergkristall', 'ein Bergkristall', 'Der ist so klar wie Eis!'],
    ['amethyst', 'ein Amethyst', 'So ein schöner lila Edelstein!'],
    ['pyrit', 'ein Pyrit', 'Glänzt wie Gold, ist aber keins!'],
    ['geode', 'eine Kristallkugel aus Stein', 'Außen langweilig, innen voller Glitzer!'],
    ['belemnit', 'ein Donnerkeil', 'Der steckte in einem Tier wie ein Tintenfisch.'],
    ['koralle', 'eine Koralle', 'Sie wuchs in einem warmen Meer.'],
    ['krebs', 'ein versteinerter Krebs', 'Mit seinen Scheren konnte er kräftig zwicken.'],
    ['garnele', 'eine versteinerte Garnele', 'Schau mal, was für lange Fühler!'],
    ['schildkroete', 'ein Stück Schildkrötenpanzer', 'Schildkröten gab es auch schon damals.'],
    ['schuppe', 'eine Fischschuppe', 'Die gehörte einem dicken Panzerfisch.'],
    ['fluorit', 'ein grüner Fluorit', 'Der leuchtet grün wie ein Zauberstein.'],
    ['achat', 'ein Achat', 'Der hat bunte Ringe wie ein Bonbon.']
];
// the game itself
export const SATZ = {
    hallo: ['Willkommen im Dino-Museum!', 'Da seid ihr ja wieder!'],
    waehlen: 'Welchen Dino wollt ihr ausgraben?',
    graben: ['Grabt den Dino aus!', 'Pinselt den Sand weg!'],
    grabenHilfe: ['Hier ist noch etwas versteckt!', 'Wischt hier mit dem Finger!'],
    teil: ['Ein Knochen!', 'Da ist noch einer!', 'Super, ein großer Knochen!', 'Schau mal, was da liegt!'],
    schaedel: 'Das ist der Schädel!',
    fund: 'Oh, was ist denn das?',
    allesDa: 'Ihr habt alle Knochen gefunden!',
    bauen: 'Jetzt bauen wir den Dino zusammen!',
    bauenHilfe: ['Tippt auf einen Knochen!', 'Schau, da gehört er hin!'],
    falsch: ['Fast! Er gehört hierhin.', 'Schau, da ist sein Platz.'],
    passt: ['Passt!', 'Klick!', 'Genau da!', 'Super!', 'Toll!'],
    schwer: 'Der ist schwer! Packt zusammen an!',
    fertig: 'Das Skelett ist fertig!',
    wecken: 'Legt beide eure Hand auf den Stein!',
    lebt: ['Er lebt!', 'Hurra, er ist wach!'],
    farbe: 'Wie soll er aussehen? Sucht jeder eine Farbe aus!',
    schoen: ['Wie schön!', 'Der sieht toll aus!'],
    wohin: 'Wohin wollen wir reiten?',
    los: ['Festhalten, es geht los!', 'Auf geht es!'],
    springen: 'Tippt links zum Springen!',
    ducken: 'Tippt links zum Ducken!',
    fressen: 'Hunger! Tippt rechts!',
    bruellen: 'Tippt rechts zum Brüllen!',
    zusammen: 'Und jetzt beide gleichzeitig!',
    kraft: ['Wow, was für eine Kraft!', 'Das habt ihr zusammen geschafft!'],
    daheim: ['Das war ein toller Ausritt!', 'Jetzt wohnt er im Museum.'],
    nochmal: 'Wollt ihr noch einen Dino ausgraben?',
    regal: 'Das sind eure Schätze!',
    alleDinos: 'Ihr habt alle zwölf geweckt! Ihr seid echte Dino-Forscher!'
};
