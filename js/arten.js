/* arten.js - the twelve animals of the game: name, place in the museum, size there, special power, favourite landscape, walking speed.
   halle = body length in the museum (metres), platz = [x, z, heading], ritt = scale factor on the ride, tempo = metres per second there */
export const ARTEN = [
    { id: 'tyrannosaurus', name: 'Tyrannosaurus', halle: 8.6, kraft: 'stampfen', land: 'farn', stein: '#e0662e', tonart: 0 },
    { id: 'triceratops', name: 'Triceratops', halle: 6.6, kraft: 'rammen', land: 'fluss', stein: '#f0b23a', tonart: 1 },
    { id: 'stegosaurus', name: 'Stegosaurus', halle: 7, kraft: 'schweif', land: 'farn', stein: '#d94f4f', tonart: 2 },
    { id: 'brachiosaurus', name: 'Brachiosaurus', halle: 10.5, kraft: 'aufrichten', land: 'nacht', stein: '#5fb7d9', tonart: 3 },
    { id: 'velociraptor', name: 'Velociraptor', halle: 4.6, kraft: 'springen', land: 'wueste', stein: '#c06be0', tonart: 4 },
    { id: 'ankylosaurus', name: 'Ankylosaurus', halle: 6.4, kraft: 'schweif', land: 'vulkan', stein: '#e8893a', tonart: 5 },
    { id: 'parasaurolophus', name: 'Parasaurolophus', halle: 7, kraft: 'rufen', land: 'fluss', stein: '#57c78a', tonart: 6 },
    { id: 'spinosaurus', name: 'Spinosaurus', halle: 9, kraft: 'bruellen', land: 'kueste', stein: '#3fa7c4', tonart: 7 },
    { id: 'pachycephalosaurus', name: 'Pachycephalosaurus', halle: 4.8, kraft: 'rammen', land: 'wueste', stein: '#e06a9a', tonart: 8 },
    { id: 'iguanodon', name: 'Iguanodon', halle: 7, kraft: 'aufrichten', land: 'farn', stein: '#8ccf4d', tonart: 9 },
    { id: 'pteranodon', name: 'Pteranodon', halle: 6.5, kraft: 'rolle', land: 'kueste', stein: '#f2d24b', tonart: 10 },
    { id: 'plesiosaurus', name: 'Plesiosaurus', halle: 7, kraft: 'rolle', land: 'kueste', stein: '#4f7be0', tonart: 11 }
];
export const ART = Object.fromEntries(ARTEN.map(a => [a.id, a]));
export const LAENDER = [
    { id: 'farn', name: 'Farnwald' }, { id: 'vulkan', name: 'Vulkanebene' }, { id: 'fluss', name: 'Flussdelta' }, { id: 'kueste', name: 'Küste' }, { id: 'wueste', name: 'Wüste' }, { id: 'nacht', name: 'Nacht mit Glühwürmchen' }
];
// colours of the paint pots: left child = body, right child = pattern
export const FARBEN_A = ['#7d8f45', '#c9683a', '#3f8f9a', '#d9a63c', '#8a5fb0', '#c4504f', '#9aa7a6', '#e59ab0'];
export const FARBEN_B = ['#2f4030', '#5a2a1c', '#1f4f7a', '#f2e6c4', '#47276b', '#e8722c', '#23272e', '#e7c93f'];
