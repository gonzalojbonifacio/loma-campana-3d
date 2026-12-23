// Motor de cálculo del pozo. Funciones puras: entra un diseño, sale un resultado.
// No toca la pantalla ni el 3D, así se puede probar solo (ver pruebas.html).
// Profundidades en metros. Presiones en psi y diámetros en pulgadas, como se usa en el campo.

const Calc = (() => {
  const PIE = 0.3048, PULG = 0.0254, BBL = 0.158987, LB = 0.453592, G = 9.80665;
  const PSI_PIE_AGUA = 0.4335;           // gradiente del agua dulce (1 g/cm³), psi por pie
  const pies = m => m / PIE;
  const psiDe = (gcc, m) => gcc * PSI_PIE_AGUA * pies(m); // presión de una columna de fluido

  // ---------- Diseño por defecto (lo que se puede mover desde la página) ----------
  const BASE = {
    nivel: 'cocina',     // nivel donde navega la rama horizontal: 'cocina' u 'organico'
    base: 3060,          // profundidad de la base de Vaca Muerta, m
    lateral: 2500,       // largo de la rama horizontal, m
    pozos: 4,            // pozos por locación
    separacion: 300,     // distancia entre ramas en el reservorio, m
    gradPoral: 0.87,     // gradiente de presión poral en Vaca Muerta, psi/pie
    gradFrac: 0.98,      // gradiente de fractura en Vaca Muerta, psi/pie
    libraje: 23,         // peso del casing de producción 5 1/2", lb/pie
    etapa: 60,           // largo de cada etapa de fractura, m
    clusters: 8,         // grupos de punzados por etapa
    arena: 250,          // toneladas por etapa
    agua: 1500,          // m³ por etapa
    caudal: 80,          // caudal de bombeo, barriles por minuto
    reduccion: 75,       // reducción de fricción lograda con el aditivo, %
    modo: 'zipper',      // 'zipper' (un pozo por vez) o 'simul' (dos a la vez)
    qiMetro: 0.48,       // caudal inicial por metro de rama, bbl/d
    caida: 65,           // caída del primer año, %
    precio: 65,          // precio del barril, USD
  };

  // ---------- Columna de rocas: techo de cada unidad con base = 3060 m ----------
  // El orden es el publicado; los techos son supuestos salvo el espesor de Vaca Muerta.
  const COLUMNA = [
    { id: 'neuquen',    nombre: 'Grupo Neuquén',      techo: 0,    poral: [1.00, 1.00], frac: [1.70, 1.78] },
    { id: 'rayoso',     nombre: 'Grupo Rayoso',       techo: 750,  poral: [1.00, 1.03], frac: [1.78, 1.80] },
    { id: 'centenario', nombre: 'Fm. Centenario',     techo: 1150, poral: [1.03, 1.10], frac: [1.80, 1.86] },
    { id: 'mulichinco', nombre: 'Fm. Mulichinco',     techo: 2050, poral: [1.12, 1.20], frac: [1.86, 1.92] },
    { id: 'quintuco',   nombre: 'Fm. Quintuco',       techo: 2250, poral: [1.30, 1.66], frac: [1.95, 2.18] },
    { id: 'vacamuerta', nombre: 'Fm. Vaca Muerta',    techo: 2830, poral: null,         frac: null },
    { id: 'catriel',    nombre: 'Fm. Catriel',        techo: 3060, poral: [1.60, 1.60], frac: [2.10, 2.10] },
  ];
  const NIVELES = {
    cocina:   { nombre: 'Cocina',   sobreBase: 18, espesor: 35, porosidad: 0.12, cot: '6 a 8 %' },
    organico: { nombre: 'Orgánico', sobreBase: 58, espesor: 23, porosidad: 0.10, cot: 'más de 3 %' },
  };

  function columna(d) {
    const corr = d.base - 3060;            // si el reservorio está más hondo, se estira Centenario
    return COLUMNA.map((c, i) => {
      const techo = c.techo <= 1150 ? c.techo : c.techo + corr;
      const sig = COLUMNA[i + 1];
      const base = sig ? (sig.techo <= 1150 ? sig.techo : sig.techo + corr) : d.base + 240;
      return { ...c, techo, base };
    });
  }

  // ---------- Trayectoria: vertical, curva de radio constante, horizontal ----------
  function trayectoria(d) {
    const tvd = d.base - NIVELES[d.nivel].sobreBase;
    const dls = 10;                        // grados cada 30 m
    const radio = 30 * 180 / (Math.PI * dls);
    const kop = tvd - radio;               // punto donde empieza la curva
    const arco = radio * Math.PI / 2;
    const aterrizaje = kop + arco;         // profundidad medida al llegar a la horizontal
    return { tvd, dls, radio, kop, arco, aterrizaje, md: aterrizaje + d.lateral };
  }

  // ---------- Ventana de lodo ----------
  function gradientes(d, prof) {
    const cs = columna(d);
    const c = cs.find(x => prof <= x.base) || cs[cs.length - 1];
    if (c.id === 'vacamuerta') return { capa: c, poral: d.gradPoral / PSI_PIE_AGUA, frac: d.gradFrac / PSI_PIE_AGUA };
    const t = (prof - c.techo) / (c.base - c.techo);
    return { capa: c, poral: c.poral[0] + t * (c.poral[1] - c.poral[0]), frac: c.frac[0] + t * (c.frac[1] - c.frac[0]) };
  }
  function ventana(d) {
    const t = trayectoria(d), zInter = zapatas(d).inter, zGuia = zapatas(d).guia;
    const tramos = [
      { id: 'guia',  desde: 0,      hasta: zGuia,  margen: 0.08 },
      { id: 'inter', desde: zGuia,  hasta: zInter, margen: 0.05 },
      { id: 'prod',  desde: zInter, hasta: t.tvd,  margen: 0.05 },
    ].map(tr => {
      let poral = 0, frac = 9;
      for (let i = 0; i <= 60; i++) {
        const g = gradientes(d, tr.desde + (tr.hasta - tr.desde) * i / 60);
        poral = Math.max(poral, g.poral); frac = Math.min(frac, g.frac);
      }
      const lodo = Math.ceil((poral + tr.margen) * 100) / 100;
      const circulando = lodo + (tr.id === 'prod' ? 0.06 : 0.03); // densidad equivalente al circular
      return { ...tr, poral, frac, lodo, circulando, holgura: frac - circulando };
    });
    const perfil = [];
    for (let z = 0; z <= d.base + 120; z += 30) perfil.push({ z, ...gradientes(d, z) });
    return { tramos, perfil };
  }

  // ---------- Cañerías ----------
  const zapatas = d => ({ conductor: 30, guia: 450, inter: d.base - 360 });

  // Colapso según API 5C3 (cuatro regímenes). Y en psi, D y t en pulgadas.
  function colapsoAPI(Y, D, t) {
    const x = D / t;
    const A = 2.8762 + 0.10679e-5 * Y + 0.21301e-10 * Y ** 2 - 0.53132e-16 * Y ** 3;
    const B = 0.026233 + 0.50609e-6 * Y;
    const C = -465.93 + 0.030867 * Y - 0.10483e-7 * Y ** 2 + 0.36989e-13 * Y ** 3;
    const r = B / A, k = 3 * r / (2 + r);
    const F = 46.95e6 * k ** 3 / (Y * (k - r) * (1 - k) ** 2);
    const g = F * r;
    const lim1 = (Math.sqrt((A - 2) ** 2 + 8 * (B + C / Y)) + (A - 2)) / (2 * (B + C / Y));
    const lim2 = Y * (A - F) / (C + Y * (B - g));
    const lim3 = (2 + r) / (3 * r);
    if (x <= lim1) return { psi: 2 * Y * (x - 1) / x ** 2, regimen: 'fluencia' };
    if (x <= lim2) return { psi: Y * (A / x - B) - C, regimen: 'plástico' };
    if (x <= lim3) return { psi: Y * (F / x - g), regimen: 'transición' };
    return { psi: 46.95e6 / (x * (x - 1) ** 2), regimen: 'elástico' };
  }
  const estallidoAPI = (Y, D, t) => 0.875 * 2 * Y * t / D;                     // Barlow, 12,5 % de tolerancia
  const traccionAPI = (Y, D, t) => Math.PI / 4 * (D ** 2 - (D - 2 * t) ** 2) * Y; // libras

  const PARED_55 = { 20: 0.361, 23: 0.415, 26: 0.476 }; // espesor de pared del 5 1/2" según su peso
  function canerias(d) {
    const z = zapatas(d), t = trayectoria(d), v = ventana(d), f = fractura(d);
    const base = [
      { id: 'guia', nombre: 'Cañería guía', D: 13.375, t: 0.380, lb: 54.5, grado: 'K55', Y: 55000, pozo: 17.5, largo: z.guia, vertical: z.guia },
      { id: 'inter', nombre: 'Cañería intermedia', D: 9.625, t: 0.472, lb: 47, grado: 'P110', Y: 110000, pozo: 12.25, largo: z.inter, vertical: z.inter },
      { id: 'prod', nombre: 'Cañería de producción', D: 5.5, t: PARED_55[d.libraje], lb: d.libraje, grado: 'P110', Y: 110000, pozo: 8.5, largo: t.md, vertical: t.tvd },
    ];
    const lodo = Object.fromEntries(v.tramos.map(x => [x.id, x]));
    const poralFondo = d.gradPoral * pies(t.tvd);
    const cargas = {
      // Estallido: surgencia de gas (0,1 psi/pie) limitada por lo que aguanta la roca en el zapato
      guia: { est: Math.min(lodo.inter.poral * PSI_PIE_AGUA * pies(z.inter) - 0.1 * pies(z.inter), gradientes(d, z.guia).frac * PSI_PIE_AGUA * pies(z.guia) - 0.1 * pies(z.guia)),
              col: psiDe(lodo.guia.lodo, z.guia), casoE: 'surgencia de gas al perforar el tramo siguiente', casoC: 'cañería vacía, lodo afuera' },
      inter: { est: poralFondo - 0.1 * pies(t.tvd),
              col: psiDe(lodo.inter.lodo, z.inter * 0.4), casoE: 'surgencia de gas desde Vaca Muerta', casoC: 'nivel interno caído 40 % por pérdida de lodo' },
      prod: { est: f.presion, col: psiDe(lodo.prod.lodo, t.tvd), casoE: 'presión de fractura en superficie', casoC: 'cañería vacía, lodo afuera' },
    };
    return base.map(c => {
      const Rest = estallidoAPI(c.Y, c.D, c.t), col = colapsoAPI(c.Y, c.D, c.t), Rtr = traccionAPI(c.Y, c.D, c.t);
      const flot = 1 - lodo[c.id].lodo / 7.85;
      const tr = c.lb * pies(c.vertical) * flot + 100000;    // peso colgado en lodo + 100.000 lb de tiro extra
      const q = cargas[c.id];
      return {
        ...c, di: c.D - 2 * c.t, toneladas: c.lb * pies(c.largo) * LB / 1000,
        tramos: Math.ceil(c.largo / 12.2),
        estallido: { R: Rest, carga: q.est, fs: Rest / q.est, min: 1.1, caso: q.casoE },
        colapso: { R: col.psi, regimen: col.regimen, carga: q.col, fs: col.psi / q.col, min: 1.0, caso: q.casoC },
        traccion: { R: Rtr, carga: tr, fs: Rtr * 0.8 / tr, min: 1.6, caso: 'peso propio en lodo + 100.000 lb de tiro' },
      };
    });
  }

  // ---------- Lodo, recortes y cemento ----------
  const area = D => Math.PI / 4 * (D * PULG) ** 2;       // m², con D en pulgadas
  function volumenes(d) {
    const cs = canerias(d), z = zapatas(d), t = trayectoria(d);
    const desde = { guia: 0, inter: z.guia, prod: z.inter };
    const anterior = { guia: null, inter: cs[0], prod: cs[1] };
    const techoCemento = { guia: 0, inter: z.guia - 100, prod: z.inter - 300 };
    const exceso = { guia: 0.5, inter: 0.25, prod: 0.15 };
    return cs.map(c => {
      const hasta = c.id === 'prod' ? t.md : c.largo;
      const metros = hasta - desde[c.id];
      const hueco = area(c.pozo) * metros;
      const abierto = (area(c.pozo) - area(c.D)) * (hasta - Math.max(desde[c.id], techoCemento[c.id]));
      const entre = anterior[c.id] ? (area(anterior[c.id].di) - area(c.D)) * Math.max(0, desde[c.id] - techoCemento[c.id]) : 0;
      const cola = area(c.di) * 24;                      // cemento que queda entre collar y zapato
      const lechada = abierto * (1 + exceso[c.id]) + entre + cola;
      const interior = anterior[c.id] ? area(anterior[c.id].di) * desde[c.id] : 0;
      return {
        id: c.id, metros, hueco, recortes: hueco * 2.55, lodo: (hueco + interior) + 120, // 120 m³ en piletas
        lechada, cemento: lechada * 1.31, bolsas: Math.ceil(lechada * 1310 / 50), aguaCemento: lechada * 0.575,
        techo: techoCemento[c.id], desplazamiento: area(c.di) * (c.largo - 24),
      };
    });
  }

  // ---------- Tiempos de perforación ----------
  function tiempos(d) {
    const z = zapatas(d), t = trayectoria(d);
    const h = [
      { id: 'guia', txt: 'Perforar 17½"', h: z.guia / 45 },
      { id: 'guia', txt: 'Bajar 13⅜" y cementar', h: 6 + z.guia / 150 + 14 },
      { id: 'inter', txt: 'Montar y probar la BOP', h: 10 },
      { id: 'inter', txt: 'Perforar 12¼"', h: (z.inter - z.guia) / 26 },
      { id: 'inter', txt: 'Bajar 9⅝" y cementar', h: 14 + z.inter / 250 + 14 },
      { id: 'prod', txt: 'Perforar hasta la curva', h: 8 + (t.kop - z.inter) / 18 },
      { id: 'prod', txt: 'Construir la curva', h: t.arco / 12 },
      { id: 'prod', txt: 'Navegar la rama horizontal', h: d.lateral / 28 },
      { id: 'prod', txt: 'Bajar 5½" y cementar', h: 20 + t.md / 350 + 12 },
      { id: 'mover', txt: 'Caminar al pozo siguiente', h: 6 },
    ];
    const neto = h.reduce((s, x) => s + x.h, 0);
    const dias = neto * 1.15 / 24;                       // 15 % de tiempo perdido
    return { tareas: h, dias, metrosDia: t.md / dias, pad: dias * d.pozos };
  }

  // ---------- Fractura hidráulica ----------
  function fractura(d) {
    const t = trayectoria(d);
    const etapas = Math.max(1, Math.round(d.lateral / d.etapa));
    const di = 5.5 - 2 * PARED_55[d.libraje];
    const q = d.caudal * BBL / 60;                       // m³/s
    const vel = q / area(di);
    // Fricción del agua sola (Darcy con Swamee-Jain) y descuento por reductor de fricción
    const re = 1000 * vel * di * PULG / 0.001;
    const fr = 0.25 / Math.log10(4.6e-5 / (3.7 * di * PULG) + 5.74 / re ** 0.9) ** 2;
    const friccionAgua = fr * t.md / (di * PULG) * 1000 * vel ** 2 / 2 / 6894.76;
    const friccion = friccionAgua * (1 - d.reduccion / 100);
    const perf = d.clusters * 4;                         // 4 disparos por cluster
    const punzados = 0.2369 * 8.6 * d.caudal ** 2 / (0.8 ** 2 * 0.42 ** 4 * perf ** 2);
    const concentracion = d.arena * 1000 / d.agua;       // kg de arena por m³ de agua
    const densidad = (1000 + concentracion) / (1000 + concentracion / 2.65); // g/cm³ de la mezcla
    const roca = d.gradFrac * pies(t.tvd);
    const hidro = psiDe(1.0, t.tvd);                     // peor caso: solo agua, sin peso de arena
    const presion = roca - hidro + friccion + punzados;
    const hhp = presion * d.caudal / 40.8;
    const bombas = Math.ceil(hhp / (2500 * 0.6));        // bombas de 2500 HP usadas al 60 %
    const minutos = d.agua / (d.caudal * BBL) * (1 + concentracion / 2650);
    const ciclo = minutos + 30;                          // 30 min de cambio de pozo
    const porDia = 1440 * 0.8 / ciclo * (d.modo === 'simul' ? 2 : 1);
    // Geometría PKN con pérdida de fluido supuesta (80 % se filtra) y altura de 80 m
    const altura = 80, eficiencia = 0.2, E = 30e9, mu = 0.003;
    const vAla = d.agua / d.clusters / 2 * eficiencia, qAla = q / d.clusters / 2;
    let xf = 150, ancho = 0.002;
    for (let i = 0; i < 40; i++) {
      ancho = 3.27 * (mu * qAla * xf / E) ** 0.25;
      xf = vAla / (altura * 0.628 * ancho);
    }
    const total = etapas * d.pozos;
    return {
      etapas, total, di, vel, friccionAgua, friccion, perf, punzados, concentracion, densidad, roca, hidro, presion, hhp, bombas,
      minutos, porDia, dias: total / porDia * (1),
      altura, xf, ancho, arenaPozo: etapas * d.arena, aguaPozo: etapas * d.agua,
      arenaPad: total * d.arena, aguaPad: total * d.agua,
      camiones: Math.ceil(total * d.arena / 28), camionesDia: Math.ceil(porDia * d.arena / 28),
      piletas: d.agua / 80, tapones: (etapas - 1) * d.pozos, camisas: total * d.clusters,
    };
  }

  // ---------- Producción: Arps con cola exponencial ----------
  const ARPS_B = 1.1, CAIDA_FINAL = 0.10;
  function produccion(d) {
    const f = fractura(d);
    const intensidad = (d.arena / d.etapa) / (250 / 60);
    const interferencia = d.separacion >= 300 ? 1 : (d.separacion / 300) ** 0.5;
    const qi = d.qiMetro * d.lateral * intensidad ** 0.3 * interferencia;
    const b = ARPS_B, De = d.caida / 100;
    const Di = ((1 - De) ** -b - 1) / b;                 // nominal, por año
    const Df = -Math.log(1 - CAIDA_FINAL);
    const tc = Math.max(0, (Di / Df - 1) / (b * Di));    // cuando la caída anual llega a 10 %
    const qc = qi / (1 + b * Di * tc) ** (1 / b);
    const q = a => a <= tc ? qi / (1 + b * Di * a) ** (1 / b) : qc * Math.exp(-Df * (a - tc));
    const hip = a => qi * 365.25 / ((1 - b) * Di) * (1 - (1 + b * Di * a) ** (1 - 1 / b));
    const np = a => a <= tc ? hip(a) : hip(tc) + qc * 365.25 / Df * (1 - Math.exp(-Df * (a - tc)));
    const n = NIVELES[d.nivel];
    const ooip = d.lateral * d.separacion * 60 * n.porosidad * (1 - 0.30) / 1.5 / BBL; // 60 m drenados
    const eur = np(30);
    const serie = [];
    for (let m = 0; m <= 360; m++) serie.push({ m, q: q(m / 12), np: np(m / 12) });
    return { qi, q, np, eur, ooip, fr: eur / ooip, primerAnio: np(1), tc, serie, eurPorPie: eur / pies(d.lateral) * 1000, gor: 900, etapas: f.etapas };
  }

  // ---------- Plata (antes de impuesto a las ganancias) ----------
  function economia(d) {
    const ti = tiempos(d), f = fractura(d), c = canerias(d), v = volumenes(d), p = produccion(d);
    const acero = c.reduce((s, x) => s + x.toneladas, 0), cemento = v.reduce((s, x) => s + x.cemento, 0);
    const partidas = [
      { txt: 'Equipo de perforación y servicios', usd: 700000 + 95000 * ti.dias },
      { txt: 'Cañerías y cemento', usd: acero * 2400 + cemento * 450 },
      { txt: 'Arena puesta en el pozo', usd: f.arenaPozo * 145 },
      { txt: 'Agua y su manejo', usd: f.aguaPozo * 8 },
      { txt: 'Bombeo, punzado y tapones', usd: f.etapas * (55000 + 1.5 * f.hhp) },
      { txt: 'Instalaciones de superficie', usd: 1500000 },
    ];
    const capex = partidas.reduce((s, x) => s + x.usd, 0);
    const neto = (d.precio - 5) * 0.88 - 9;              // descuento comercial, 12 % de regalías, costo operativo
    let van = -capex, acum = -capex, repago = null;
    for (let m = 1; m <= 360; m++) {
      const flujo = (p.np(m / 12) - p.np((m - 1) / 12)) * neto;
      acum += flujo; van += flujo / 1.10 ** (m / 12);
      if (repago === null && acum >= 0) repago = m;
    }
    return { partidas, capex, neto, van, repago, porBarril: capex / p.eur, usdPie: capex / pies(d.lateral) };
  }

  function todo(d) {
    return { d, tray: trayectoria(d), zap: zapatas(d), col: columna(d), nivel: NIVELES[d.nivel], vent: ventana(d), can: canerias(d),
      vol: volumenes(d), tie: tiempos(d), fra: fractura(d), pro: produccion(d), eco: economia(d) };
  }
  return { BASE, NIVELES, trayectoria, ventana, gradientes, zapatas, columna, colapsoAPI, estallidoAPI, traccionAPI, canerias, volumenes, tiempos, fractura, produccion, economia, todo, pies, psiDe, PSI_PIE_AGUA };
})();
