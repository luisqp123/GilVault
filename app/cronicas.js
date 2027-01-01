// Crónicas del Cofre: aventuras de texto (al estilo de las novelas de aventura de los 90).
// Cada capítulo se abre al cumplir un reto real con tus gastos. Todo se calcula en el teléfono.
(function (root) {
  // ---------------------------------------------------------------- fondos pixel (128x72, dibujados por código)
  let g = null, rnd = 1;
  const azar = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  // Escenas de 192x108. Cada una tiene varias capas (fondo lejano, medio y cercano), luces y partículas animadas.
  const W = 192, H = 108;
  const alfa = (a, f) => { g.globalAlpha = a; f(); g.globalAlpha = 1; };
  // Degradado en bandas con tramado (dither) entre colores, al estilo 16 bits.
  function cielo(cols, y0, y1, x0 = 0, ancho = W) {
    const n = cols.length - 1, alto = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const ya = Math.round(y0 + i * alto), yb = Math.round(y0 + (i + 1) * alto);
      px(x0, ya, ancho, yb - ya, cols[i]);
      const mitad = Math.round(ya + (yb - ya) * .6);
      for (let y = mitad; y < yb; y++) for (let x = x0 + (y % 2); x < x0 + ancho; x += 2) px(x, y, 1, 1, cols[i + 1]);
    }
  }
  // Halo de luz: cuadrados concéntricos semitransparentes (queda pixelado, no borroso).
  function halo(cx, cy, r, col, a) { for (let k = r; k > 0; k -= 3) alfa(a * (1 - k / r) + .02, () => px(cx - k, cy - k * .8, k * 2, k * 1.6, col)); }
  function llama(x, y, t, s) {
    const f = Math.floor(t / 120 + x) % 3;
    px(x - 1, y - 5 - f, 3 * s, 6 + f, '#ff7a1a'); px(x, y - 7 - f, 1 * s, 4, '#ffb347'); px(x, y - 3, 1 * s, 2, '#fff1a8');
  }
  // Partículas deterministas: posición según el tiempo, sin guardar estado.
  function particulas(n, semilla, f) { for (let i = 0; i < n; i++) { const a = ((i + 1) * 9301 + semilla * 49297) % 233280 / 233280, b = ((i + 7) * 7919 + semilla * 104729) % 233280 / 233280; f(i, a, b); } }
  const tronco = (x, y, h, c) => px(x, y, 2, h, c);
  function pino(x, base, alto, c, luz) {
    tronco(x + Math.floor(alto / 4) - 1, base - 4, 4, '#1a1020');
    for (let k = 0; k < alto; k += 3) { const w = Math.max(1, Math.round((k / alto) * alto * .55)); px(x + Math.floor(alto / 4) - w / 2, base - 4 - alto + k, w, 3, c); if (luz) px(x + Math.floor(alto / 4) + w / 2 - 1, base - 4 - alto + k, 1, 2, luz); }
  }

  const FONDOS = {
    bosque(t) {
      cielo(['#070818', '#0d1030', '#18184a', '#2a2560', '#3c2f6e'], 0, 62);
      particulas(70, 1, (i, a, b) => { const tw = Math.sin(t / 500 + i * 1.7) > .6; px(a * W | 0, b * 50 | 0, 1, 1, tw ? '#ffffff' : (i % 3 ? '#8a93d8' : '#c9d3ff')); });
      // Luna con halo y cráteres
      halo(150, 20, 22, '#c9c3ff', .10);
      px(144, 13, 13, 13, '#efe9cf'); px(143, 15, 15, 9, '#efe9cf'); px(146, 12, 9, 15, '#efe9cf');
      px(148, 16, 3, 2, '#d3cba8'); px(152, 21, 2, 2, '#d3cba8'); px(146, 22, 2, 1, '#d3cba8');
      // Montañas lejanas (2 capas)
      for (let x = 0; x < W; x++) { const h1 = 14 + Math.sin(x / 17) * 6 + Math.sin(x / 7) * 2; px(x, 62 - h1, 1, h1, '#231d4a'); }
      for (let x = 0; x < W; x++) { const h2 = 8 + Math.sin(x / 11 + 2) * 4 + Math.sin(x / 5) * 1.5; px(x, 66 - h2, 1, h2 + 2, '#1a1838'); }
      // Niebla lejana
      alfa(.22, () => { for (let i = 0; i < 5; i++) px(((t / 90 + i * 53) % 260) - 60, 52 + (i % 3) * 3, 70, 3, '#b8bff0'); });
      // Pinos lejanos, medios y cercanos (con borde iluminado por la luna)
      for (let i = 0; i < 14; i++) pino(i * 14 - 6, 72, 18 + (i * 7) % 8, '#152840', null);
      for (let i = 0; i < 9; i++) pino(i * 23 - 10, 84, 26 + (i * 5) % 10, '#0f2a2c', '#2f5a52');
      // Camino en perspectiva hacia el horizonte
      px(0, 80, W, 28, '#142018');
      for (let y = 80; y < H; y++) { const w = 18 + (y - 80) * 3.2; px(96 - w / 2, y, w, 1, y % 3 ? '#4a3a2a' : '#54432f'); }
      for (let y = 82; y < H; y += 4) px(96 - (18 + (y - 80) * 3.2) / 2, y, 2, 1, '#6b5a3c');
      // Monedas a lo largo del camino, con destellos
      [[92, 83], [99, 86], [90, 90], [101, 94], [88, 99], [104, 103]].forEach(([x, y], i) => {
        const br = Math.floor(t / 200 + i) % 6 === 0;
        px(x, y, 3, 2, '#c99a1f'); px(x, y, 2, 1, '#ffd23f');
        if (br) { px(x + 1, y - 2, 1, 1, '#fff'); px(x - 1, y, 1, 1, '#fff'); px(x + 3, y, 1, 1, '#fff'); }
      });
      // Árboles muy cercanos (marco de la escena)
      px(0, 0, 10, H, '#07080f'); px(10, 20, 3, 88, '#07080f'); for (let y = 10; y < 60; y += 6) px(8, y, 10, 3, '#0b1a16');
      px(182, 0, 10, H, '#07080f'); px(179, 30, 3, 78, '#07080f'); for (let y = 16; y < 64; y += 7) px(174, y, 12, 3, '#0b1a16');
      // Hierba en primer plano
      for (let x = 0; x < W; x += 3) { const s = Math.sin(t / 700 + x) > 0 ? 1 : 0; px(x + s, 103 - (x * 7) % 4, 1, 5, '#1e3a24'); }
      // Luciérnagas
      particulas(9, 3, (i, a, b) => { const x = (a * W + Math.sin(t / 900 + i) * 8) | 0, y = (70 + b * 30 + Math.cos(t / 700 + i * 2) * 4) | 0, on = Math.sin(t / 300 + i * 3) > .2; if (on) { alfa(.35, () => px(x - 1, y - 1, 3, 3, '#d9ff7a')); px(x, y, 1, 1, '#f4ffb0'); } });
      // Niebla cercana, que pasa por delante
      alfa(.18, () => { for (let i = 0; i < 4; i++) px(((t / 45 + i * 70) % 300) - 90, 86 + i * 5, 90, 4, '#cfd5ff'); });
    },

    torre(t) {
      // Muro de piedra con sombreado
      px(0, 0, W, H, '#201830');
      for (let y = 0; y < 90; y += 6) for (let x = -((y / 6) % 2) * 6; x < W; x += 12) { px(x, y, 11, 5, '#2b2140'); px(x, y, 11, 1, '#352a4d'); px(x, y + 4, 11, 1, '#1d1630'); }
      // Ventana en arco con cielo nocturno y luna
      px(130, 14, 36, 44, '#120f2b'); px(134, 10, 28, 4, '#120f2b'); px(139, 7, 18, 3, '#120f2b');
      cielo(['#0d1030', '#1e1d55', '#2c2766'], 14, 58, 130, 36);
      px(134, 10, 28, 4, '#0d1030'); px(139, 7, 18, 3, '#0d1030');
      particulas(14, 5, (i, a, b) => { if (Math.sin(t / 600 + i) > .4) px(132 + a * 32 | 0, 14 + b * 40 | 0, 1, 1, '#c9d3ff'); });
      px(152, 20, 7, 7, '#efe9cf'); px(151, 22, 9, 3, '#efe9cf');
      px(147, 14, 2, 44, '#3b2b1d'); px(130, 35, 36, 2, '#3b2b1d');             // marco de la ventana
      px(128, 56, 40, 4, '#4a3828');                                              // alféizar
      // Haz de luz de luna con polvo flotando
      alfa(.10, () => { for (let k = 0; k < 30; k++) px(118 - k * 1.8, 58 + k, 40, 1, '#c9c3ff'); });
      particulas(14, 9, (i, a, b) => { const x = (70 + a * 80 + Math.sin(t / 1200 + i) * 5) | 0, y = (60 + b * 30 - (t / 80 + i * 10) % 30) | 0; alfa(.6, () => px(x, y, 1, 1, '#e8e2ff')); });
      // Estantería llena de libros
      px(10, 14, 50, 62, '#3b2718'); px(12, 16, 46, 58, '#2a1a10');
      const col = ['#a8413a', '#3e6fa8', '#d9b04a', '#4a8a4a', '#7b4aa8', '#c97a3a'];
      for (let r = 0; r < 4; r++) { px(12, 29 + r * 14, 46, 2, '#4a3220'); let x = 13; let k = r * 3; while (x < 56) { const w = 2 + (k * 7) % 3, h = 8 + (k * 5) % 4; px(x, 29 + r * 14 - h, w, h, col[k % 6]); px(x, 29 + r * 14 - h, w, 1, '#ffffff22'); x += w + ((k % 5) ? 0 : 1); k++; } }
      // Mesa, libro abierto y ábaco
      px(66, 74, 60, 4, '#5a3c22'); px(70, 78, 4, 20, '#4a301b'); px(118, 78, 4, 20, '#4a301b');
      px(74, 68, 22, 6, '#e8d9a8'); px(84, 68, 2, 6, '#b8a878'); for (let i = 0; i < 4; i++) { px(76, 69 + i, 7, 1, '#8a7a50'); px(87, 69 + i, 7, 1, '#8a7a50'); }
      px(100, 58, 20, 16, '#6b4a2b'); px(102, 60, 16, 12, '#2a1a10');
      for (let r = 0; r < 4; r++) { px(102, 61 + r * 3, 16, 1, '#8a6a3a'); for (let b = 0; b < 5; b++) { const mov = (Math.floor(t / 900) + r + b) % 7 === 0 ? 4 : 0; px(103 + b * 2 + (b > 2 ? mov : 0), 60 + r * 3, 2, 2, b % 2 ? '#c94a3a' : '#e8c86a'); } }
      // Vela con llama y halo
      halo(90, 62, 26, '#ffb347', .12);
      px(88, 62, 4, 8, '#e8e2c8'); px(88, 69, 6, 2, '#b8a878'); llama(89, 62, t, 1);
      // Lámpara colgante
      px(40, 0, 1, 8, '#5a4a3a'); px(36, 8, 9, 6, '#6b4a2b'); alfa(.5, () => px(38, 10, 5, 3, '#ffd27a'));
      // Alfombra
      px(0, 92, W, 16, '#2d2238'); px(50, 96, 90, 10, '#6b2a3a'); for (let x = 52; x < 138; x += 4) px(x, 98, 2, 1, '#d9b04a'); px(50, 104, 90, 1, '#d9b04a');
    },

    cripta(t) {
      px(0, 0, W, H, '#0a0910');
      // Muro de piedra con musgo
      for (let y = 0; y < 86; y += 6) for (let x = -((y / 6) % 2) * 7; x < W; x += 14) {
        const v = ((x * 13 + y * 7) % 5);
        px(x, y, 13, 5, v === 0 ? '#2a2633' : '#1c1926'); px(x, y, 13, 1, '#2f2b3a');
        if (v === 1 && y > 40) px(x + 2, y + 4, 6, 1, '#1f3a24');
      }
      // Arco con escalones que bajan
      px(66, 22, 60, 64, '#040306'); px(72, 16, 48, 6, '#040306'); px(80, 12, 32, 4, '#040306');
      for (let i = 0; i < 6; i++) px(70 + i * 3, 72 + i * 2.5, 52 - i * 6, 2, i % 2 ? '#15121c' : '#1b1724');
      px(62, 14, 4, 72, '#2f2b3a'); px(126, 14, 4, 72, '#2f2b3a'); px(76, 8, 40, 4, '#2f2b3a');
      // Ojos rojos en la oscuridad (parpadean)
      [[82, 40], [104, 46], [92, 56], [110, 34]].forEach(([x, y], i) => { if (Math.sin(t / 700 + i * 2.3) > -.3) { px(x, y, 2, 1, '#ff3a3a'); px(x + 4, y, 2, 1, '#ff3a3a'); } });
      // Monedas y roedores en el suelo
      px(0, 86, W, 22, '#121018');
      for (let i = 0; i < 9; i++) { const b = Math.sin(t / 250 + i) > 0 ? 1 : 0, x = 70 + i * 6; px(x, 92 - b, 4, 3, '#4a4038'); px(x + 3, 92 - b, 1, 1, '#ff5a5a'); px(x - 1, 94, 2, 1, '#8a7a6a'); }
      for (let i = 0; i < 12; i++) px(40 + (i * 37) % 110, 98 + (i * 5) % 6, 3, 2, i % 3 ? '#c99a1f' : '#ffd23f');
      // Antorchas con halo, llama y humo
      for (const x of [34, 156]) {
        halo(x + 1, 36, 30, '#ff9a3a', .10);
        px(x - 1, 38, 5, 2, '#4a3a2a'); px(x, 40, 3, 10, '#3a2a1a'); llama(x + 1, 38, t, 1);
        particulas(5, x, (i, a) => { const y = 30 - ((t / 40 + i * 9) % 26), dx = Math.sin(t / 400 + i) * 2; alfa(.25 * (y / 30), () => px(x + dx | 0, y | 0, 2, 2, '#6a6470')); });
      }
      // Telarañas en las esquinas
      for (let i = 0; i < 10; i++) { px(i, 0, 1, 10 - i, '#ffffff14'); px(W - 1 - i, 0, 1, 10 - i, '#ffffff14'); }
      for (let k = 2; k < 10; k += 3) { px(0, k, k, 1, '#ffffff22'); px(W - k, k, k, 1, '#ffffff22'); }
      // Gotas que caen
      particulas(3, 12, (i, a) => { const y = (t / 12 + i * 40) % 90; px(50 + a * 90 | 0, y | 0, 1, 2, '#7ab8ff88'); });
    },

    mercado(t) {
      cielo(['#0a0820', '#15123a', '#241a4e', '#3a2256'], 0, 50);
      particulas(40, 2, (i, a, b) => { if (Math.sin(t / 700 + i) > 0) px(a * W | 0, b * 30 | 0, 1, 1, '#9aa2e0'); });
      // Tejados lejanos con ventanas encendidas
      for (let i = 0; i < 9; i++) { const x = i * 22 - 4, h = 14 + (i * 7) % 10; px(x, 50 - h, 20, h, '#1a1530'); px(x + 2, 50 - h - 4, 16, 4, '#221b3a'); if (i % 2) { px(x + 6, 50 - h + 4, 3, 3, '#ffcf6a'); px(x + 12, 50 - h + 8, 3, 3, i % 3 ? '#ffcf6a' : '#2a2240'); } }
      // Guirnalda de farolillos que se balancea
      for (let x = 0; x < W; x++) { const y = 18 + Math.sin(x / 30) * 5; px(x, y | 0, 1, 1, '#3a2a3a'); }
      for (let i = 0; i < 10; i++) { const x = 8 + i * 19, y = 20 + Math.sin(x / 30) * 5 + Math.sin(t / 500 + i) * 1, c = ['#ff5a3a', '#ffd23f', '#7ad0ff'][i % 3]; halo(x + 2, y + 4, 9, c, .12); px(x, y + 1, 5, 6, c); px(x + 1, y, 3, 1, '#2a1a1a'); px(x + 1, y + 7, 3, 1, '#2a1a1a'); }
      // Adoquines
      px(0, 74, W, 34, '#241c35');
      for (let y = 76; y < H; y += 4) for (let x = (y % 8) ? 0 : 3; x < W; x += 6) px(x, y, 5, 3, (x + y) % 3 ? '#2d2440' : '#332a48');
      // Puestos laterales con toldos a rayas
      for (const [x, c1] of [[4, '#2a4a6b'], [140, '#2d6b4a']]) {
        px(x, 48, 48, 26, '#2a1d14'); for (let k = 0; k < 12; k++) px(x + k * 4, 44, 4, 6, k % 2 ? c1 : '#e8d9a8'); px(x, 50, 48, 1, '#000');
        for (let k = 0; k < 7; k++) px(x + 4 + k * 6, 56, 4, 4, ['#d94a3a', '#e8c86a', '#7bbf5a', '#c27bff'][k % 4]);
      }
      // Puesto central del Coleccionista
      px(58, 46, 76, 30, '#3a2618'); px(58, 74, 76, 2, '#1a1008');
      for (let k = 0; k < 19; k++) px(56 + k * 4, 40, 4, 7, k % 2 ? '#8a2f2f' : '#e8d9a8');
      for (let i = 0; i < 10; i++) { const br = Math.floor(t / 250 + i) % 8 === 0; px(64 + i * 7, 52, 4, 4, ['#ffd23f', '#c27bff', '#5aa8ff', '#ff6f6f'][i % 4]); if (br) px(65 + i * 7, 50, 1, 1, '#fff'); }
      for (let i = 0; i < 16; i++) px(66 + (i * 11) % 60, 60 + (i % 3) * 3, 3, 2, '#c99a1f');
      // El Coleccionista: capucha, ojos que brillan y dedos largos
      halo(96, 32, 18, '#c27bff', .10); px(86, 20, 20, 24, '#4a3366'); px(84, 30, 24, 16, '#4a3366'); px(86, 20, 1, 24, '#7a5aa8'); px(105, 20, 1, 24, '#7a5aa8'); px(88, 18, 16, 2, '#5a3f7a'); px(90, 24, 12, 10, '#140c1e');
      const p = Math.floor(t / 1800) % 7 === 0 ? 1 : 0; if (!p) { px(92, 28, 2, 1, '#ffd23f'); px(98, 28, 2, 1, '#ffd23f'); }
      const d = Math.floor(t / 300) % 2; px(86, 46, 1, 4 + d, '#c9b8d8'); px(88, 46, 1, 5 - d, '#c9b8d8'); px(104, 46, 1, 4 + d, '#c9b8d8'); px(106, 46, 1, 5 - d, '#c9b8d8');
      // Chispas que suben de los farolillos
      particulas(10, 4, (i, a) => { const y = 70 - ((t / 30 + i * 13) % 60), x = a * W + Math.sin(t / 300 + i) * 3; alfa(.7, () => px(x | 0, y | 0, 1, 1, '#ffcf6a')); });
    },

    final(t) {
      cielo(['#0b1450', '#162a7a', '#1f3a9a'], 0, H);
      // Rayos de luz que giran detrás del cofre
      alfa(.12, () => { for (let i = 0; i < 12; i++) { const a = t / 3000 + i * Math.PI / 6; for (let r = 10; r < 90; r += 2) px(96 + Math.cos(a) * r | 0, 62 + Math.sin(a) * r * .6 | 0, 3, 2, '#ffe9a0'); } });
      halo(96, 60, 40, '#ffd23f', .12);
      // Montón de monedas
      for (let i = 0; i < 40; i++) { const x = 64 + (i * 37) % 64, y = 80 + (i * 13) % 12; px(x, y, 4, 2, i % 3 ? '#c99a1f' : '#ffd23f'); }
      // Cofre abierto
      px(76, 62, 40, 20, '#8a5a22'); px(76, 62, 40, 2, '#a8702c'); px(76, 70, 40, 2, '#5a3a14'); px(76, 80, 40, 2, '#5a3a14');
      px(74, 48, 44, 12, '#a8702c'); px(74, 48, 44, 2, '#c98a3c'); px(74, 58, 44, 2, '#5a3a14');
      for (const x of [76, 112]) { px(x, 62, 4, 20, '#d9b04a'); px(x - 2, 48, 4, 12, '#d9b04a'); }
      px(92, 66, 8, 7, '#d9b04a'); px(95, 68, 2, 3, '#3a2a0a');
      for (let i = 0; i < 8; i++) px(80 + i * 4, 60 - (i % 3), 3, 3, ['#ffd23f', '#c27bff', '#5aa8ff'][i % 3]);
      // Destellos
      particulas(16, 8, (i, a, b) => { const on = Math.floor(t / 200 + i * 3) % 5 === 0; if (on) { const x = 50 + a * 92 | 0, y = 30 + b * 60 | 0; px(x, y - 1, 1, 3, '#fff'); px(x - 1, y, 3, 1, '#fff'); } });
    }
  };
  function pintar(ctx, fondo, t) { g = ctx; (FONDOS[fondo] || FONDOS.final)(t); }

  // ---------------------------------------------------------------- aventuras
  const AVENTURAS = [{
  id: 'niebla',
  titulo: 'La Niebla de las Monedas Perdidas',
  capitulos: [
    { titulo: 'I · El rastro dorado', reto: null, inicio: 'c1' },
    { titulo: 'II · La Cripta del Gasto Hormiga', reto: { tipo: 'diasSinGasto', n: 2, texto: 'Pasa 2 días seguidos sin gastar nada.' }, inicio: 'c2' },
    { titulo: 'III · El Coleccionista de Céntimos', reto: { tipo: 'semanaMenor', texto: 'Termina una semana (lunes a domingo) gastando menos que la anterior.' }, inicio: 'c3' }
  ],
  escenas: {
    c1: { fondo: 'bosque', texto: 'Una niebla espesa cubre el camino a la Aldea de Gil.\n\nEntre las raíces brillan monedas sueltas. Una aquí, otra allá… demasiadas para ser casualidad.\n\nAlguien las está dejando caer a propósito.',
      ops: [
        { t: 'Recoger las monedas', ir: 'c1_recoger', efecto: { gil: 5, marca: 'codicia' } },
        { t: 'Seguir el rastro en silencio', req: { AGI: 40 }, ir: 'c1_seguir' },
        { t: 'Volver a la torre y avisar al Sabio Ábaco', ir: 'c1_sabio', efecto: { marca: 'sabio' } }
      ] },
    c1_recoger: { fondo: 'bosque', texto: 'Llenas la bolsa. Pesa poco… y sin embargo, al contarlas, siempre falta una.\n\nA lo lejos, algo se ríe entre la niebla. Un tintineo se aleja hacia las colinas.',
      ops: [{ t: 'Seguir el tintineo', ir: 'c1_fin' }] },
    c1_seguir: { fondo: 'bosque', texto: 'Avanzas sin pisar una sola rama. El rastro termina en una losa cubierta de musgo.\n\nBajo ella, un hueco oscuro respira aire frío. Y un letrero torcido:\n\n«SOLO ENTRA QUIEN NO GASTA».',
      ops: [{ t: 'Memorizar el lugar', ir: 'c1_fin', efecto: { marca: 'entrada' } }] },
    c1_sabio: { fondo: 'torre', texto: 'El Sabio Ábaco no levanta la vista de su libro de cuentas.\n\n—Monedas sueltas… Siempre vuelven a alguien, muchacho. La pregunta es a quién.\n\nTe entrega un pergamino arrugado: un mapa con una cripta marcada en rojo.',
      ops: [{ t: 'Guardar el mapa', ir: 'c1_fin', efecto: { objeto: { nombre: 'Mapa de la cripta', ranura: 'accesorio', rareza: 'comun', mods: { AGI: 3 } } } }] },
    c1_fin: { fondo: 'bosque', fin: true, texto: 'La niebla se cierra detrás de ti. El rastro lleva a una cripta olvidada bajo las colinas.\n\nPara entrar, tendrás que demostrar que puedes resistir la tentación…' },

    c2: { fondo: 'cripta', texto: 'Resististe la tentación. La losa cede con un crujido.\n\nAbajo, en la cripta, cientos de criaturas diminutas mordisquean bolsas de cuero. Cada mordisco, una moneda menos.\n\nSon Roedores de Céntimos: el gasto hormiga hecho carne.',
      ops: [
        { t: 'Espantarlos a golpes', req: { STR: 50 }, ir: 'c2_fuerza' },
        { t: 'Lanzar un hechizo de conteo', req: { MP: 50 }, ir: 'c2_magia' },
        { t: 'Arrojarles las monedas del bosque', si: 'codicia', ir: 'c2_cebo' },
        { t: 'Esconderse y observar', ir: 'c2_mirar' }
      ] },
    c2_fuerza: { fondo: 'cripta', texto: 'Das un pisotón que retumba en la piedra. Los roedores huyen en desbandada y dejan atrás un cofre pequeño.\n\nDentro, un fragmento de pergamino con runas de forja.', ops: [{ t: 'Tomar el pergamino', ir: 'c2_fin', efecto: { pergamino: 1 } }] },
    c2_magia: { fondo: 'cripta', texto: 'Recitas los números en voz alta: «uno, dos, tres…». Cada roedor contado se convierte en una moneda inmóvil.\n\nNo hay gasto que resista ser contado.', ops: [{ t: 'Recoger el botín', ir: 'c2_fin', efecto: { gil: 15, pergamino: 1 } }] },
    c2_cebo: { fondo: 'cripta', texto: 'Lanzas las monedas del bosque. Los roedores se abalanzan sobre ellas… y al tocarlas, se vuelven más grandes.\n\nAquellas monedas eran suyas. Te vas con las manos vacías, pero aprendiste algo: lo fácil también se cobra.', ops: [{ t: 'Retirarse con cuidado', ir: 'c2_fin', efecto: { gil: -5 } }] },
    c2_mirar: { fondo: 'cripta', texto: 'Desde las sombras ves que los roedores llevan las monedas a un túnel. Al fondo brilla una luz de farol… y se oye una voz regateando.\n\n—Tres por el precio de dos… ¡solo hoy!', ops: [{ t: 'Seguir el túnel', ir: 'c2_fin', efecto: { marca: 'tunel' } }] },
    c2_fin: { fondo: 'cripta', fin: true, texto: 'El túnel sube hacia un mercado nocturno que no aparece en ningún mapa.\n\nAllí espera quien está detrás de todo esto. Pero su mercado solo abre para quien gasta menos cada semana…' },

    c3: { fondo: 'mercado', texto: 'Tu bolsa pesa menos que la semana pasada. Los farolillos del Mercado Nocturno se encienden uno a uno.\n\nTras el último puesto, una figura encapuchada cuenta céntimos con dedos larguísimos.\n\n—Bienvenido, viajero. Tengo justo lo que no necesitas.',
      ops: [
        { t: 'Rechazar sus ofertas', req: { DEF: 35 }, ir: 'c3_rechazar' },
        { t: 'Comprar el amuleto «ahorra comprando»', ir: 'c3_comprar' },
        { t: '«¿Por qué haces esto?»', si: 'sabio', ir: 'c3_secreto' }
      ] },
    c3_rechazar: { fondo: 'final', texto: '—No, gracias.\n\nDos palabras. El Coleccionista se encoge con cada una, hasta quedar del tamaño de una moneda que rueda y se pierde en la noche.\n\nLa niebla se levanta sobre la Aldea de Gil.\n\n★ FINAL: El Viajero Inquebrantable', ops: [{ t: 'Abrir el cofre del Coleccionista', ir: 'fin', efecto: { gil: 30, objeto: { nombre: 'Capa del que no compra', ranura: 'cuerpo', rareza: 'epico', mods: { DEF: 8, MP: 4 } } } }] },
    c3_comprar: { fondo: 'mercado', texto: 'El amuleto brilla… y tu bolsa se vacía un poco más cada vez que lo miras.\n\n—Vuelve cuando quieras —sonríe el Coleccionista.\n\n☾ FINAL: El Cliente Perfecto (quizá la próxima vez…)', ops: [{ t: 'Volver a casa', ir: 'fin', efecto: { objeto: { nombre: 'Amuleto de las ofertas (maldito)', ranura: 'accesorio', rareza: 'maldito', mods: { STR: 5, DEF: -6 } } } }] },
    c3_secreto: { fondo: 'torre', texto: 'La figura se quita la capucha. Es un anciano con los mismos anteojos que el Sabio Ábaco.\n\n—Fui su aprendiz. Él enseñaba a contar; yo preferí vender. Dile… dile que todavía guardo su primer ábaco.\n\nTe entrega un pergamino sellado con su marca.\n\n✦ FINAL SECRETO: El Aprendiz Perdido', ops: [{ t: 'Llevar el mensaje al Sabio', ir: 'fin', efecto: { gil: 20, pergamino: 2 } }] },
    fin: { fondo: 'final', fin: true, final: true, texto: 'Fin de «La Niebla de las Monedas Perdidas».\n\nHay más de un final. Algunas escenas solo aparecen si vuelves a jugar y eliges otro camino.' }
  }
}];

  // ---------------------------------------------------------------- retos con tus gastos
  const pad = n => String(n).padStart(2, '0');
  const dia = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const masDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const lunes = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

  // movs: [{fecha, monto}] · desde: timestamp en que se abrió el reto · conDatosDesde: 'YYYY-MM-DD' primer día con datos
  function evaluar(reto, movs, desde, conDatosDesde, hoy) {
    hoy = hoy || new Date();
    const porDia = {};
    movs.forEach(m => { const k = dia(new Date(m.fecha)); porDia[k] = (porDia[k] || 0) + Number(m.monto || 0); });
    const inicio = masDias(new Date(desde), 1); inicio.setHours(0, 0, 0, 0);          // cuentan los días completos después de abrirlo
    if (reto.tipo === 'diasSinGasto') {
      let racha = 0, mejor = 0;
      for (let d = new Date(inicio); dia(d) < dia(hoy); d = masDias(d, 1)) {
        if (dia(d) < conDatosDesde) { racha = 0; continue; }
        racha = porDia[dia(d)] ? 0 : racha + 1; mejor = Math.max(mejor, racha);
        if (racha >= reto.n) return { ok: true, progreso: reto.n + '/' + reto.n };
      }
      return { ok: false, progreso: 'Racha actual: ' + racha + '/' + reto.n + ' días' };
    }
    if (reto.tipo === 'semanaMenor') {
      // La última semana completa (lunes a domingo) que terminó después de abrir el reto.
      const ultimoLunes = masDias(lunes(hoy), -7);
      if (masDias(ultimoLunes, 7) <= new Date(desde)) return { ok: false, progreso: 'Espera a que termine esta semana (domingo).' };
      const total = l => { let s = 0; for (let i = 0; i < 7; i++) s += porDia[dia(masDias(l, i))] || 0; return Math.round(s * 100) / 100; };
      const antes = masDias(ultimoLunes, -7);
      if (dia(antes) < conDatosDesde) return { ok: false, progreso: 'Faltan datos de la semana anterior.' };
      const a = total(ultimoLunes), b = total(antes);
      return a < b ? { ok: true, progreso: a.toFixed(2) + ' € < ' + b.toFixed(2) + ' €' }
        : { ok: false, progreso: 'Semana pasada: ' + a.toFixed(2) + ' € · la anterior: ' + b.toFixed(2) + ' €. ¡Inténtalo esta semana!' };
    }
    return { ok: true, progreso: '' };
  }

  root.Cronicas = { AVENTURAS, pintar, evaluar, dia, lunes, masDias };
})(typeof window !== 'undefined' ? window : globalThis);
