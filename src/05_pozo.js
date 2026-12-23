// Mundo "Pozo por dentro": corte del pozo con los diámetros a escala real entre sí (1 unidad = 1 pulgada).
// Las longitudes están comprimidas: 5.600 m entran en unas 340 unidades.

const SP = { cond: 10, guia: 48, inter: 118, kop: 150, aterriza: 216, fin: 336, R: 42 };
function caminoPozo(s) {
  const { kop, R } = SP, L = R * Math.PI / 2;
  if (s <= kop) return { p: V(0, -s, 0), n: V(1, 0, 0), a: 0 };
  if (s <= kop + L) { const a = (s - kop) / R; return { p: V(R * (1 - Math.cos(a)), -kop - R * Math.sin(a), 0), n: V(Math.cos(a), Math.sin(a), 0), a }; }
  return { p: V(R + s - kop - L, -kop - R, 0), n: V(0, 1, 0), a: Math.PI / 2 };
}
function escalaPozo(c) { // profundidad medida real -> posición en el dibujo
  const t = c.tray, k = [[0, 0], [30, SP.cond], [c.zap.guia, SP.guia], [c.zap.inter, SP.inter], [t.kop, SP.kop], [t.aterrizaje, SP.aterriza], [t.md, SP.fin]];
  const inter = (x, a, b) => { for (let i = 0; i < k.length - 1; i++) if (x <= k[i + 1][a] || i === k.length - 2) return mezclar(k[i][b], k[i + 1][b], (x - k[i][a]) / (k[i + 1][a] - k[i][a])); };
  return { aS: md => inter(md, 0, 1), aMD: s => inter(s, 1, 0) };
}
// Qué hay adentro del pozo en cada paso, con avance p entre 0 y 1
function estadoPozo(paso, p) {
  const o = { hoyo: 0, bit: null, cond: 0, guia: 0, inter: 0, prod: 0, cGuia: null, cInter: null, cProd: null, lechada: null, tubing: false, radio: 8.75 };
  const orden = ORDEN_PASOS.indexOf(paso), ya = id => orden > ORDEN_PASOS.indexOf(id);
  if (ya('obra') || (paso === 'obra' && p > 0.7)) { o.cond = SP.cond; o.hoyo = SP.cond; }
  const correr = (id, desde, hasta, techo, pf, q) => { // perforar, sacar, entubar, cementar
    const [a, b, c2, d2] = pf, sig = { guia: 'cGuia', inter: 'cInter', prod: 'cProd' }[id];
    if (q < a) { o.hoyo = mezclar(desde, hasta, q / a); o.bit = o.hoyo; } else { o.hoyo = hasta; if (q < b) o.bit = hasta * (1 - tramo(q, a, b)); else o[id] = hasta * tramo(q, b, c2); }
    if (q >= c2) { const l = tramo(q, c2, d2); if (l < 1) o.lechada = { id, a: 0, b: hasta * l }; else { o[sig] = mezclar(hasta, techo, tramo(q, d2, 1)); o.lechada = { id, a: hasta * tramo(q, d2, 1) * 0.985, b: hasta }; } if (q >= 0.999) o.lechada = null; }
  };
  if (ya('guia')) { o.guia = o.hoyo = SP.guia; o.cGuia = 0; } else if (paso === 'guia') correr('guia', SP.cond, SP.guia, 0, [0.42, 0.5, 0.7, 0.85], p);
  if (ya('intermedia')) { o.inter = o.hoyo = SP.inter; o.cInter = SP.guia - 10; } else if (paso === 'intermedia') { o.radio = 6.125; correr('inter', SP.guia, SP.inter, SP.guia - 10, [0.45, 0.53, 0.72, 0.86], p); }
  if (ya('intermedia')) o.radio = 4.25;
  if (paso === 'curva') { o.hoyo = o.bit = p < 0.2 ? mezclar(SP.inter, SP.kop, p / 0.2) : p < 0.5 ? mezclar(SP.kop, SP.aterriza, (p - 0.2) / 0.3) : mezclar(SP.aterriza, SP.fin, (p - 0.5) / 0.5); }
  if (ya('curva')) o.hoyo = SP.fin;
  if (paso === 'entubado') correr('prod', SP.inter, SP.fin, SP.inter - 10, [0, 0.12, 0.6, 0.8], p);
  if (ya('entubado')) { o.prod = SP.fin; o.cProd = SP.inter - 10; }
  if (['produccion', 'planta', 'vida'].includes(paso)) o.tubing = true;
  return o;
}

function crearPozo() {
  const w = new Mundo('pozo', 'Pozo por dentro'), E = w.escena;
  E.background = new THREE.Color(0x2b3133); E.add(new THREE.HemisphereLight(0xffffff, 0x6a6058, 1.5)); const sol = new THREE.DirectionalLight(0xfff2dd, 2.3); sol.position.set(-60, 80, 140); E.add(sol);
  const seguidor = new THREE.PointLight(0xffe2b8, 900, 90, 1.6); E.add(seguidor);
  const Rm = {}; for (const id of Object.keys(ROCAS)) Rm[id] = new THREE.MeshStandardMaterial({ map: textura(rocaLienzo(id)), roughness: 1, side: THREE.DoubleSide });
  const mLodo = new THREE.MeshStandardMaterial({ color: 0x8a6a42, transparent: true, opacity: 0.55, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false }), mCem = new THREE.MeshStandardMaterial({ color: 0xc4c5c0, roughness: 0.95, side: THREE.DoubleSide }), mLech = new THREE.MeshStandardMaterial({ color: 0xa6a8a2, roughness: 0.6, side: THREE.DoubleSide });
  let raiz = null, S = null, est = null;
  const HOYOS = [[0, SP.cond, 13], [SP.cond, SP.guia, 8.75], [SP.guia, SP.inter, 6.125], [SP.inter, SP.fin, 4.25]];

  w.rehacer = c => {
    if (raiz) { E.remove(raiz); raiz.traverse(o => o.geometry?.dispose()); }
    raiz = grupo(); E.add(raiz); w.etiquetas.length = 0; const esc = escalaPozo(c), t = c.tray; S = { c, esc, roca: [] };
    // roca: por capa y por tramo de pozo, en versión "perforada" y "maciza"
    const lim = c.col.filter(x => x.id !== 'catriel').map((x, i, a) => ({ id: x.id, a: esc.aS(x.techo), b: i === a.length - 1 ? SP.fin + 14 : esc.aS(x.base) }));
    for (const cp of lim) for (const [h0, h1, r] of [...HOYOS, [SP.fin, SP.fin + 14, 4.25]]) {
      const a = Math.max(cp.a, h0), b = Math.min(cp.b, h1); if (b - a < 0.05) continue;
      const g = grupo('roca-' + cp.id), hu = cañoPlano(caminoPozo, a, b, r, 24, Rm[cp.id], { arco: 30, escalaUV: 34 }), ma = cañoPlano(caminoPozo, a, b, 0, 24, Rm[cp.id], { arco: 30, escalaUV: 34 }); g.add(hu, ma); raiz.add(g); S.roca.push({ a, b, hu, ma });
    }
    const pieza = (f, ...a) => { const g = grupo(f), m = cañoPlano(caminoPozo, ...a); g.add(m); raiz.add(g); return m; };
    S.cond = pieza('conductor', 0, SP.cond, 9.5, 10, M_CAN.conductor); S.guia = pieza('guia', 0, SP.guia, 6.31, 6.69, M_CAN.guia); S.inter = pieza('inter', 0, SP.inter, 4.34, 4.81, M_CAN.inter); S.prod = pieza('prod', 0, SP.fin, 2.335, 2.75, M_CAN.prod);
    S.cCond = pieza('cemento', 0, SP.cond, 10, 13, mCem);
    S.cem = { guia: [pieza('cemento', 0, SP.cond, 6.69, 9.5, mCem), pieza('cemento', SP.cond, SP.guia, 6.69, 8.75, mCem)], inter: [pieza('cemento', SP.guia - 10, SP.guia, 4.81, 6.31, mCem), pieza('cemento', SP.guia, SP.inter, 4.81, 6.125, mCem)], prod: [pieza('cemento', SP.inter - 10, SP.inter, 2.75, 4.34, mCem), pieza('cemento', SP.inter, SP.fin, 2.75, 4.25, mCem)] };
    S.lech = { guia: pieza('cemento', 0, SP.guia, 0, 6.3, mLech), inter: pieza('cemento', 0, SP.inter, 0, 4.33, mLech), prod: pieza('cemento', 0, SP.fin, 0, 2.33, mLech) };
    S.lodo = { guia: [pieza('lodo', 0, SP.cond, 2.3, 9.5, mLodo), pieza('lodo', SP.cond, SP.guia, 2.3, 8.75, mLodo)], inter: [pieza('lodo', 0, SP.guia, 2.3, 6.3, mLodo), pieza('lodo', SP.guia, SP.inter, 2.3, 6.125, mLodo)], prod: [pieza('lodo', 0, SP.inter, 2.3, 4.33, mLodo), pieza('lodo', SP.inter, SP.fin, 2.3, 4.25, mLodo)] };
    S.barras = pieza('sarta', 0, SP.fin, 0, 2.2, M.aceroOsc, { cortado: false, arco: 20 });
    // Uniones de la sarta, centralizadores y zapatos
    const inst = (geo, m, n, f) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; const g = grupo(f); g.add(o); raiz.add(g); return o; };
    S.uniones = inst(new THREE.CylinderGeometry(2.75, 2.75, 1.1, 18), M.acero, 60, 'sarta');
    const cen = {}; for (const [k, r, R] of [['guia', 6.75, 8.6], ['inter', 4.85, 6.05], ['prod', 2.8, 4.18]]) { const geos = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const cu = new THREE.CatmullRomCurve3([V(Math.cos(a) * r, -1.3, Math.sin(a) * r), V(Math.cos(a) * R, 0, Math.sin(a) * R), V(Math.cos(a) * r, 1.3, Math.sin(a) * r)]); geos.push(new THREE.TubeGeometry(cu, 8, 0.13, 5)); } for (const y of [-1.3, 1.3]) geos.push(new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.35, 24, 1, true).translate(0, y, 0)); cen[k] = inst(mergeGeometries(geos), mat(0xd9b23c, { metalness: 0.4, side: THREE.DoubleSide }), 40, 'centralizador'); } S.cen = cen;
    S.zap = {}; for (const [k, r] of [['guia', 6.69], ['inter', 4.81], ['prod', 2.75]]) { const g = grupo('zapato'); cil(g, r * 0.45, r * 0.75, M.cemento, 0, -r * 0.75, 0, r, 24); cil(g, r * 1.02, 0.7, M.aceroOsc, 0, 0, 0, r * 1.02, 24); soldar(g, false); raiz.add(g); S.zap[k] = g; }
    // Herramienta de fondo: trépano + motor + medición. Cada parte se orienta sola para doblar en la curva
    S.bha = {}; for (const [k, R] of [['guia', 8.7], ['inter', 6.1], ['prod', 4.22]]) {
      const tr = grupo('trepano'), m = modeloTrepano(); m.scale.setScalar(R); m.rotation.x = Math.PI; tr.add(m); soldar(tr, false);
      const mo = grupo('motor'); cil(mo, 2.7, 9, M.aceroOsc, 0, -4.5, 0); cil(mo, 3.0, 1.4, M.bronce, 0, -4.6, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; caja(mo, 0.9, 2.4, R - 2.4, M.acero, Math.sin(a) * (R + 2.4) / 2, 1.6, Math.cos(a) * (R + 2.4) / 2, a); } soldar(mo, false);
      const me = grupo('mwd'); cil(me, 2.7, 9, M.azul, 0, -4.5, 0); for (const q of [-2.6, 0.4, 3]) cil(me, 2.76, 0.45, M.blanco, 0, q, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; caja(me, 0.8, 2, R - 2.5, M.acero, Math.sin(a) * (R + 2.4) / 2, 2.0, Math.cos(a) * (R + 2.4) / 2, a); } soldar(me, false);
      raiz.add(tr, mo, me); S.bha[k] = [[tr, 0], [mo, 7], [me, 17.5]];
    }
    // Producción: tubing con mandriles de gas lift y packer
    S.tub = grupo(); const tb = grupo('tubing'); tb.add(cañoPlano(caminoPozo, 0, 146, 0, 1.44, M.acero, { cortado: false, arco: 18 })); S.tub.add(tb); const gl = grupo('gaslift'); for (const s of [22, 44, 64, 82, 98, 112, 126]) { cil(gl, 1.75, 4.4, M.verde, 0, -s - 2.2, 0); caja(gl, 0.7, 2.6, 0.7, M.amarillo, -1.7, -s - 1.3, 0.4); } soldar(gl, false); S.tub.add(gl); const pk = grupo('packer'); cil(pk, 2.3, 3.4, M.goma, 0, -145, 0); cil(pk, 2.0, 5.4, M.acero, 0, -146, 0); soldar(pk, false); S.tub.add(pk); raiz.add(S.tub);
    const N = 620, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); S.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.75, vertexColors: true })); S.pts.frustumCulled = false; raiz.add(S.pts);
    S.sem = [...Array(N)].map((_, i) => [hash2(i, 7), Math.PI / 2 + hash2(i, 8) * Math.PI, hash2(i, 9)]);
    const colS = Object.fromEntries(Object.keys(ROCAS).map(k => [k, new THREE.Color(ROCAS[k].base).multiplyScalar(k === 'vacamuerta' ? 1.6 : 1.1)])); S.colorRoca = s => { const l = lim.find(x => s <= x.b) || lim[lim.length - 1]; return colS[l.id]; };
    const suelo = grupo('antepozo'); for (const x of [-18, 18]) caja(suelo, 14, 1.5, 26, M.calcareo, x, 0, -13); caja(suelo, 22, 1.5, 12, M.calcareo, 0, 0, -20); cil(suelo, 7.4, 2.2, M.rojo, 0, 1.0, -0.2, 7.4, 28); soldar(suelo, false); raiz.add(suelo); S.suelo = suelo;

    const nf = x => Math.round(x).toLocaleString('es-AR'), C = c.can, L = (...a) => w.rotulo(...a), v = (s, k, z = 1) => { const q = caminoPozo(s); return q.p.clone().addScaledVector(q.n, k).add(V(0, 0, z)); };
    for (const l of lim) { const m = (l.a + Math.min(l.b, SP.kop)) / 2; L(c.col.find(x => x.id === l.id).nombre, v(m, -16), 'roca-' + l.id, null, 2); }
    L(`Conductor 20", hasta 30 m`, v(5, 11.5), 'conductor', e => e.pz.cond, 1);
    L(`Guía 13⅜", ${C[0].grado}, ${C[0].lb.toLocaleString('es-AR')} lb/pie, zapato a ${nf(c.zap.guia)} m`, v(38, 9), 'guia', e => e.pz.guia >= SP.guia, 3);
    L(`Intermedia 9⅝", ${C[1].grado}, ${C[1].lb} lb/pie, zapato a ${nf(c.zap.inter)} m`, v(108, 7), 'inter', e => e.pz.inter >= SP.inter, 3);
    L(`Producción 5½", ${C[2].grado}, ${C[2].lb} lb/pie, hasta ${nf(t.md)} m`, v(270, -9), 'prod', e => e.pz.prod >= SP.fin, 3);
    L('Cemento', v(80, 5.6), 'cemento', e => e.pz.cInter !== null && e.pz.cInter < 70, 2); L('Cemento', v(240, 3.6), 'cemento', e => e.pz.cProd !== null && e.pz.cProd < 230, 2);
    L(() => est.pz.radio > 8 ? 'Trépano de 17½"' : est.pz.radio > 6 ? 'Trépano de 12¼"' : 'Trépano PDC de 8½"', () => v(est.pz.bit, -5), 'trepano', e => e.pz.bit > 14, 4);
    L('Motor de fondo', () => v(est.pz.bit - 7, 5.2), 'motor', e => e.pz.bit > 24, 3); L('Sensores (MWD)', () => v(est.pz.bit - 17.5, 5.2), 'mwd', e => e.pz.bit > 36, 3);
    L('El lodo vuelve por afuera con los recortes', () => v(est.pz.bit * 0.62, -7.5), 'lodo', e => e.pz.bit > 34, 2);
    L('Tubing 2⅞"', v(30, 2.6, 2), 'tubing', e => e.pz.tubing, 3); L('Mandril de gas lift', v(64, 3, 2), 'gaslift', e => e.pz.tubing, 3); L('Packer', v(143, 4, 2), 'packer', e => e.pz.tubing, 3); L('Zapato flotador', () => v(est.pz[est.pz.act], -7), 'zapato', e => e.pz.act && e.pz[e.pz.act] > 6, 2);
    w.vistas = { entero: [[60, -60, 330], [84, -96, 0]], arriba: [[-20, 10, 74], [2, -26, 0]], medio: [[-24, -70, 96], [2, -84, 0]], curva: [[36, -140, 120], [28, -176, 0]], horizontal: [[150, -160, 95], [160, -192, 0]], macro: [[10, -36, 34], [2, -44, 0]] };
  };
  const O = new THREE.Object3D(), abajo = V(0, 1, 0), dir = V();
  const orientar = (o, s) => { const q = caminoPozo(s); dir.set(q.n.y, -q.n.x, 0); o.position.copy(q.p); o.quaternion.setFromUnitVectors(abajo, dir.clone().negate()); };
  w.aplicar = e => {
    est = e; const z = e.pz; z.act = z.lechada ? z.lechada.id : z.prod && z.prod < SP.fin ? 'prod' : z.inter && z.inter < SP.inter ? 'inter' : z.guia && z.guia < SP.guia ? 'guia' : null;
    for (const r of S.roca) { mostrar(r.hu, r.a, Math.min(r.b, z.hoyo)); mostrar(r.ma, Math.max(r.a, z.hoyo), r.b); if (r.a >= z.hoyo) { r.hu.visible = false; } if (r.b <= z.hoyo) r.ma.visible = false; }
    mostrar(S.cond, 0, z.cond); S.cCond.visible = z.cond > 0; mostrar(S.guia, 0, z.guia); mostrar(S.inter, 0, z.inter); mostrar(S.prod, 0, z.prod);
    for (const [k, t, zf] of [['guia', z.cGuia, SP.guia], ['inter', z.cInter, SP.inter], ['prod', z.cProd, SP.fin]]) S.cem[k].forEach(m => { const { s0, s1 } = m.userData.barrido; if (t === null || t >= s1) m.visible = false; else mostrar(m, Math.max(s0, t), Math.min(s1, zf)); });
    for (const k of ['guia', 'inter', 'prod']) { const l = z.lechada; if (l && l.id === k) mostrar(S.lech[k], l.a, l.b); else S.lech[k].visible = false; }
    const sec = z.radio > 8 ? 'guia' : z.radio > 6 ? 'inter' : 'prod', perf = z.bit !== null && z.bit > 0.5;
    for (const k of ['guia', 'inter', 'prod']) S.lodo[k].forEach(m => { const { s0, s1 } = m.userData.barrido; if (!perf || k !== sec || z.hoyo <= s0) m.visible = false; else mostrar(m, s0, Math.min(s1, z.hoyo)); });
    if (perf) mostrar(S.barras, 0, Math.max(0.5, z.bit - 21)); else S.barras.visible = false;
    let n = 0; if (perf) for (let s = (z.bit % 7); s < z.bit - 22; s += 7) { orientar(O, s); O.updateMatrix(); S.uniones.setMatrixAt(n++, O.matrix); } S.uniones.count = Math.min(n, 60); S.uniones.instanceMatrix.needsUpdate = true;
    for (const k of ['guia', 'inter', 'prod']) {
      S.bha[k].forEach(([o, at]) => { o.visible = perf && k === sec && z.bit > at + 3; if (o.visible) orientar(o, z.bit - at); });
      const tip = z[k]; S.zap[k].visible = tip > 1; if (tip > 1) orientar(S.zap[k], tip);
      let m = 0; const ini = k === 'guia' ? 0 : k === 'inter' ? 6 : 4; for (let s = tip - 5; s > ini && m < 40; s -= 9) { if (s < { guia: SP.cond, inter: SP.guia, prod: SP.inter }[k] && tip >= { guia: SP.guia, inter: SP.inter, prod: SP.fin }[k]) break; orientar(O, s); O.updateMatrix(); S.cen[k].setMatrixAt(m++, O.matrix); } S.cen[k].count = m; S.cen[k].instanceMatrix.needsUpdate = true;
    }
    S.tub.visible = z.tubing; S.pts.visible = perf || z.tubing; S.sec = sec; S.perf = perf;
  };
  w.foco = () => { const z = est.pz, s = z.bit ?? (z.lechada ? (z.lechada.b < SP.fin && z.lechada.a === 0 ? z.lechada.b : ({ guia: z.cGuia, inter: z.cInter, prod: z.cProd })[z.lechada.id]) : z.act ? z[z.act] : null); return s === null || s === undefined ? null : caminoPozo(acotar(s, 4, SP.fin)).p; };
  w.animar = t => {
    if (!S || !est) return; const z = est.pz, f = w.foco(); if (f) seguidor.position.set(f.x + 6, f.y + 6, 34);
    S.bha[S.sec]?.forEach(([o]) => { if (o.visible) o.children.forEach(h => h.rotation.y = t * 4); });
    if (!S.pts.visible) return; const a = S.pts.geometry.attributes.position, c = S.pts.geometry.attributes.color;
    S.sem.forEach(([u, an, k], i) => {
      let s, r, col;
      if (S.perf) { const v = (u + t * 0.09) % 1; s = z.bit * (1 - v); const lim = s < SP.cond && S.sec === 'guia' ? 9.4 : { guia: 8.6, inter: s < SP.guia ? 6.2 : 6.0, prod: 4.15 }[S.sec]; r = mezclar(2.9, lim, k); col = S.colorRoca(z.bit - 1); }
      else { const gas = i % 4 === 0; if (gas) { s = ((u + t * 0.05) % 1) * 126; r = 1.95; col = S.gas ||= new THREE.Color(0xf2e27a); } else { s = 146 + (1 - (u + t * 0.05) % 1) * (SP.fin - 146); r = k * 2.1; col = S.oil ||= new THREE.Color(0xc98a2c); } }
      const q = caminoPozo(Math.max(0, s)), cz = Math.cos(an) * r * (S.perf ? 0.3 : -0.4), cn = Math.sin(an) * r; a.setXYZ(i, q.p.x + q.n.x * cn, q.p.y + q.n.y * cn, S.perf ? Math.abs(cz) * 0.2 + 0.25 : 0.3); c.setXYZ(i, col.r, col.g, col.b);
    }); a.needsUpdate = c.needsUpdate = true;
  };
  return w;
}
