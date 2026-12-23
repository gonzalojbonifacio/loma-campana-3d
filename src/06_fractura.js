// Mundo "Fractura": tres etapas de la rama horizontal vistas de cerca, y mundo "Microscopio": la arena dentro de la fisura.

function crearFractura() {
  const w = new Mundo('fractura', 'Fractura'), E = w.escena;
  E.background = new THREE.Color(0x232829); E.fog = new THREE.Fog(0x232829, 260, 620);
  E.add(new THREE.HemisphereLight(0xffffff, 0x5a5048, 1.35)); const sol = new THREE.DirectionalLight(0xfff0d8, 2.2); sol.position.set(-70, 150, 90); E.add(sol);
  const X0 = -96, X1 = 96, ZP = 92, H = 46;                       // medio bloque inferior de roca, corte horizontal a la altura del pozo
  const mr = new THREE.MeshStandardMaterial({ map: textura(rocaLienzo('vacamuerta'), 3, 1), roughness: 1 }), tapa = new THREE.MeshStandardMaterial({ roughness: 1, map: textura(lienzo(1024, 1024, (x, a, b) => {
    x.fillStyle = '#3a3532'; x.fillRect(0, 0, a, b); const r = azar(31); for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.09)'; x.fillRect(r() * a, r() * b, 3 + r() * 16, 1 + r() * 4); }
    x.strokeStyle = 'rgba(214,206,190,.5)'; for (let i = 0; i < 26; i++) { x.lineWidth = 1 + r() * 2.2; let X = r() * a, Y = r() * b; x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 9; k++) { X += r() * 60 - 12; Y += r() * 34 - 17; x.lineTo(X, Y); } x.stroke(); }          // fisuras naturales rellenas de calcita
    x.fillStyle = 'rgba(140,130,112,.8)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(r() * a, r() * b, 12 + r() * 22, 9 + r() * 12, r() * 3, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(212,176,88,.8)'; for (let i = 0; i < 160; i++) x.fillRect(r() * a, r() * b, 2, 2);                                                                                                                                                                 // pirita
  })) });
  const roca = grupo('roca-vacamuerta'); const bl = malla(new THREE.BoxGeometry(X1 - X0, H, ZP * 2), [mr, mr, tapa, mr, mr, mr]); bl.position.y = -H / 2 - 0.02; roca.add(bl); E.add(roca);

  const canal = grupo(); canal.rotation.x = -Math.PI / 2; E.add(canal);
  const recta = s => ({ p: V(s, 0, 0), n: V(0, 1, 0) });
  const cas = grupo('prod'); cas.add(cañoPlano(recta, X0, X1, 2.9, 3.45, M_CAN.prod, { arco: 30 })); const cem = grupo('cemento'); cem.add(cañoPlano(recta, X0, X1, 3.45, 5.2, new THREE.MeshStandardMaterial({ color: 0xc4c5c0, roughness: 0.95, side: THREE.DoubleSide }), { arco: 30 })); canal.add(cas, cem);
  // liquido dentro del casing, por etapas
  const fluido = cañoPlano(recta, X0, X1, 0, 2.86, new THREE.MeshStandardMaterial({ color: 0x4fa9cf, transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }), { arco: 20 }); const gfl = grupo('fluido'); gfl.add(fluido); canal.add(gfl);

  const TEX = lienzo(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 4, 128, 128, 126); g.addColorStop(0, 'rgba(236,212,150,.95)'); g.addColorStop(0.5, 'rgba(226,200,140,.8)'); g.addColorStop(0.74, 'rgba(120,200,232,.62)'); g.addColorStop(0.95, 'rgba(120,205,240,.32)'); g.addColorStop(1, 'rgba(120,205,240,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, r = 118 + Math.sin(a * 5) * 5 + Math.sin(a * 9 + 1) * 4; x[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.fill(); });
  const mF = new THREE.MeshBasicMaterial({ map: textura(TEX), transparent: true, side: THREE.DoubleSide, depthWrite: false }), mRanura = new THREE.MeshBasicMaterial({ color: 0x8fd6f0 });
  const mT = mat(0xd9853a, { emissive: 0xff7a1a, emissiveIntensity: 0.25 }), flash = new THREE.PointLight(0xffb060, 0, 60, 1.5); E.add(flash);
  const bala = malla(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0.9 })); E.add(bala);
  // tapones y herramientas
  const mkTapon = () => { const g = grupo('tapon'), t = modeloTapon(); t.scale.setScalar(1.55); t.rotation.z = Math.PI / 2; g.add(t); return soldar(g, false); };
  const tapA = mkTapon(), tapB = mkTapon(), tapS = mkTapon(); E.add(tapA, tapB, tapS);
  const bolita = grupo('bola'); bola(bolita, 1.25, M.naranja); E.add(bolita);
  const can = grupo('canon'); { cilX(can, 1.75, 34, M.aceroOsc, 0, 0, 0); for (let i = 0; i < 24; i++) { const a = i * 1.047; bola(can, 0.42, M.bronce, -15.5 + i * 1.35, Math.cos(a) * 1.62, Math.sin(a) * 1.62, 8); } cilX(can, 2.0, 1.4, M.acero, -17.4, 0, 0); cilX(can, 2.0, 1.4, M.acero, 17.4, 0, 0); cilX(can, 1.5, 5, M.azul, -20.5, 0, 0); cilX(can, 1.6, 6, M.acero, 21, 0, 0); soldar(can, false); } E.add(can);
  const cable = grupo('cableado'); const cb = malla(new THREE.CylinderGeometry(0.16, 0.16, 1, 6), M.acero); cb.rotation.z = Math.PI / 2; cable.add(cb); E.add(cable);
  const fresa = grupo('coiled'); { cilX(fresa, 1.4, 14, M.aceroOsc, -9, 0, 0); cilX(fresa, 1.7, 1.2, M.bronce, -3, 0, 0); const f = modeloTrepano(); f.scale.setScalar(2.6); f.rotation.z = -Math.PI / 2; fresa.add(f); soldar(fresa, false); } E.add(fresa); const ctubo = grupo('coiled'); const cq = malla(new THREE.CylinderGeometry(1.1, 1.1, 1, 14), M.oxido); cq.rotation.z = Math.PI / 2; ctubo.add(cq); E.add(ctubo);
  let grF = null, clus = [], est = null, largo = 78;
  const N = 1500, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1.15, vertexColors: true, map: PUNTO, alphaTest: 0.5 })); pts.frustumCulled = false; E.add(pts); const sem = [...Array(N)].map((_, i) => [hash2(i, 21), hash2(i, 22), hash2(i, 23), hash2(i, 24)]);

  w.rehacer = c => {
    if (grF) { E.remove(grF); grF.traverse(o => o.geometry?.dispose()); } grF = grupo('fractura'); E.add(grF); clus = []; largo = acotar(c.fra.xf * 0.45, 40, 86);
    const n = c.d.clusters; for (let e = 0; e < 3; e++) for (let i = 0; i < n; i++) { // etapa 0 = la del fondo (derecha)
      const x = 64 - e * 64 + 25 - i * (50 / Math.max(1, n - 1)), g = grupo('fractura'), v = 0.72 + hash2(i + e * 20, 5) * 0.42;
      const pl = malla(new THREE.PlaneGeometry(2, 2), mF); pl.rotation.y = Math.PI / 2; g.add(pl); const ra = malla(new THREE.BoxGeometry(0.42, 0.12, 2), mRanura); ra.position.y = 0.05; g.add(ra); g.position.x = x; grF.add(g);
      const tu = grupo('punzado'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.5, m = malla(new THREE.ConeGeometry(0.42, 7, 8), mT); m.position.set((k - 1.5) * 0.5, Math.cos(a) * 6.2, Math.sin(a) * 6.2); m.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, Math.cos(a), Math.sin(a))); tu.add(m); } tu.position.x = x; grF.add(tu); clus.push({ e, i, x, v, g, tu });
    }
    w.etiquetas.length = 0; const L = (...a) => w.rotulo(...a), pr = e => e.paso;
    L('Casing de 5½" cortado para ver adentro', [-70, 1, 4], 'prod', null, 2); L('Cemento', [-88, 0.5, 5], 'cemento', null, 1); L('Roca madre: Vaca Muerta', [70, 0.5, 72], 'roca-vacamuerta', null, 2);
    L('Etapa ya fracturada', [64, 26, -20], 'etapa', e => ['punzado', 'fractura'].includes(pr(e)), 1); L('Etapa en proceso', [0, 16, -34], 'etapa', e => ['punzado', 'fractura'].includes(pr(e)), 2); L('Etapa siguiente', [-64, 9, -20], 'etapa', e => ['punzado', 'fractura'].includes(pr(e)), 1);
    L('Cañones de punzado', () => can.position.clone().add(V(0, 5, 0)), 'canon', () => can.visible, 4); L('Tapón de fractura', () => tapB.position.clone().add(V(0, 5, 0)), 'tapon', () => tapB.visible, 3); L('Tapón', () => tapS.position.clone().add(V(0, 5, 0)), 'tapon', () => tapS.visible, 2); L('Bola que sella el tapón', () => bolita.position.clone().add(V(-3, -1, 6)), 'bola', () => bolita.visible, 3);
    L('Punzados', () => V(clus.find(q => q.e === 1 && q.i === 1)?.x ?? 0, 10, 0), 'punzado', e => pr(e) === 'punzado' && e.p > 0.55, 2); L('Cluster: un grupo de punzados', [22, 1, 26], 'cluster', e => pr(e) === 'fractura', 1);
    L('Fresa con coiled tubing', () => fresa.position.clone().add(V(-4, 5, 0)), 'coiled', () => fresa.visible, 4); L(() => `Ala de la fractura: ${Math.round(c.fra.xf)} m reales, dibujada a la mitad`, [2, 1, Math.min(84, largo)], 'fractura', e => pr(e) === 'fractura' && e.p > 0.5, 3); L('Petróleo, gas y agua entran al pozo', [30, 9, 10], 'petroleo', e => e.bajo.flujo, 3);
    w.vistas = { general: [[-70, 84, 128], [4, -6, 0]], cerca: [[-26, 20, 34], [4, 0, 0]], arriba: [[0, 170, 6], [0, 0, 0]], adentro: [[-52, 9, 15], [6, 0, 0]] };
  };
  w.aplicar = e => {
    est = e; const p = e.p, s = e.paso, antes = e.i < e.orden('punzado'), des = e.i > e.orden('fractura') && !['arena'].includes(s), esP = s === 'punzado', esF = s === 'fractura' || s === 'arena', esR = s === 'rotado', pf = s === 'arena' ? 1 : p;
    const nC = clus.length / 3, hechas = antes ? 0 : des ? 3 : 1; const fE = [hechas > 0 ? 1 : 0, des ? 1 : esF ? suave(0.1, 0.86, pf) : 0, des ? 1 : 0];
    const tiros = esP ? tramo(p, 0.42, 0.86) * nC : 0;
    clus.forEach(q => { const f = fE[q.e], al = largo * q.v * Math.sqrt(f), hh = 34 * q.v * Math.min(1, f * 1.6 + 0.02); q.g.visible = f > 0.01; q.g.children[0].scale.set(Math.max(0.01, al), Math.max(0.01, hh), 1); q.g.children[1].scale.z = Math.max(0.01, al * 0.96); q.tu.visible = q.e === 0 ? hechas > 0 : q.e === 1 ? des || esF || q.i < tiros : des; });
    mF.color.set(e.bajo.flujo ? 0xffb75c : 0xffffff); mRanura.color.set(e.bajo.flujo ? 0xd9882c : 0x8fd6f0);
    // punzado: baja bombeado, fija el tapón, retrocede disparando y sale
    can.visible = cable.visible = esP; tapA.visible = false; const x1 = clus.find(q => q.e === 1)?.x ?? 25, xt = 33;
    let x = 0; if (esP) { x = p < 0.3 ? mezclar(-150, xt - 25, suave(0, 0.3, p)) : p < 0.36 ? xt - 25 : p < 0.42 ? mezclar(xt - 25, x1, tramo(p, 0.36, 0.42)) : p < 0.86 ? mezclar(x1, x1 - 50, tiros / nC) : mezclar(x1 - 50, -160, suave(0.86, 1, p)); can.position.x = x; const l = Math.max(1, x - 20 + 170); cb.scale.y = l; cb.position.x = x - 20 - l / 2; }
    tapB.visible = (esP && p < 0.33) || (esP && p >= 0.33) || esF; tapB.position.set(esP && p < 0.33 ? x + 26 : xt, 0, 0); bolita.visible = esF; bolita.position.set(mezclar(-120, xt - 3.4, suave(0, 0.08, pf)), 0, 0);
    fresa.visible = ctubo.visible = esR; const xr = mezclar(-130, 95, suave(0, 0.9, p)); fresa.position.x = xr; { const l = Math.max(1, xr - 16 + 170); cq.scale.y = l; cq.position.x = xr - 16 - l / 2; }
    tapS.visible = esR && xr < -31; tapS.position.set(-31, 0, 0); if (esR) { tapB.visible = xr < xt; }
    mostrar(fluido, X0, esF || esP ? xt : X1); pts.visible = esF || esR || !!e.bajo.flujo; w.tiros = tiros; w.pf = pf;
  };
  w.foco = () => est && ['punzado', 'rotado'].includes(est.paso) ? V(acotar(can.visible ? can.position.x : fresa.position.x, -50, 50), 0, 0) : null;
  const cA = new THREE.Color(0x8fd8f5), cS = new THREE.Color(0xf0d79c), cO = new THREE.Color(0xf0a440), cG = new THREE.Color(0xfaf0b0), cR = new THREE.Color(0xe8dcae); let ult = 0, brillo = 0;
  w.animar = t => {
    if (!est) return; const k = Math.floor(w.tiros || 0); if (k !== ult) { if (k > ult) { brillo = 1; const q = clus.filter(z => z.e === 1)[k - 1]; if (q) { flash.position.set(q.x, 4, 0); bala.position.set(q.x, 0, 0); } } ult = k; } brillo *= 0.86; flash.intensity = brillo * 9000; bala.visible = brillo > 0.05; bala.scale.setScalar(2 + (1 - brillo) * 9); bala.material.opacity = brillo;
    mF.opacity = (est.paso === 'rotado' ? 0.5 : 0.95) * mezclar(0.22, 1, suave(38, 130, cam.position.distanceTo(ctl.target))); // de cerca se aclaran para no tapar la herramienta
    if (fresa.visible) fresa.children.forEach(h => h.rotation.x = t * 9); if (!pts.visible) return;
    const a = pg.attributes.position, c = pg.attributes.color, act = clus.filter(q => q.e === 1), f = Math.sqrt(suave(0.1, 0.86, w.pf)), flujo = est.bajo.flujo, frac = est.paso === 'fractura' || est.paso === 'arena';
    sem.forEach(([u, v, z, y], i) => {
      let X, Y, Z, col; const vv = (u + t * (frac ? 0.16 : 0.06)) % 1;
      if (frac || flujo) {
        const q = frac ? act[i % act.length] : clus[i % clus.length], lar = largo * q.v * (frac ? f : 1), alt = 32 * q.v, d = flujo ? 1 - vv : vv, bombea = !frac || w.pf < 0.97;
        if (d < 0.35) { const g = d / 0.35, sal = flujo ? X0 : X0; X = mezclar(sal, q.x, g); Y = (y - 0.5) * 3; Z = (z - 0.5) * 4; if (!bombea) Y = 9999; }
        else { const g = (d - 0.35) / 0.65, an = y * Math.PI * 2; const rr = g * (bombea ? 1 : 1) * Math.sqrt(0.25 + 0.75 * z); X = q.x + (v - 0.5) * 0.5; Y = Math.sin(an) * rr * alt * 0.9; Z = Math.cos(an) * rr * lar * 0.92; if (Y < 0) Y = 0.18; }
        col = frac ? (w.pf < 0.25 || (w.pf > 0.88 && d < 0.35) ? cA : i % 3 ? cS : cA) : i % 5 === 0 ? cG : i % 5 === 1 ? cA : cO;
      } else { const xr = fresa.position.x; X = xr - vv * 90; Y = (y - 0.5) * 4.6; Z = (z - 0.5) * 4.6; col = cR; }
      a.setXYZ(i, X, Y, Z); c.setXYZ(i, col.r, col.g, col.b);
    }); a.needsUpdate = c.needsUpdate = true;
  };
  return w;
}

function crearGrano() { // 1 unidad = 0,1 mm
  const w = new Mundo('grano', 'Microscopio'), E = w.escena; E.background = new THREE.Color(0x1d2122); E.fog = new THREE.Fog(0x1d2122, 70, 190);
  E.add(new THREE.HemisphereLight(0xffffff, 0x4a4038, 1.2)); const sol = new THREE.DirectionalLight(0xfff0d6, 2.6); sol.position.set(-30, 60, 60); E.add(sol);
  const mr = new THREE.MeshStandardMaterial({ map: textura(lienzo(1024, 1024, (x, W, H) => { x.fillStyle = '#403a36'; x.fillRect(0, 0, W, H); const r = azar(8); for (let i = 0; i < 15000; i++) { x.fillStyle = ['rgba(200,190,170,.28)', 'rgba(20,17,15,.5)', 'rgba(120,108,96,.35)', 'rgba(90,60,35,.5)'][Math.floor(r() * 4)]; x.beginPath(); x.ellipse(r() * W, r() * H, 1 + r() * 7, 1 + r() * 3, 0, 0, 7); x.fill(); } x.fillStyle = 'rgba(12,9,7,.9)'; for (let i = 0; i < 110; i++) { x.beginPath(); x.ellipse(r() * W, r() * H, 8 + r() * 26, 2 + r() * 5, r() * 0.3, 0, 7); x.fill(); } x.fillStyle = '#d9b14e'; for (let i = 0; i < 150; i++) { const s = 2 + r() * 5; x.fillRect(r() * W, r() * H, s, s); } }), 1.4, 0.7), roughness: 0.95 });
  const pared = s => { const g = new THREE.BoxGeometry(150, 30, 60, 110, 6, 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); if (Y * s < -14) p.setY(i, Y + s * 0 + (fbm(X * 0.16 + s * 9, Z * 0.16) - 0.5) * 2.6 + (fbm(X * 0.7, Z * 0.7 + s) - 0.5) * 0.9); } g.computeVertexNormals(); const G = grupo('roca-vacamuerta'); G.add(malla(g, mr)); E.add(G); return G; };
  const arr = pared(1), aba = pared(-1);
  const gg = new THREE.SphereGeometry(1, 22, 15), gp = gg.attributes.position; for (let i = 0; i < gp.count; i++) { const v = V(gp.getX(i), gp.getY(i), gp.getZ(i)); v.multiplyScalar(0.84 + fbm(v.x * 1.5 + 5, v.y * 1.5 + v.z * 1.2) * 0.3); gp.setXYZ(i, v.x, v.y, v.z); } gg.computeVertexNormals();
  const pos = []; const r = azar(12); for (let k = 0; k < 3; k++) for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) pos.push([-41 + i * 3.45 + (j % 2) * 1.7 + (k % 2) * 1.1 + (r() - 0.5) * 0.5, (k - 1) * 2.75, 2.5 + j * 3.0 + (k % 2) * 1.2, 1.38 + r() * 0.38, r()]);
  const im = new THREE.InstancedMesh(gg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }), pos.length); im.frustumCulled = false; const co = new THREE.Color(); pos.forEach((q, i) => im.setColorAt(i, co.setHSL(0.095 + q[4] * 0.025, 0.5, 0.3 + q[4] * 0.16))); const GG = grupo('arena'); GG.add(im); E.add(GG);
  const got = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({ color: 0x3a1d08, roughness: 0.08, metalness: 0.25 }), 220); got.frustumCulled = false; const go = grupo('petroleo'); go.add(got); E.add(go);
  const gas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff6cf, transparent: true, opacity: 0.5, roughness: 0.05 }), 90); gas.frustumCulled = false; const gz = grupo('petroleo'); gz.add(gas); E.add(gz);
  const pelo = grupo('pelo'); barra(pelo, [-30, -1.5, 30.6], [-8, 2.5, 32], 0.35, mat(0x1a1210, { roughness: 0.4 }), 10); E.add(pelo);
  const agua = malla(new THREE.BoxGeometry(150, 1, 50), new THREE.MeshStandardMaterial({ color: 0x59b6dd, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false })); agua.position.z = 4; E.add(agua);
  let est = null, ab = 0; const O = new THREE.Object3D();
  w.rehacer = c => { w.etiquetas.length = 0; const L = (...a) => w.rotulo(...a); L('Pared de roca', [24, 13, 30], 'roca-vacamuerta', null, 2); L('Granos de arena: 0,2 a 0,4 mm', [8, 1.5, 31], 'arena', e => w.ll > 0.6, 3); L('Un pelo, para comparar (0,07 mm)', [-22, 1, 32], 'pelo', null, 1); L(() => `Abertura: ${(ab / 10).toLocaleString('es-AR', { maximumFractionDigits: 1 })} mm`, () => V(36, 0, 30), 'fractura', () => ab > 1, 2); L('Petróleo saliendo de los poros', [-6, 6, 30], 'petroleo', () => w.cie > 0.6, 3); L('Pirita', [-24, -10, 30], 'roca-vacamuerta', null, 1); w.ancho = c.fra.ancho * 1e4; w.vistas = { general: [[-20, 9, 74], [0, 0, 26]], cerca: [[-7, 3.5, 47], [0, 0, 27]], lado: [[0, 1, 88], [0, 0, 26]] }; };
  w.aplicar = e => { est = e; const q = e.paso === 'arena' ? e.p : e.paso === 'fractura' ? e.p * 0.6 : e.i > e.orden('arena') ? 1 : 0; w.ll = tramo(q, 0.25, 0.62); w.cie = tramo(q, 0.7, 0.85); const max = Math.max(13, w.ancho || 20); ab = q < 0.02 ? 0.2 : mezclar(mezclar(0.2, max, suave(0, 0.3, q)), 9.4, suave(0.66, 0.8, q)); arr.position.y = ab / 2 + 15; aba.position.y = -ab / 2 - 15; agua.scale.y = ab; agua.visible = w.cie < 0.5; got.visible = gas.visible = w.cie > 0.3; pelo.visible = ab > 6; };
  w.animar = t => {
    if (!est) return; pos.forEach(([x, y, z, s, a], i) => { const k = suave(a * 0.5, a * 0.5 + 0.5, w.ll), li = 1 - w.cie; O.position.set(mezclar(x - 130, x, k), mezclar(y * 1.25 * acotar(ab / 11, 0.2, 1.5), y, w.cie) + Math.sin(t * 3 + i) * 0.35 * li * (k < 1 ? 1 : 0.4), z); O.rotation.set(i, i * 2 + (1 - k) * 9, 0); O.scale.setScalar(k > 0 ? s : 0.0001); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); im.instanceMatrix.needsUpdate = true;
    if (w.cie > 0.3) for (const [m, n, vel, tam] of [[got, 220, 0.05, 0.62], [gas, 90, 0.11, 0.42]]) { for (let i = 0; i < n; i++) { const u = (hash2(i, n) + t * vel) % 1, lado = i % 2 ? 1 : -1, y0 = lado * (ab / 2 + 0.6), y1 = (hash2(i, 41) - 0.5) * 6, x0 = -40 + hash2(i, 42) * 80, z = 2 + hash2(i, 43) * 28; const k = Math.min(1, u * 4); O.position.set(x0 - Math.max(0, u - 0.25) * 60, mezclar(y0, y1, k) + Math.sin(u * 40 + i) * 0.4, z); O.rotation.set(0, 0, 0); O.scale.setScalar(tam * (0.5 + hash2(i, 44) * 0.8) * Math.min(1, u * 8) * acotar((w.cie - 0.3) * 3)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.instanceMatrix.needsUpdate = true; }
  };
  return w;
}
