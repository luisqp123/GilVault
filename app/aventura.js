// El aventurero: estado según los gastos del mes, atributos y botín mensual equipable.
// Todo se calcula en el teléfono; el inventario se guarda en el navegador (localStorage).
(function (root) {
  const ATRIBUTOS = ['STR', 'AGI', 'MP', 'DEF'];
  const RANURAS = { cabeza: 'Cabeza', cuerpo: 'Cuerpo', mano: 'Mano', accesorio: 'Accesorio' };

  // [nombre, ranura]. Los atributos se sortean al encontrarlo.
  const OBJETOS = [
    ['Gorro de lana del Atacama', 'cabeza'], ['Bandana del sendero', 'cabeza'], ['Lentes de glaciar', 'cabeza'],
    ['Sombrero de ala ancha', 'cabeza'], ['Linterna frontal', 'cabeza'], ['Capucha del peregrino', 'cabeza'],
    ['Casco de minero', 'cabeza'], ['Boina del contable', 'cabeza'], ['Diadema de cobre', 'cabeza'],
    ['Yelmo con cuernos de cartón', 'cabeza'], ['Gorro de dormir estrellado', 'cabeza'], ['Corona de ramas', 'cabeza'],
    ['Chaqueta impermeable', 'cuerpo'], ['Poncho de alpaca', 'cuerpo'], ['Camiseta técnica sudada', 'cuerpo'],
    ['Chaleco de mil bolsillos', 'cuerpo'], ['Forro polar de oferta', 'cuerpo'], ['Capa del mercader', 'cuerpo'],
    ['Cota de malla de anillas de lata', 'cuerpo'], ['Túnica del aprendiz', 'cuerpo'], ['Abrigo remendado', 'cuerpo'],
    ['Armadura de escamas de moneda', 'cuerpo'], ['Delantal del herrero', 'cuerpo'], ['Manto de la niebla', 'cuerpo'],
    ['Bastón de trekking gastado', 'mano'], ['Cámara analógica de 35 mm', 'mano'], ['Termo de café eterno', 'mano'],
    ['Mapa de las ofertas', 'mano'], ['Navaja multiusos', 'mano'], ['Cantimplora abollada', 'mano'],
    ['Farol de aceite', 'mano'], ['Calculadora de bolsillo', 'mano'], ['Escudo de tapa de olla', 'mano'],
    ['Pluma de ganso', 'mano'], ['Ábaco de viaje', 'mano'], ['Paraguas del destino', 'mano'],
    ['Brújula oxidada', 'accesorio'], ['Pulsera roja de la suerte', 'accesorio'], ['Llavero del refugio', 'accesorio'],
    ['Moneda de la fuente', 'accesorio'], ['Calcetines de repuesto', 'accesorio'], ['Cuaderno de cuentas', 'accesorio'],
    ['Anillo de hojalata', 'accesorio'], ['Reloj de arena de bolsillo', 'accesorio'], ['Amuleto del ahorro', 'accesorio'],
    ['Piedra del río', 'accesorio'], ['Cascabel del gato', 'accesorio'], ['Sello de lacre', 'accesorio'],
    ['Pluma de fénix (de paloma)', 'accesorio'], ['Dado de hueso', 'accesorio']
  ];

  // Armas que forja el herrero con pergaminos.
  const ARMAS = ['Espada del Presupuesto', 'Daga del Céntimo', 'Hacha del Ahorro', 'Arco de la Constancia',
    'Bastón del Interés Compuesto', 'Martillo del Recibo', 'Lanza de la Factura', 'Maza del Balance',
    'Estoque del Descuento', 'Tridente del Trimestre'];
  const EPITETOS = ['de la Niebla', 'del Sabio', 'Inquebrantable', 'del Viajero', 'de Cobre', 'de las Brasas', 'del Cofre'];

  const RAREZAS = {
    comun: { nombre: 'Común', color: '#c9c9d9' },
    raro: { nombre: 'Raro', color: '#5aa8ff' },
    epico: { nombre: 'Épico', color: '#c27bff' },
    maldito: { nombre: 'Maldito', color: '#ff6f6f' }
  };

  let aleatorio = Math.random;
  const ent = (a, b) => a + Math.floor(aleatorio() * (b - a + 1));
  const azar = a => a[Math.floor(aleatorio() * a.length)];
  // Generador con semilla: el bazar muestra los mismos objetos toda la semana.
  function semilla(texto) { let h = 2166136261; for (const c of String(texto)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
  function conSemilla(texto, f) { const antes = aleatorio; aleatorio = semilla(texto); try { return f(); } finally { aleatorio = antes; } }
  const limitar = (n, a = 0, b = 99) => Math.max(a, Math.min(b, Math.round(n)));

  // La energía del mes anterior mejora (o empeora) la suerte del botín.
  function sortearRareza(energia) {
    const e = energia == null ? 50 : energia;
    const pesos = { comun: 50, raro: 28, epico: 10, maldito: 12 };
    if (e >= 75) { pesos.comun -= 15; pesos.raro += 7; pesos.epico += 8; pesos.maldito -= 6; }
    else if (e < 25) { pesos.epico -= 5; pesos.maldito += 13; pesos.comun -= 8; }
    let tirada = aleatorio() * Object.values(pesos).reduce((a, b) => a + b, 0);
    for (const [k, v] of Object.entries(pesos)) { if ((tirada -= v) <= 0) return k; }
    return 'comun';
  }

  function generarObjeto(mes, energia) {
    const [nombre, ranura] = azar(OBJETOS);
    const rareza = sortearRareza(energia);
    const [a, b] = ATRIBUTOS.slice().sort(() => aleatorio() - 0.5);
    const mods = {};
    if (rareza === 'comun') mods[a] = ent(2, 4);
    if (rareza === 'raro') { mods[a] = ent(4, 6); mods[b] = ent(1, 3); }
    if (rareza === 'epico') { mods[a] = ent(6, 9); mods[b] = ent(3, 5); }
    if (rareza === 'maldito') { mods[a] = ent(4, 7); mods[b] = -ent(4, 8); }
    return {
      id: mes + '-' + aleatorio().toString(36).slice(2, 7),
      nombre: rareza === 'maldito' ? nombre + ' (maldito)' : nombre,
      ranura, rareza, mods, mes
    };
  }

  function modsPara(rareza) {
    const [a, b] = ATRIBUTOS.slice().sort(() => aleatorio() - 0.5), mods = {};
    if (rareza === 'comun') mods[a] = ent(2, 4);
    if (rareza === 'raro') { mods[a] = ent(4, 6); mods[b] = ent(1, 3); }
    if (rareza === 'epico') { mods[a] = ent(6, 9); mods[b] = ent(3, 5); }
    if (rareza === 'maldito') { mods[a] = ent(4, 7); mods[b] = -ent(4, 8); }
    return mods;
  }

  // Objeto fijo de una aventura (nombre, ranura, rareza y atributos definidos en la historia).
  function objetoFijo(def, origen) {
    return { id: origen + '-' + Math.random().toString(36).slice(2, 7), nombre: def.nombre, ranura: def.ranura, rareza: def.rareza, mods: Object.assign({}, def.mods), mes: origen };
  }

  // Bazar de la semana: 4 objetos y su precio en gil (iguales toda la semana).
  const PRECIOS = { comun: 25, raro: 50, epico: 100, maldito: 15 };
  function bazar(semana, energia) {
    return conSemilla('bazar-' + semana, () => Array.from({ length: 4 }, (_, i) => {
      const o = generarObjeto('bazar-' + semana, energia);
      o.id = 'bazar-' + semana + '-' + i;
      return { objeto: o, precio: PRECIOS[o.rareza] };
    }));
  }

  // Herrero: funde un objeto y forja un arma de una rareza mejor.
  const FORJA = { pergaminos: 2, gil: 30 };
  function forjar(fundido) {
    const sube = { comun: 'raro', raro: 'epico', epico: 'epico', maldito: 'raro' };
    const rareza = sube[fundido.rareza] || 'raro';
    const mods = modsPara(rareza);
    if (fundido.rareza === 'epico') Object.keys(mods).forEach(k => { mods[k] += 2; });     // épico sobre épico: más fuerte
    return { id: 'forja-' + Math.random().toString(36).slice(2, 8), nombre: azar(ARMAS) + ' ' + azar(EPITETOS), ranura: 'mano', rareza, mods, mes: 'forja', forjada: true };
  }

  // Estado del mes en curso a partir de los datos de la app.
  function calcularEstado(datos, hoy) {
    const r = datos.resumen, pres = datos.presupuestos || {};
    const [a, m] = r.mes.split('-').map(Number);
    const diasMes = new Date(a, m, 0).getDate();
    const esActual = hoy.getFullYear() === a && hoy.getMonth() + 1 === m;
    const dias = esActual ? hoy.getDate() : diasMes;
    const limite = Object.values(pres).reduce((s, v) => s + v, 0);

    // Energía: ritmo de gasto frente al ritmo "ideal" del presupuesto.
    let energia;
    if (limite > 0) {
      const ritmo = (r.total / limite) / (dias / diasMes);
      // ritmo 0,6 → 100 · 1,0 (justo al ritmo) → 64 · 1,25 → 41 · 1,6 o más → ~10
      energia = limitar(100 - (ritmo - 0.6) * 90, 0, 100);
    } else {
      energia = r.variacion == null ? 60 : limitar(60 - r.variacion / 2, 0, 100);
    }
    const estado = energia >= 75 ? 'energia' : energia >= 50 ? 'normal' : energia >= 25 ? 'cansado' : 'agotado';

    // Atributos base (0–99).
    const conPres = r.categorias.filter(c => c.presupuesto > 0);
    const STR = conPres.length ? limitar(conPres.filter(c => c.total <= c.presupuesto).length / conPres.length * 99) : 60;
    const diasConGasto = new Set(datos.movimientos.map(x => x.fecha.slice(0, 10))).size;
    const AGI = limitar((1 - diasConGasto / Math.max(1, dias)) * 99 + 20);
    const MP = limite > 0 ? limitar((limite - r.total) / limite * 99) : 50;
    const DEF = r.variacion == null ? 50 : limitar(50 - r.variacion);
    const nivel = Math.max(1, (datos.meses || []).length);
    return { energia, estado, base: { STR, AGI, MP, DEF }, nivel };
  }

  // Suma los modificadores del equipo puesto.
  function aplicarEquipo(base, inv) {
    const bonus = { STR: 0, AGI: 0, MP: 0, DEF: 0 };
    Object.values(inv.equipo || {}).forEach(id => {
      const o = inv.objetos.find(x => x.id === id);
      if (o) Object.entries(o.mods).forEach(([k, v]) => { bonus[k] += v; });
    });
    const total = {};
    ATRIBUTOS.forEach(k => { total[k] = limitar(base[k] + bonus[k]); });
    return { total, bonus };
  }

  const TEXTO_ESTADO = {
    energia: ['¡Lleno de energía!', 'Tus gastos van por debajo del ritmo del presupuesto.'],
    normal: ['En forma', 'Gastas más o menos al ritmo previsto.'],
    cansado: ['Cansado', 'Vas algo por encima del ritmo del presupuesto.'],
    agotado: ['Agotado', 'Tu bolsa pesa: gastas mucho más rápido de lo previsto.']
  };

  const AYUDA = {
    STR: 'Fuerza de voluntad: categorías que siguen dentro de su presupuesto.',
    AGI: 'Agilidad: días del mes en que no gastaste nada.',
    MP: 'Maná: presupuesto total que aún te queda.',
    DEF: 'Defensa: gastas menos que el mes anterior.'
  };

  root.Aventura = { ATRIBUTOS, RANURAS, RAREZAS, OBJETOS, ARMAS, PRECIOS, FORJA, generarObjeto, objetoFijo, bazar, forjar, calcularEstado, aplicarEquipo, TEXTO_ESTADO, AYUDA };
})(window);
