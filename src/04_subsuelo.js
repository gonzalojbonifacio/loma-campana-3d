// Mundo "Bajo tierra": corte geológico a escala. 1 unidad = 10 m. Solo el diámetro de los pozos está exagerado.

const COLOR = { conductor: 0x8a9196, guia: 0x257de0, inter: 0xf47230, prod: 0x00b894 }; // mismos colores que en los gráficos
const M_CAN = Object.fromEntries(Object.entries(COLOR).map(([k, c]) => [k, mat(c, { metalness: 0.35, roughness: 0.42, side: THREE.DoubleSide })]));

function crearSubsuelo() {
  const w = new Mundo('subsuelo', 'Bajo tierra'), E = w.escena, U = 0.1;
  E.background = new THREE.Color(0xd6e2e6); E.fog = new THREE.Fog(0xd6e2e6, 900, 2400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9a8f80, 1.05), sol = new THREE.DirectionalLight(0xfff4e0, 1.75); sol.position.set(-120, 260, 320); E.add(hemi, sol);
  const Rmat = {}; for (const id of Object.keys(ROCAS)) Rmat[id] = new THREE.MeshStandardMaterial({ map: textura(rocaLienzo(id)), roughness: 1, side: THREE.DoubleSide });
  const pasto = new THREE.MeshStandardMaterial({ color: 0xc9ae80, roughness: 1 }), acu = new THREE.MeshBasicMaterial({ color: 0x2596dc, transparent: true, opacity: 0.62, depthWrite: false });
  const mFrac = new THREE.MeshBasicMaterial({ color: 0x6fd0f0, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
  const mNivel = new THREE.LineBasicMaterial({ color: 0xffd27a });
  let raiz = null, S = null, rayos = 0, est = null;

  const ond = (x, z, prof) => suave(300, 1800, prof) * (Math.sin(x * 0.028 + 1) + 0.5 * Math.sin(x * 0.07 + z * 0.05)) * 0.8;
  const y = (prof, x = 0, z = 0) => -prof * U + ond(x, z, prof);

  function losa(cap, x0, x1, zA, zB, m) {
    const nx = 90, nz = 10, pos = [], uv = [], idx = []; let v = 0;
    const cara = (n, k, f) => { const b = v; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const [p, u] = f(i / n, j / k); pos.push(...p); uv.push(...u); v++; } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = b + i * (k + 1) + j; idx.push(a, a + 1, a + k + 1, a + 1, a + k + 2, a + k + 1); } };
    const e = 26, P = (x, z, t) => mezclar(y(cap.base, x, z), y(cap.techo, x, z), t);
    cara(nx, 1, (a, b) => { const x = mezclar(x0, x1, a), Y = P(x, zA, b); return [[x, Y, zA], [x / e, Y / e]]; });
    cara(nx, 1, (a, b) => { const x = mezclar(x1, x0, a), Y = P(x, zB, b); return [[x, Y, zB], [x / e, Y / e]]; });
    for (const [x, za, zb] of [[x0, zB, zA], [x1, zA, zB]]) cara(nz, 1, (a, b) => { const z = mezclar(za, zb, a), Y = P(x, z, b); return [[x, Y, z], [z / e, Y / e]]; });
    cara(nx, nz, (a, b) => { const x = mezclar(x0, x1, a), z = mezclar(zA, zB, b); return [[x, y(cap.techo, x, z), z], [x / e, z / e]]; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return malla(g, m);
  }

  w.rehacer = c => {
    if (raiz) { E.remove(raiz); raiz.traverse(o => o.geometry?.dispose()); }
    raiz = grupo(); E.add(raiz); w.etiquetas.length = 0;
    const d = c.d, t = c.tray, n = d.pozos, x0 = -75, x1 = (t.radio + d.lateral) * U + 55, zA = 0, zB = -(n - 1) * d.separacion * U - 40;
    S = { c, x0, x1, zA, zB, capas: [], pozos: [], tubos: [] };
    c.col.forEach(cap => { const g = grupo('roca-' + cap.id), m = losa(cap, x0, x1, zA, zB, Rmat[cap.id]); g.add(m); raiz.add(g); S.capas.push(m); });
    const sup = grupo('superficie'); const pl = malla(new THREE.PlaneGeometry(x1 - x0, zA - zB), pasto); pl.rotation.x = -Math.PI / 2; pl.position.set((x0 + x1) / 2, 0.12, (zA + zB) / 2); sup.add(pl); raiz.add(sup); S.sup = pl;
    const ac = grupo('acuifero'); const ap = malla(new THREE.PlaneGeometry(x1 - x0, 22), acu); ap.position.set((x0 + x1) / 2, -16, zA + 0.15); ac.add(ap); raiz.add(ac);
    // líneas de los dos niveles navegables
    for (const id of ['cocina', 'organico']) { const nv = Calc.NIVELES[id], pts = []; for (const s of [-1, 1]) { const prof = d.base - nv.sobreBase + s * nv.espesor / 2; for (let i = 0; i < 100; i++) { pts.push(V(mezclar(x0, x1, i / 100), y(prof, mezclar(x0, x1, i / 100)), zA + 0.2), V(mezclar(x0, x1, (i + 1) / 100), y(prof, mezclar(x0, x1, (i + 1) / 100)), zA + 0.2)); } } raiz.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mNivel)); }
    // regla de profundidad
    const reg = []; for (let p = 0; p <= d.base + 200; p += 100) { const l = p % 500 ? 2.5 : 6; reg.push(V(x1 + 1, -p * U, 0.3), V(x1 + 1 + l, -p * U, 0.3)); if (p % 500 === 0) w.rotulo(`${p.toLocaleString('es-AR')} m`, V(x1 + 14, -p * U, 0.3), null, null, 2); } reg.push(V(x1 + 1, 0, 0.3), V(x1 + 1, -(d.base + 200) * U, 0.3)); raiz.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(reg), new THREE.LineBasicMaterial({ color: 0x2a3432 })));

    // pozos: vertical, apertura lateral para separar las ramas, curva y horizontal
    for (let i = 0; i < n; i++) {
      const zs = 0.9 - i, zf = 0.9 - i * d.separacion * U, pts = [];
      for (let p = 0; p < t.kop; p += 60) pts.push(V(0, -p * U, mezclar(zs, zf, suave(700, 2300, p))));
      for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI / 2; pts.push(V(t.radio * (1 - Math.cos(a)) * U, -(t.kop + t.radio * Math.sin(a)) * U, zf)); }
      const xl = t.radio * U, m = Math.ceil(d.lateral / 60), ya = -t.tvd * U; for (let k = 1; k <= m; k++) { const x = xl + d.lateral * U * k / m; pts.push(V(x, ya + (ond(x, zf, t.tvd) - ond(xl, zf, t.tvd)) * suave(0, 8, x - xl), zf)); }
      const cur = new THREE.CatmullRomCurve3(pts); cur.arcLengthDivisions = 600; const tubo = (r, f, m) => { const seg = Math.max(8, Math.round(520 * f)), sub = f === 1 ? cur : new THREE.CatmullRomCurve3(cur.getSpacedPoints(400).slice(0, Math.ceil(400 * f) + 1)); const o = malla(new THREE.TubeGeometry(sub, seg, r, 9), m); o.userData.seg = seg; return o; };
      const g = grupo('pozo'), prod = tubo(0.62, 1, M_CAN.prod), hoy = tubo(0.45, 1, M.aceroOsc), inter = tubo(0.98, c.zap.inter / t.md, M_CAN.inter), guia = tubo(1.4, c.zap.guia / t.md, M_CAN.guia); g.add(prod, hoy, inter, guia); raiz.add(g); S.pozos.push({ cur, prod, hoy, inter, guia, zf });
    }
    S.fr = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 26), mFrac, n * c.fra.etapas); S.fr.frustumCulled = false; const gf = grupo('fractura'); gf.add(S.fr); raiz.add(gf);
    // microsismos y flujo de petróleo
    const nube = (N, col, tam) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: tam, map: PUNTO, sizeAttenuation: true, depthTest: false, transparent: true })); o.frustumCulled = false; raiz.add(o); return o; };
    S.micro = nube(260, 0xffdf6b, 1.5); S.flujo = nube(n * 70, 0xffb545, 2.1); S.semillas = [...Array(260)].map((_, i) => [hash2(i, 1), hash2(i, 2), hash2(i, 3), hash2(i, 4)]);
    S.ondas = [0, 1, 2, 3, 4, 5].map(() => { const l = malla(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(130 * 18), 3)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false })); l.userData.nopicar = true; l.frustumCulled = false; raiz.add(l); return l; });

    // superficie en miniatura, a escala: equipo y Obelisco
    const mini = grupo('locacion'); caja(mini, 12.6, 0.25, 17.4, M.calcareo, 0, 0.05, -2); caja(mini, 1.3, 0.9, 1.3, M.azul, 0, 0.3, 0.2); for (const a of [-1, 1]) for (const b of [-1, 1]) barra(mini, [a * 0.35, 1.2, 0.2 + b * 0.35], [a * 0.12, 5.4, 0.2 + b * 0.12], 0.05, M.rojo); for (let k = 1; k < 8; k++) caja(mini, 0.7 - k * 0.06, 0.05, 0.7 - k * 0.06, M.blanco, 0, 1.2 + k * 0.5, 0.2); caja(mini, 1.3, 0.3, 2.2, M.grisOsc, 4.4, 0.3, -3); caja(mini, 0.3, 0.3, 4.5, M.blanco, -5, 0.3, -2); soldar(mini); raiz.add(mini);
    const ob = grupo('obelisco'); cil(ob, 0.48, 6.3, M.blanco, -26, 0.12, -1, 0.34, 4); cil(ob, 0.34, 0.4, M.blanco, -26, 6.4, -1, 0, 4); soldar(ob); raiz.add(ob);

    const L = (t, p, f, cu, pe) => w.rotulo(t, p, f, cu, pe);
    c.col.forEach(cap => { const pr = cap.id === 'catriel' ? cap.techo + 70 : (cap.techo + cap.base) / 2; L(`${cap.nombre}, desde ${Math.round(cap.techo).toLocaleString('es-AR')} m`, V(x0 + 22, y(pr, x0 + 22), 0.6), 'roca-' + cap.id, null, 3); });
    L('Acuíferos de agua dulce', V(-30, -16, 0.6), 'acuifero', null, 2); L('Obelisco (67,5 m), a escala', V(-26, 8.5, -1), 'obelisco', null, 1); L('Locación', V(0, 7.6, 0), 'locacion', null, 2);
    L(() => `Rama horizontal: ${d.lateral.toLocaleString('es-AR')} m en el nivel ${c.nivel.nombre}`, V((x1 + t.radio * U) / 2, -t.tvd * U - 6, 1), 'pozo', e => e.bajo.md > t.aterrizaje, 3);
    L('Cañería guía', V(1.8, -30, 1), 'guia', e => e.bajo.guia, 2); L('Cañería intermedia', V(1.6, -180, 1), 'inter', e => e.bajo.inter, 2); L('Curva: 10° cada 30 m', V(t.radio * U * 0.35 + 3, -(t.kop + 90) * U, 1), 'curva', e => e.bajo.md > t.kop, 2);
    L(() => `Fracturas: ${Math.round(c.fra.xf)} m hacia cada lado`, V(t.radio * U + d.lateral * U * 0.72, -t.tvd * U + 7, 1), 'fractura', e => e.bajo.frac > 0, 2);
    const cx = (x0 + x1) / 2, h = (d.base + 200) * U, kk = Math.max(0.85, (x1 - x0) / 397); w.vistas = { general: [[cx - 60, -h * 0.35, Math.max(x1 - x0, h) * 1.22], [cx + 6, -h * 0.49, -10]], esquina: [[cx - 219 * kk, 90 * kk, 300 * kk], [cx - 40 * kk, -h * 0.42, -30]], reservorio: [[t.radio * U + d.lateral * U * 0.12, -h * 0.72, 120], [t.radio * U + d.lateral * U * 0.36, -t.tvd * U, -30]], arriba: [[-50, 34, 78], [0, -16, 0]] };
    w.transparencia(rayos);
  };
  w.transparencia = v => { rayos = v; for (const m of [...Object.values(Rmat), pasto]) { m.transparent = v > 0; m.opacity = 1 - v; m.depthWrite = v < 0.15; m.needsUpdate = true; } };
  const O = new THREE.Object3D();
  w.aplicar = e => {
    est = e; const b = e.bajo, c = S.c, t = c.tray;
    S.pozos.forEach((p, i) => {
      const hecho = i < b.pozo, act = i === b.pozo, md = hecho ? t.md : act ? b.md : 0;
      const corte = (o, f) => { const s = o.userData.seg; o.visible = f > 0; o.geometry.setDrawRange(0, Math.round(s * acotar(f)) * 9 * 6); };
      corte(p.hoy, md / t.md); corte(p.prod, hecho ? 1 : act ? b.prod : 0); p.inter.visible = hecho || (act && b.inter); p.guia.visible = hecho || (act && b.guia);
    });
    const N = c.fra.etapas, avance = b.frac * N * c.d.pozos; let k = 0; const xl = t.radio * U;
    for (let i = 0; i < c.d.pozos; i++) for (let s = 0; s < N; s++) {
      // en zipper se alternan los pozos: la etapa s del pozo i va en el turno s·pozos + i
      const f = acotar(avance - (s * c.d.pozos + i)), x = xl + c.d.lateral * U * (1 - (s + 0.5) / N), P = S.pozos[i];
      O.position.set(x, -t.tvd * U + ond(x, P.zf, t.tvd) - ond(xl, P.zf, t.tvd), P.zf); O.rotation.set(0, Math.PI / 2, 0); O.scale.set(Math.max(0.001, c.fra.xf * U * Math.sqrt(f)), Math.max(0.001, c.fra.altura / 2 * U * Math.min(1, f * 2)), 1); O.updateMatrix(); S.fr.setMatrixAt(k++, O.matrix);
    }
    S.fr.instanceMatrix.needsUpdate = true; S.fr.visible = b.frac > 0; mFrac.color.set(b.flujo ? 0xffb04a : 0x6fd0f0); mFrac.opacity = N > 60 ? 0.22 : 0.32;
    S.micro.visible = b.frac > 0 && b.frac < 1; S.flujo.visible = b.flujo > 0; S.ondas.forEach(o => o.visible = e.fase === 'sismica');
  };
  w.animar = tt => {
    if (!S || !est) return; const c = S.c, t = c.tray, b = est.bajo;
    if (S.micro.visible) {
      const N = c.fra.etapas, av = b.frac * N * c.d.pozos, turno = Math.min(N * c.d.pozos - 1, Math.floor(av)), s = Math.floor(turno / c.d.pozos), P = S.pozos[turno % c.d.pozos], a = S.micro.geometry.attributes.position, x = t.radio * U + c.d.lateral * U * (1 - (s + 0.5) / N);
      S.semillas.forEach(([q, r, u, v], i) => { const on = (tt * 0.7 + v) % 1 < 0.35; a.setXYZ(i, x + (q - 0.5) * 9, -t.tvd * U + (r - 0.4) * 11, on ? P.zf + (u - 0.5) * 2 * c.fra.xf * U : 9999); }); a.needsUpdate = true;
    }
    if (S.flujo.visible) { const a = S.flujo.geometry.attributes.position; let i = 0; S.pozos.forEach((P, k) => { for (let j = 0; j < 70; j++) { const u = 1 - ((tt * 0.035 + j / 70 + k * 0.13) % 1), p = P.cur.getPointAt(u); a.setXYZ(i++, p.x, p.y, p.z + 0.7); } }); a.needsUpdate = true; }
    if (est.fase === 'sismica') { // onda directa y reflejos por el método de la fuente imagen
      const R = (tt * 70) % 620, refl = [0, 1150, 2250, 2830, 3060].map(p => p * U);
      S.ondas.forEach((l, k) => { const D = refl[k]; const a = l.geometry.attributes.position; if (D === undefined) { l.visible = false; return; } let m = 0; const P = (an, r) => [Math.cos(an) * r, k === 0 ? -Math.sin(an) * r : -2 * D + Math.sin(an) * r], ok = ([X, Y]) => X > S.x0 && X < S.x1 && (k === 0 ? Y < 0 && Y > -(c.d.base + 200) * U : Y > -D && Y < 0); for (let j = 0; j < 129; j++) { const a0 = j / 129 * Math.PI, a1 = (j + 1) / 129 * Math.PI, q = [P(a0, R), P(a1, R), P(a0, R + 2.6), P(a1, R + 2.6)]; if (!q.every(ok)) continue; for (const i of [0, 1, 2, 2, 1, 3]) a.setXYZ(m++, q[i][0], q[i][1], 1.4); } l.geometry.setDrawRange(0, m); a.needsUpdate = true; l.material.color.set(k === 0 ? 0x0b3d91 : 0xb5126f); l.material.opacity = acotar(1.2 - R / 620, 0.25, 1); });
    }
  };
  return w;
}
