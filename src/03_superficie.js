// Mundo "Afuera": el paisaje de Añelo y la locación en cada fase. Escala real, 1 unidad = 1 metro.

const POZOS_X = [-15, -5, 5, 15, 25, 35];      // bocas de pozo a 10 m entre sí (dato publicado para Loma Campana)
const PISO = 9;                                 // altura del piso de perforación

// ---------- Paisaje ----------
const LOCACIONES = [[-1500, -520], [-820, 880], [900, -760], [1450, 380], [-2300, 500], [2300, -450], [350, 1120], [-650, -1080], [1750, 1150], [-1750, 1300], [2900, 700], [-3000, -350]];
function alturaCruda(x, z) {
  let h = (fbm(x / 900 + 3, z / 900 + 9) - 0.5) * 60 + (fbm(x / 170, z / 170) - 0.5) * 7;
  const borde = -1650 + (fbm(x / 520 + 7, 2.2) - 0.5) * 900;                    // barda colorada al norte
  const s = suave(borde + 170, borde - 190, z);
  h += s * 95 + (s > 0.02 && s < 0.98 ? (fbm(x / 60, z / 60) - 0.5) * 26 : 0);
  h -= suave(700, 60, Math.abs(z - rioZ(x))) * 30;                               // valle del río Neuquén
  return h;
}
const rioZ = x => 2150 + Math.sin(x / 700) * 170 + Math.sin(x / 260) * 45;
const H0 = LOCACIONES.map(([x, z]) => alturaCruda(x, z));
function altura(x, z) {
  let h = alturaCruda(x, z);
  h = mezclar(0, h, suave(115, 420, Math.max(Math.abs(x) * 0.85, Math.abs(z) * 1.05)));
  LOCACIONES.forEach(([a, b], i) => { const d = Math.max(Math.abs(x - a) / 1.25, Math.abs(z - b)); if (d < 170) h = mezclar(H0[i], h, suave(70, 170, d)); });
  return h;
}
const CAMINOS = [
  [[-4500, 1500], [-2600, 1050], [-1200, 1450], [0, 1500], [1300, 1520], [3000, 1650], [4500, 1500]],
  [[20, 1500], [60, 900], [10, 420], [0, 60]], [[60, 900], [350, 1120]], [[10, 420], [900, 250], [1450, 380], [2900, 700]],
  [[10, 420], [-500, 500], [-820, 880]], [[-500, 500], [-1500, -520], [-3000, -350]], [[900, 250], [900, -760], [2300, -450]], [[-1100, -100], [-650, -1080]], [[-2600, 1050], [-2300, 500]], [[1300, 1520], [1750, 1150]], [[-1750, 1300], [-1900, 1170]],
];
function pintarSuelo(lado, px, cx = 0, cz = 0) {     // textura del terreno vista desde arriba
  const e = px / lado, X = x => (x - cx + lado / 2) * e, Y = z => (z - cz + lado / 2) * e;
  const n = 384, peq = lienzo(n, n, c => {
    const im = c.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i / n - 0.5) * lado + cx, z = (j / n - 0.5) * lado + cz;
      const a = fbm(x / 420, z / 420), b = fbm(x / 60 + 40, z / 60), v = suave(420, 40, Math.abs(z - rioZ(x)));
      let r = 172 + a * 46 - b * 22, g = 143 + a * 38 - b * 14, u = 104 + a * 26 - b * 14;
      if (v > 0) { r = mezclar(r, 104, v * 0.8); g = mezclar(g, 124, v * 0.8); u = mezclar(u, 72, v * 0.8); }
      const k = (j * n + i) * 4; im.data[k] = r; im.data[k + 1] = g; im.data[k + 2] = u; im.data[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  });
  return lienzo(px, px, c => {
    c.imageSmoothingQuality = 'high'; c.drawImage(peq, 0, 0, px, px);
    const rnd = azar(77 + px), N = lado > 3000 ? 26000 : 16000;
    for (let i = 0; i < N; i++) { const s = (lado > 3000 ? 5 : 1.1) * (0.5 + rnd()) * e; c.fillStyle = rnd() < 0.7 ? 'rgba(92,96,56,.5)' : 'rgba(222,200,158,.45)'; c.beginPath(); c.arc(rnd() * px, rnd() * px, Math.max(0.6, s), 0, 7); c.fill(); }
    c.lineCap = c.lineJoin = 'round';
    CAMINOS.forEach((cam, i) => { for (const [an, col] of i ? [[14, '#b89c70'], [9, '#d3bd94']] : [[20, '#a78d63'], [11, '#5b5d5e']]) { c.strokeStyle = col; c.lineWidth = Math.max(1, an * e); c.beginPath(); cam.forEach(([x, z], k) => k ? c.lineTo(X(x), Y(z)) : c.moveTo(X(x), Y(z))); c.stroke(); } });
    LOCACIONES.forEach(([x, z]) => { c.fillStyle = '#d6c49f'; c.fillRect(X(x - 85), Y(z - 60), 170 * e, 120 * e); });
    c.fillStyle = '#cfbd97'; c.fillRect(X(-92), Y(-68), 184 * e, 136 * e);
  });
}
function terreno(lado, seg, px, hundir) {
  const g = new THREE.PlaneGeometry(lado, lado, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = altura(x, z), pend = Math.hypot(altura(x + 14, z) - y, altura(x, z + 14) - y) / 14;
    p.setY(i, hundir && Math.max(Math.abs(x), Math.abs(z)) < 660 ? y - 25 : y);
    const k = suave(0.16, 0.42, pend);                                            // en las pendientes asoma la barda roja
    c.setRGB(1, 1, 1).lerp(new THREE.Color(Math.sin(y * 0.55) > 0.2 ? 0xe0a184 : 0xc9694a), k); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const t = textura(pintarSuelo(lado, px)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = malla(g, new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 1, color: 0xc9c4bc, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 12 })); m.receiveShadow = true; return m;
}
function cielo() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { alto: { value: new THREE.Color(0x4f93c9) }, bajo: { value: new THREE.Color(0xdbe6e6) } },
    vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 v; uniform vec3 alto,bajo; void main(){ float h=clamp(normalize(v).y*1.7,0.,1.); gl_FragColor=vec4(mix(bajo,alto,pow(h,.62)),1.);\n #include <colorspace_fragment>\n }' });
  const s = malla(new THREE.SphereGeometry(9000, 24, 16), m); s.userData.nopicar = true; return s;
}
function iluminar(esc, r = 130) {
  const hemi = new THREE.HemisphereLight(0xdcebf5, 0xb09468, 1.15), sol = new THREE.DirectionalLight(0xfff1d8, 2.7);
  sol.position.set(-120, 165, 110); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.12;
  Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 10, far: 480 }); esc.add(hemi, sol, sol.target); return { hemi, sol };
}

// ---------- Equipo de perforación ----------
function equipoPerforacion() {
  const g = grupo();
  const sub = grupo('subestructura');
  for (const z of [-5.2, 5.2]) { caja(sub, 13, 0.9, 1.8, M.azul, 0, 0, z); caja(sub, 13, 0.7, 1.2, M.azul, 0, PISO - 0.7, z); for (const x of [-6, -2, 2, 6]) barra(sub, [x, 0.9, z], [x, PISO - 0.7, z], 0.24, M.azul); for (const x of [-6, -2, 2]) { barra(sub, [x, 0.9, z], [x + 4, PISO - 0.7, z], 0.13, M.azul); barra(sub, [x + 4, 0.9, z], [x, PISO - 0.7, z], 0.13, M.azul); } for (const x of [-5.4, 5.4]) { cil(sub, 0.45, 0.9, M.amarillo, x, 0, z + Math.sign(z) * 1.4); caja(sub, 1.6, 0.25, 1.4, M.aceroOsc, x, 0, z + Math.sign(z) * 1.4); } }
  caja(sub, 13.6, 0.35, 12.6, M.grisOsc, 0, PISO, 0);
  const P = PISO + 0.35; baranda(sub, -6.7, -6.2, 6.7, -6.2, P); baranda(sub, -6.7, -6.2, -6.7, 6.2, P); baranda(sub, 6.7, -6.2, 6.7, 6.2, P); baranda(sub, -6.7, 6.2, -1.6, 6.2, P); baranda(sub, 1.6, 6.2, 6.7, 6.2, P);
  escalera(sub, [-10.5, 0, 4.5], [-6.7, P, 4.5], 1.1); escalera(sub, [6.7 + 3.8, 0, -4.5], [6.7, P, -4.5], 1.1);
  soldar(sub); g.add(sub);

  const piso = grupo('mesa'); cil(piso, 0.95, 0.35, M.rojo, 0, P, 0, 0.85, 24); cil(piso, 0.38, 0.5, M.acero, 0, P, 0); caja(piso, 1.6, 1.9, 1.3, M.amarillo, 2.2, P, 1.4); caja(piso, 0.5, 0.35, 1.6, M.aceroOsc, 1.4, P + 1.0, 0.7, 0.8); soldar(piso); g.add(piso);
  const mal = grupo('malacate'); caja(mal, 4.4, 0.4, 2.8, M.aceroOsc, 0, P, -4.4); cilX(mal, 0.75, 2.4, M.acero, 0, P + 1.3, -4.4); for (const s of [-1, 1]) cilX(mal, 1.05, 0.25, M.rojo, s * 1.35, P + 1.3, -4.4); caja(mal, 1.3, 1.3, 1.3, M.azul, 2.5, P + 0.4, -4.4); soldar(mal); g.add(mal);
  const dog = grupo('cabina'); caja(dog, 3.2, 2.6, 4.6, M.blanco, -5, P, -1.6); caja(dog, 0.06, 1.3, 3.8, M.vidrio, -3.38, P + 1, -1.6); caja(dog, 2.4, 1.2, 0.06, M.vidrio, -5, P + 1, 0.73); caja(dog, 3.4, 0.12, 4.8, M.gris, -5, P + 2.6, -1.6); soldar(dog); g.add(dog);

  // Mástil: se arma acostado y se levanta; por eso su origen está en el pivote
  const mas = movil(grupo('mastil')); mas.position.set(0, P, -2.6);
  const Hm = 43, X = y => mezclar(3.5, 1.25, suave(6, Hm, y)), Zf = y => mezclar(5.6, 3.7, suave(6, Hm, y)), Zb = y => mezclar(0, 1.4, suave(6, Hm, y));
  const nv = 13; for (let i = 0; i < nv; i++) {
    const a = i / nv * Hm, b = (i + 1) / nv * Hm;
    for (const s of [-1, 1]) { barra(mas, [s * X(a), a, Zb(a)], [s * X(b), b, Zb(b)], 0.17, M.rojo); barra(mas, [s * X(a), a, Zf(a)], [s * X(b), b, Zf(b)], 0.17, M.rojo); barra(mas, [s * X(b), b, Zb(b)], [s * X(b), b, Zf(b)], 0.09, M.blanco); barra(mas, [s * X(a), a, i % 2 ? Zb(a) : Zf(a)], [s * X(b), b, i % 2 ? Zf(b) : Zb(b)], 0.08, M.blanco); }
    barra(mas, [-X(b), b, Zb(b)], [X(b), b, Zb(b)], 0.09, M.blanco); barra(mas, [(i % 2 ? -1 : 1) * X(a), a, Zb(a)], [(i % 2 ? 1 : -1) * X(b), b, Zb(b)], 0.08, M.blanco);
    if (i > 3) barra(mas, [-X(b), b, Zf(b)], [X(b), b, Zf(b)], 0.08, M.blanco);
  }
  caja(mas, 3.4, 1.0, 3.4, M.amarillo, 0, Hm, 2.6); for (const x of [-0.7, -0.25, 0.25, 0.7]) aro(mas, 0.62, 0.1, M.acero, x, Hm + 1.2, 2.6, 'x'); baranda(mas, -1.7, 0.9, 1.7, 0.9, Hm + 1); baranda(mas, -1.7, 4.3, 1.7, 4.3, Hm + 1);
  for (const s of [-1, 1]) { barra(mas, [s * 0.45, 2.5, 2.2], [s * 0.45, Hm, 2.2], 0.07, M.acero); barra(mas, [s * 0.35, 20, 2.6], [s * 0.35, Hm, 2.6], 0.03, M.negro); }
  caja(mas, 5.6, 0.18, 2.4, M.grisOsc, 0, 25.5, 6.3); baranda(mas, -2.8, 7.5, 2.8, 7.5, 25.7); baranda(mas, -2.8, 5.1, -2.8, 7.5, 25.7); baranda(mas, 2.8, 5.1, 2.8, 7.5, 25.7);   // piso de enganche
  linea(mas, [[2.6, 0, 1], [2.6, 17, 1.2], [2.2, 17.6, 1.6]], 0.13, M.gris);                                                                                                           // standpipe
  for (const y of [14, 26, 38]) for (const s of [-1, 1]) caja(mas, 0.5, 0.3, 0.25, M.lampara, s * (X(y) + 0.2), y, Zf(y) + 0.2);
  soldar(mas); g.add(mas);
  const band = movil(malla(new THREE.PlaneGeometry(3.6, 2.25, 10, 1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: textura(lienzo(192, 120, c => { c.fillStyle = '#74acdf'; c.fillRect(0, 0, 192, 120); c.fillStyle = '#fff'; c.fillRect(0, 40, 192, 40); c.fillStyle = '#f6b40e'; c.beginPath(); c.arc(96, 60, 12, 0, 7); c.fill(); })) }))); band.position.set(2.0, Hm + 4.4, 2.6); band.userData.bandera = true; mas.add(band); barra(mas, [0.2, Hm + 1, 2.6], [0.2, Hm + 5.7, 2.6], 0.05, M.blanco);

  const top = movil(grupo('topdrive')); caja(top, 1.1, 2.2, 1.0, M.amarillo, 0, 1.4, 0); cil(top, 0.42, 1.3, M.aceroOsc, 0.35, 3.4, 0); caja(top, 1.3, 1.5, 0.5, M.rojo, 0, 4.9, 0); for (const x of [-0.35, 0, 0.35]) aro(top, 0.5, 0.09, M.acero, x, 5.9, 0, 'x'); for (const s of [-1, 1]) { barra(top, [s * 0.35, -1.2, 0], [s * 0.35, 1.5, 0], 0.06, M.acero); caja(top, 0.25, 2.4, 0.3, M.aceroOsc, s * 0.5, 1.3, -0.5); } cil(top, 0.13, 1.5, M.acero, 0, 0, 0); caja(top, 0.9, 0.35, 0.4, M.aceroOsc, 0, -1.4, 0); soldar(top); g.add(top);
  const sarta = movil(grupo('sarta')); cil(sarta, 0.075, 30, M.aceroOsc, 0, -30, 0, 0.075, 10); for (let y = -28; y < 0; y += 9.5) cil(sarta, 0.11, 0.5, M.acero, 0, y, 0, 0.11, 10); soldar(sarta); top.add(sarta);
  const parada = movil(grupo('sarta')); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) for (const s of [-1, 1]) cil(parada, 0.075, 26, M.aceroOsc, s * (1.2 + i * 0.2), P, 2.9 + j * 0.24, 0.075, 6); soldar(parada); g.add(parada);

  const bop = movil(grupo('bop')); const b = modeloBOP(0.62); b.position.y = -0.6; bop.add(b); soldar(bop); g.add(bop);
  const planch = grupo('planchada'); caja(planch, 2.6, 1.3, 19, M.gris, 0, 0, 19.5); barra(planch, [-0.9, 1.3, 10], [-0.9, P, 6.2], 0.16, M.gris); barra(planch, [0.9, 1.3, 10], [0.9, P, 6.2], 0.16, M.gris); for (let i = 1; i < 9; i++) { const t = i / 9; caja(planch, 1.9, 0.08, 0.5, M.grisOsc, 0, mezclar(1.3, P, t), mezclar(10, 6.2, t)); }
  for (const s of [-1, 1]) { for (const z of [13, 19, 25]) caja(planch, 7, 1.0, 0.3, M.azul, s * 5.2, 0, z); for (let f = 0; f < 3; f++) for (let i = 0; i < 20; i++) cilZ(planch, 0.13, 13, s > 0 ? M.oxido : M.aceroOsc, s * (2.1 + i * 0.31), 1.14 + f * 0.27, 19, 0.13, 7); }
  soldar(planch); g.add(planch);
  const gente = grupo('cuadrilla'); persona(gente, 1.3, P, 2.1, M.overolNar, M.amarillo, 2.6); persona(gente, -1.6, P, 1.6, M.overolNar, M.amarillo, 1.2); persona(gente, -3, P, 4.6, M.overol, M.blanco, 2); persona(gente, 0.8, 26, 3.9, M.overolNar, M.amarillo, 3); persona(gente, 4, 0, 11, M.overol, M.blanco, 3); soldar(gente); g.add(gente);
  g.userData = { mastil: mas, top, parada, bop, gente, P }; return g;
}
// Todo lo que acompaña al equipo: circuito de lodo, energía, cemento, control y oficinas
function auxiliares() {
  const g = grupo();
  const pil = grupo('piletas'); for (let i = 0; i < 4; i++) { const x = 50 + i * 0.0, z = -30 + i * 5.2; caja(pil, 13, 2.5, 3.6, M.grisOsc, x, 0.3, z); caja(pil, 12.6, 0.06, 3.2, M.lodo, x, 2.72, z); baranda(pil, x - 6.5, z - 1.8, x + 6.5, z - 1.8, 2.8); for (const a of [-3.5, 0, 3.5]) { caja(pil, 0.9, 0.6, 0.9, M.azul, x + a, 3.1, z); caja(pil, 1.4, 0.15, 3.6, M.gris, x + a, 2.85, z); } } escalera(pil, [42, 0, -30], [44, 2.8, -30], 1); soldar(pil); g.add(pil);
  const zar = grupo('zaranda'); for (let i = 0; i < 3; i++) { const z = -30 + i * 2.4; caja(zar, 2.8, 0.5, 2, M.amarillo, 46, 2.9, z); const t = caja(zar, 2.7, 0.18, 1.8, M.acero, 46, 3.7, z); t.rotation.z = 0.12; caja(zar, 0.8, 0.7, 0.8, M.rojo, 46, 3.9, z); } caja(zar, 3, 1.4, 8, M.oxido, 41, 0, -27.5); caja(zar, 2.7, 0.2, 7.6, M.tierra, 41, 1.35, -27.5); soldar(zar); g.add(zar);
  const des = grupo('solidos'); for (let i = 0; i < 6; i++) cil(des, 0.05, 1.3, M.naranja, 53 + i * 0.55, 3.2, -25, 0.26, 10); caja(des, 4, 0.2, 1, M.aceroOsc, 54.3, 4.5, -25); cilX(des, 0.7, 3.4, M.azul, 48, 4.0, -19.6); caja(des, 1.4, 0.9, 1.3, M.gris, 51, 3.2, -19.6); cil(des, 0.8, 6, M.gris, 58.5, 0, -33); soldar(des); g.add(des);
  const bom = grupo('bombalodo'); for (let i = 0; i < 3; i++) { const x = 20 + i * 7; caja(bom, 5.4, 0.4, 2.4, M.aceroOsc, x, 0, -40); caja(bom, 2.6, 1.8, 2, M.azul, x + 1, 0.4, -40); caja(bom, 1.2, 1.3, 1.8, M.acero, x - 1.6, 0.4, -40); for (const z of [-0.55, 0, 0.55]) cil(bom, 0.2, 0.9, M.acero, x - 1.9, 1.6, -40 + z); bola(bom, 0.5, M.rojo, x - 2.4, 2.2, -40); caja(bom, 1.2, 1.3, 1.4, M.gris, x + 1.2, 2.2, -40); } linea(bom, [[17.5, 1.4, -40], [17.5, 0.35, -37], [34, 0.35, -37], [34, 0.35, -14], [4, 0.35, -14]], 0.1, M.rojo); soldar(bom); g.add(bom);
  const gen = grupo('generadores'); for (let i = 0; i < 4; i++) { const x = -8 + i * 6; caja(gen, 5, 2.7, 9, M.crema, x, 0.2, -48); caja(gen, 4, 2, 0.1, M.grisOsc, x, 0.5, -43.45); for (const s of [-1, 1]) cil(gen, 0.22, 1.7, M.aceroOsc, x + s, 2.9, -50); } caja(gen, 12, 2.9, 3, M.blanco, -24, 0.2, -47); cilX(gen, 1.4, 8, M.crema, -38, 1.7, -47); soldar(gen); g.add(gen);
  const cem = grupo('cementacion'); for (let i = 0; i < 4; i++) { const x = -44 + i * 4.4; cil(cem, 1.6, 6, M.blanco, x, 2.6, -30); cil(cem, 0.2, 2, M.blanco, x, 0.8, -30, 1.6); bola(cem, 1.6, M.blanco, x, 8.6, -30).scale.y = 0.4; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; barra(cem, [x + Math.cos(a) * 1.5, 0, -30 + Math.sin(a) * 1.5], [x + Math.cos(a) * 1.5, 3.4, -30 + Math.sin(a) * 1.5], 0.1, M.aceroOsc); } } const cc = camion('cemento', M.rojo); cilX(cc, 0.9, 3, M.acero, 2, 2.2, 0); caja(cc, 2.6, 1.6, 2.2, M.rojo, -2.4, 1.3, 0); cc.position.set(-38, 0, -20); cc.rotation.y = 0.15; cem.add(cc); soldar(cem); g.add(cem);
  const man = grupo('manifold'); caja(man, 5, 0.3, 3, M.aceroOsc, 30, 0, -20); for (const z of [-21, -20, -19]) { linea(man, [[27.8, 1.1, z], [32.2, 1.1, z]], 0.13, M.gris); for (const x of [29, 31]) { caja(man, 0.5, 0.55, 0.5, M.rojo, x, 0.8, z); volante(man, 0.24, M.negro, x, 1.75, z, 'z'); } } linea(man, [[27.8, 1.1, -21], [27.8, 1.1, -19]], 0.13, M.gris); linea(man, [[32.2, 1.1, -20], [34, 0.3, -20], [34, 0.3, -56], [70, 0.3, -56]], 0.1, M.gris); soldar(man); g.add(man);
  const ant = grupo('antorcha'); barra(ant, [70, 0, -56], [70, 9, -56], 0.14, M.gris); for (let k = 0; k < 3; k++) { const a = k * 2.1; barra(ant, [70, 7, -56], [70 + Math.cos(a) * 4, 0, -56 + Math.sin(a) * 4], 0.02, M.negro); } soldar(ant); llamarada(ant, 70, 9, -56, 0.7); g.add(ant);
  const acu = grupo('acumulador'); caja(acu, 5, 0.3, 2.2, M.azul, -26, 0, -12); for (let i = 0; i < 9; i++) cil(acu, 0.16, 1.4, M.amarillo, -28 + i * 0.5, 0.6, -12.5, 0.16, 10); caja(acu, 1.6, 1.3, 0.8, M.grisOsc, -26, 0.3, -11.4); soldar(acu); g.add(acu);
  const tra = grupo('trailers'); for (let i = 0; i < 5; i++) { const z = -32 + i * 12; caja(tra, 3, 2.7, 9.5, M.blanco, -70, 0.7, z); caja(tra, 0.05, 0.9, 1.3, M.vidrio, -68.48, 1.9, z - 2.5); caja(tra, 0.05, 0.9, 1.3, M.vidrio, -68.48, 1.9, z + 2.5); caja(tra, 0.05, 2.0, 0.9, M.azul, -68.48, 0.9, z); caja(tra, 1.1, 0.7, 1.4, M.gris, -68.3, 0, z); caja(tra, 0.6, 0.7, 0.9, M.gris, -70, 3.4, z + 3); } cil(tra, 0.06, 9, M.gris, -66, 0, 22); bola(tra, 0.7, M.blanco, -66, 9, 22).scale.z = 0.4; soldar(tra); g.add(tra);
  const pol = grupo('quimicos'); for (let i = 0; i < 12; i++) { const x = 66 + (i % 3) * 1.7, z = -28 + Math.floor(i / 3) * 1.7; caja(pol, 1.4, 0.15, 1.4, M.compuesto, x, 0, z); caja(pol, 1.2, 1.1, 1.2, i % 2 ? M.blanco : M.crema, x, 0.15, z); } cil(pol, 1.5, 5, M.gris, 66, 1.8, -36); cil(pol, 0.2, 1.4, M.gris, 66, 0.4, -36, 1.5); soldar(pol); g.add(pol);
  const veh = grupo('vehiculos'); for (const [z, c] of [[36, M.blanco], [40, M.rojo], [44, M.blanco], [48, M.gris]]) { const t = camioneta(c); t.position.set(-62, 0, z); veh.add(t); } const cp = camion('plataforma', M.azul); cp.position.set(28, 0, 40); cp.rotation.y = Math.PI; veh.add(cp); soldar(veh); g.add(veh);
  return g;
}

// ---------- Set de fractura ----------
function bombaFractura() {
  const g = camion('bomba', M.rojo);
  caja(g, 3.2, 1.7, 1.9, M.gris, 2.2, 1.4, 0); caja(g, 1.4, 2.3, 2.3, M.grisOsc, 4.4, 1.35, 0); cil(g, 0.16, 1.0, M.aceroOsc, 2, 3.1, 0.6); caja(g, 1.3, 1.1, 1.3, M.aceroOsc, -0.4, 1.4, 0);
  caja(g, 1.9, 1.5, 2.1, M.rojo, -2.5, 1.35, 0); caja(g, 1.1, 1.0, 2.0, M.acero, -4.0, 1.45, 0); for (let i = 0; i < 5; i++) cilX(g, 0.15, 0.25, M.bronce, -4.65, 2.1, -0.8 + i * 0.4); linea(g, [[-4.2, 2.5, 0], [-5.4, 2.4, 0], [-6.4, 1.2, 0]], 0.09, M.acero); cilZ(g, 0.12, 2.2, M.aceroOsc, -4.2, 1.35, 0); return g;
}
function setFractura() {
  const g = grupo(), Z = 34;
  const lug = []; for (let i = 0; i < 26; i++) { const lado = i % 2, k = Math.floor(i / 2); lug.push([-24 + k * 3.7, 0, Z + (lado ? 11 : -11), lado ? -Math.PI / 2 : Math.PI / 2]); }
  g.add(g.userData.bombas = repetir(bombaFractura(), lug, 'bombafrac'));
  const mis = grupo('misil'); caja(mis, 47, 0.4, 2, M.aceroOsc, -2, 0.5, Z); for (const z of [-0.6, 0.6]) cilX(mis, 0.17, 47, M.rojo, -2, 1.4, Z + z); for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { linea(mis, [[-24 + i * 3.7, 1.4, Z + s * 0.6], [-24 + i * 3.7, 1.0, Z + s * 4.4]], 0.08, M.acero); caja(mis, 0.35, 0.35, 0.35, M.azul, -24 + i * 3.7, 1.2, Z + s * 1.6); } linea(mis, [[-25.5, 1.4, Z - 0.6], [-29, 0.5, Z - 0.6], [-29, 0.5, 9], [-20, 0.5, 9]], 0.16, M.rojo); soldar(mis); g.add(mis);
  const zip = grupo('zipper'); caja(zip, 52, 0.25, 1.5, M.aceroOsc, 3, 0.05, 8); cilX(zip, 0.17, 52, M.rojo, 3, 0.8, 8); for (const x of POZOS_X) { cil(zip, 0.3, 2.0, M.acero, x, 0.8, 8); for (const y of [1.2, 2.0]) { caja(zip, 0.6, 0.5, 0.6, M.rojo, x, y, 8); volante(zip, 0.28, M.negro, x + 0.5, y + 0.25, 8); } } soldar(zip); g.add(zip);
  const ble = grupo('mezclador'); const b1 = camion('bomba', M.azul); caja(b1, 3, 1.3, 2.3, M.azul, -3, 1.3, 0); cil(b1, 1.0, 1.6, M.acero, -3.4, 2.6, 0, 1.2); caja(b1, 2, 1.8, 2, M.blanco, 1.2, 1.4, 0); for (const z of [-0.5, 0.5]) { const t = cil(b1, 0.22, 5, M.amarillo, -5.7, 0.6, z); t.rotation.z = -0.55; } b1.position.set(31, 0, Z); ble.add(b1); soldar(ble); g.add(ble);
  const hid = grupo('hidratacion'); const b2 = camion('cisterna', M.azul); b2.position.set(33, 0, Z - 8); hid.add(b2); for (let i = 0; i < 6; i++) { caja(hid, 1.2, 1.2, 1.2, M.blanco, 26 + (i % 3) * 1.5, 0.15, Z + 7 + Math.floor(i / 3) * 1.5); } soldar(hid); g.add(hid);
  const silo = grupo(); cil(silo, 1.75, 9.5, M.blanco, 0, 4.2, 0, 1.75, 20); cil(silo, 0.35, 2.4, M.blanco, 0, 1.8, 0, 1.75, 20); bola(silo, 1.75, M.gris, 0, 13.7, 0).scale.y = 0.25; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; barra(silo, [Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7], [Math.cos(a) * 1.7, 5, Math.sin(a) * 1.7], 0.13, M.aceroOsc); } g.add(repetir(silo, [0, 1, 2, 3, 4, 5].map(i => [45 + (i % 2) * 4.6, 0, Z - 4.6 + Math.floor(i / 2) * 4.6]), 'silos'));
  const cin = grupo('silos'); barra(cin, [45, 1.2, Z], [37.5, 3.2, Z], 0.3, M.amarillo); caja(cin, 1.2, 0.5, 14, M.amarillo, 47.3, 0.9, Z); soldar(cin); g.add(cin);
  const tan = grupo(); caja(tan, 12, 2.7, 2.5, M.verde, 0, 0.35, 0); for (let i = -2; i < 3; i++) caja(tan, 0.12, 2.7, 2.6, M.verde, i * 2.4, 0.35, 0); caja(tan, 0.8, 0.12, 0.8, M.grisOsc, 4, 3.05, 0); barra(tan, [6.1, 0.4, 0.8], [6.1, 3.1, 0.8], 0.04, M.gris); g.add(repetir(tan, [...Array(20)].map((_, i) => [68, 0, -4 + i * 2.8]), 'agua'));
  const pis = grupo('agua'); cil(pis, 19, 3.2, M.aceroOsc, 45, 0, -34, 19, 40); cil(pis, 18.7, 0.05, M.agua, 45, 3.18, -34, 18.7, 40); linea(pis, [[45, 0.4, -15], [45, 0.4, 12], [59, 0.4, 12]], 0.15, M.azul); soldar(pis); g.add(pis);
  const dat = grupo('control'); caja(dat, 10, 2.8, 2.7, M.blanco, -45, 1.1, Z); caja(dat, 4, 1.0, 0.05, M.vidrio, -45, 2.3, Z - 1.38); cabina(dat, -36.5, M.blanco); cil(dat, 0.07, 7, M.gris, -50.5, 1, Z); for (const x of [-49, -47.6]) { rueda(dat, x, Z + 1, 0.5, 0.4); rueda(dat, x, Z - 1, 0.5, 0.4); } persona(dat, -42, 0, Z - 4, M.overol, M.blanco, 3); persona(dat, -40.8, 0, Z - 4.4, M.overol, M.blanco, 2.4); soldar(dat); g.add(dat);
  const wl = grupo('cableado'); const w = camion('cemento', M.celeste); caja(w, 3.4, 2.4, 2.3, M.celeste, -1, 1.3, 0); cilZ(w, 0.85, 1.6, M.acero, -4, 2.3, 0); w.position.set(5, 0, -26); w.rotation.y = -Math.PI / 2; wl.add(w); soldar(wl); g.add(wl);
  const gr = grupo('grua'); caja(gr, 9, 1.2, 2.7, M.amarillo, 18, 0.8, -15); for (const x of [14.5, 16, 20, 21.5]) { rueda(gr, x, -13.8, 0.6, 0.4); rueda(gr, x, -16.2, 0.6, 0.4); } caja(gr, 2.2, 1.6, 1.4, M.vidrio, 16.4, 2, -14.2); caja(gr, 3, 1.5, 2.2, M.amarillo, 18.8, 2, -15); for (const [a, b] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) barra(gr, [18.5 + a, 3.4, -15 + b], [6 + a, 27, -1.2 + b], 0.09, M.amarillo); for (let i = 0; i < 14; i++) { const t = i / 14, u = (i + 1) / 14, L = q => [mezclar(18.5, 6, q), mezclar(3.4, 27, q), mezclar(-15, -1.2, q)]; const p = L(t), q = L(u); barra(gr, [p[0] - 0.35, p[1], p[2]], [q[0] + 0.35, q[1], q[2]], 0.045, M.amarillo); } barra(gr, [5.6, 27, -0.6], [5, 21, 0], 0.03, M.negro); soldar(gr); g.add(gr);
  const lub = grupo('lubricador'); cil(lub, 0.16, 14, M.acero, 5, 6.2, 0); for (const y of [8, 11, 14, 17]) cil(lub, 0.24, 0.35, M.rojo, 5, y, 0); caja(lub, 0.5, 0.7, 0.5, M.bronce, 5, 20.1, 0); aro(lub, 0.35, 0.06, M.acero, 5, 21.1, -0.2, 'x'); linea(lub, [[5, 21.4, -0.4], [5, 2.6, -21.5]], 0.012, M.negro, 5); soldar(lub); g.add(lub);
  const gnc = grupo('gnc'); for (let i = 0; i < 3; i++) { caja(gnc, 12, 2.6, 2.4, M.blanco, -44, 1.1, 47 + i * 3.4); for (let k = 0; k < 4; k++) cilX(gnc, 0.28, 11.8, M.celeste, -44, 1.6 + k * 0.6, 45.75 + i * 3.4); } soldar(gnc); g.add(gnc);
  const gen = grupo('cuadrilla'); [[-8, 14, 0.5], [2, 12, 3], [22, 24, 1], [38, 39, 2], [-20, 20, 0], [12, -8, 4], [58, 20, 1]].forEach(([x, z, a], i) => persona(gen, x, 0, z, i % 2 ? M.overolNar : M.overol, i % 3 ? M.blanco : M.amarillo, a)); soldar(gen); g.add(gen);
  return g;
}

// ---------- Obra civil, sísmica, coiled tubing, ensayo y producción ----------
function maquina(tipo) {
  const g = grupo();
  if (tipo === 'topadora') { for (const s of [-1, 1]) { caja(g, 4.6, 1.1, 0.7, M.negro, 0, 0.05, s * 1.15); } caja(g, 3.6, 1.2, 1.8, M.amarillo, 0.3, 0.9, 0); caja(g, 1.6, 1.4, 1.7, M.vidrio, -0.7, 2.1, 0); caja(g, 1.8, 0.12, 1.9, M.amarillo, -0.7, 3.5, 0); const h = caja(g, 0.25, 1.5, 4.2, M.acero, 3.4, 0.1, 0); h.rotation.z = -0.12; for (const s of [-1, 1]) barra(g, [3.3, 0.6, s * 1.4], [0, 0.7, s * 1.55], 0.12, M.amarillo); }
  if (tipo === 'niveladora') { caja(g, 3, 1.3, 1.8, M.amarillo, -2.8, 1.1, 0); caja(g, 1.5, 1.8, 1.6, M.vidrio, -0.8, 1.4, 0); caja(g, 1.7, 0.12, 1.8, M.amarillo, -0.8, 3.2, 0); barra(g, [-0.5, 2.0, 0], [4.2, 1.7, 0], 0.22, M.amarillo); const h = caja(g, 0.18, 0.75, 4, M.acero, 1.7, 0.1, 0); h.rotation.y = 0.45; aro(g, 0.8, 0.09, M.amarillo, 1.7, 1.1, 0); for (const [x, r] of [[-3.7, 0.7], [-2, 0.7], [4.2, 0.65]]) for (const z of [-1, 1]) rueda(g, x, z, r, 0.4); }
  if (tipo === 'rodillo') { cilZ(g, 0.8, 2.2, M.acero, 2, 0.8, 0, 0.8, 24); caja(g, 2.6, 1.1, 1.8, M.amarillo, -1.4, 0.9, 0); caja(g, 1.3, 1.5, 1.6, M.vidrio, 0, 1.4, 0); caja(g, 1.5, 0.12, 1.8, M.amarillo, 0, 2.9, 0); for (const z of [-1, 1]) { rueda(g, -1.6, z, 0.8, 0.5); barra(g, [2, 0.8, z * 1.2], [0, 1.2, z * 0.9], 0.1, M.amarillo); } }
  if (tipo === 'excavadora') { for (const s of [-1, 1]) caja(g, 4.4, 0.9, 0.7, M.negro, 0, 0.05, s * 1.2); caja(g, 3.4, 1.4, 2.5, M.amarillo, -0.5, 1.2, 0); caja(g, 1.5, 1.6, 1.0, M.vidrio, 0.9, 1.3, 0.8); barra(g, [1, 2.2, -0.3], [4.3, 5.4, -0.3], 0.25, M.amarillo); barra(g, [4.3, 5.4, -0.3], [6.4, 1.6, -0.3], 0.18, M.amarillo); barra(g, [1.6, 1.8, -0.3], [3, 4.5, -0.3], 0.1, M.acero); const c = caja(g, 1.1, 1, 1.2, M.aceroOsc, 6.2, 0.2, -0.3); c.rotation.z = 0.5; }
  return g;
}
function obraCivil() {
  const g = grupo('maquinas'), mov = [];
  for (const [t, x, z, a, vx] of [['topadora', -40, -30, 0, 26], ['niveladora', -10, 22, 0, 34], ['rodillo', 20, 36, 0, 30], ['topadora', 30, -40, Math.PI, -24]]) { const m = movil(soldar(maquina(t))); m.position.set(x, 0, z); m.rotation.y = a; m.userData.ida = { x, vx, a }; g.add(m); mov.push(m); }
  const ex = soldar(maquina('excavadora')); ex.position.set(-9, 0, 5); ex.rotation.y = 0.85; g.add(ex); const vo = soldar(camion('volcador', M.blanco)); vo.position.set(14, 0, -14); vo.rotation.y = 0.3; g.add(vo);
  for (const [x, z] of [[-55, -44], [50, -46], [58, 30], [-62, 20]]) { const c = malla(new THREE.ConeGeometry(6, 3.2, 14), M.tierra); c.position.set(x, 1.6, z); c.castShadow = true; c.receiveShadow = true; g.add(c); }
  const ge = grupo('cuadrilla'); persona(ge, -14, 0, 8, M.overolNar, M.blanco, 1); persona(ge, -12.4, 0, 9, M.overolNar, M.amarillo, 2); soldar(ge); g.add(ge); g.userData.moviles = mov; return g;
}
function sismica() {
  const g = grupo(), v = grupo('vibrador'), t = grupo(); caja(t, 9.4, 1.0, 2.6, M.amarillo, 0, 1.3, 0); caja(t, 2.0, 2.1, 2.4, M.blanco, 3.7, 1.6, 0); caja(t, 0.06, 1, 2, M.vidrio, 4.72, 2.4, 0); caja(t, 2.6, 1.7, 2.3, M.gris, -3, 2.3, 0); for (const x of [-3.2, 3.2]) for (const z of [-1.4, 1.4]) rueda(t, x, z, 0.95, 0.7); caja(t, 2.4, 0.3, 2.0, M.aceroOsc, 0.4, 0.02, 0); for (const z of [-0.7, 0.7]) cil(t, 0.13, 2.6, M.acero, 0.4, 0.3, z); caja(t, 1.4, 0.7, 1.5, M.rojo, 0.4, 2.3, 0);
  v.add(repetir(t, [-1, 0, 1, 2].map(i => [i * 15 - 6, 0, 4]), 'vibrador')); g.add(v);
  const geo = grupo(); cil(geo, 0.22, 0.3, M.naranja, 0, 0, 0, 0.16, 8); const l = []; for (let f = -3; f < 5; f++) for (let i = -30; i < 31; i++) { const x = i * 5, z = f * 22 - 9; l.push([x, altura(x, z) + 0.02, z]); } g.add(repetir(geo, l, 'geofonos'));
  const reg = grupo('registro'); const c = camion('cemento', M.blanco); caja(c, 6, 2.5, 2.4, M.blanco, -1, 1.2, 0); caja(c, 2, 0.8, 0.05, M.vidrio, -1, 2.3, 1.22); cil(c, 0.05, 6, M.gris, -4, 2, 0); c.position.set(-35, 0, 30); c.rotation.y = 0.5; reg.add(c); soldar(reg); g.add(reg); return g;
}
function coiled() {
  const g = grupo(); const c = grupo('coiled'); const t = camion('plataforma', M.verde); caja(t, 0.001, 0.001, 0.001, M.gris); cilZ(t, 2.0, 2.4, M.oxido, -2, 3.9, 0, 2.0, 28); for (const s of [-1, 1]) aro(t, 2.3, 0.12, M.amarillo, -2, 3.9, s * 1.25, 'z', 28); caja(t, 2, 2.4, 2.3, M.blanco, 4.4, 1.5, 0); t.position.set(-26, 0, -4); t.rotation.y = Math.PI; c.add(t);
  caja(c, 1.5, 2.6, 1.5, M.verde, -15, 11.5, 0); for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) barra(c, [-15 + a, 6, b], [-15 + a, 11.5, b], 0.08, M.verde); manguera(c, [[-15, 14, 0], [-15.4, 16.2, 0], [-17.4, 16.6, -0.6], [-20.5, 11, -2.5], [-24, 5.9, -4]], 0.045, M.oxido, 40); manguera(c, [[-15, 14, 0], [-15.4, 16, 0], [-17.2, 16.4, -0.6]], 0.16, M.amarillo, 14); cil(c, 0.2, 5, M.acero, -15, 6, 0); soldar(c); g.add(c);
  const gr = grupo('grua'); caja(gr, 9, 1.2, 2.7, M.amarillo, -4, 0.8, -16); for (const x of [-7.5, -6, -2, -0.5]) { rueda(gr, x, -14.8, 0.6, 0.4); rueda(gr, x, -17.2, 0.6, 0.4); } caja(gr, 3, 1.5, 2.2, M.amarillo, -3, 2, -16); for (const [a, b] of [[-0.3, 0], [0.3, 0], [0, 0.4]]) barra(gr, [-3 + a, 3.4, -16 + b], [-14.6 + a, 24, -0.8 + b], 0.1, M.amarillo); barra(gr, [-15, 24, -0.4], [-15, 14, 0], 0.03, M.negro); soldar(gr); g.add(gr); return g;
}
function ensayo() { // retorno y ensayo: atrapa arena, separador, tanques y antorcha
  const g = grupo(), d = grupo('desarenador'); for (const x of [12, 15]) { cil(d, 0.7, 3.2, M.amarillo, x, 1.2, 14); bola(d, 0.7, M.amarillo, x, 4.4, 14); cil(d, 0.12, 1.2, M.amarillo, x, 0, 14, 0.7); } linea(d, [[-15, 1.2, 1], [-15, 0.4, 14], [11.3, 0.4, 14], [11.3, 3, 14]], 0.09, M.rojo); soldar(d); g.add(d);
  const s = grupo('separador'); cilX(s, 1.2, 7.5, M.gris, 27, 2.2, 14); for (const k of [-1, 1]) bola(s, 1.2, M.gris, 27 + k * 3.75, 2.2, 14).scale.x = 0.5; for (const x of [24.5, 29.5]) caja(s, 0.5, 1.2, 2, M.aceroOsc, x, 0, 14); linea(s, [[15, 3, 14], [21, 3, 14], [23, 2.6, 14]], 0.09, M.rojo); linea(s, [[28, 3.4, 14], [28, 4.4, 14], [34, 4.4, 14], [34, 0.4, 14], [62, 0.4, -40]], 0.1, M.amarillo); cil(s, 0.3, 0.8, M.bronce, 25, 3.3, 14); soldar(s); g.add(s);
  const t = grupo(); caja(t, 12, 2.7, 2.5, M.azul, 0, 0.35, 0); g.add(repetir(t, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [44, 0, 6 + i * 3]), 'tanquesret'));
  const a = grupo('antorcha'); barra(a, [62, 0, -40], [62, 12, -40], 0.16, M.gris); soldar(a); llamarada(a, 62, 12, -40, 1.3); g.add(a); return g;
}
function produccionSup() {
  const g = grupo(), arb = grupo(), m = modeloArbol(1); arb.add(m); g.add(g.userData.arboles = repetir(arb, POZOS_X.map(x => [x, 0, 0]), 'arbolprod'));
  const jau = grupo(); for (const [a, b, c, d] of [[-2.6, -2.6, 2.6, -2.6], [-2.6, 2.6, 2.6, 2.6], [-2.6, -2.6, -2.6, 2.6], [2.6, -2.6, 2.6, 2.6]]) { for (const y of [0.6, 1.2, 1.8]) barra(jau, [a, y, b], [c, y, d], 0.03, M.gris, 5); barra(jau, [a, 0, b], [a, 1.9, b], 0.05, M.gris, 5); } g.add(g.userData.jaulas = repetir(jau, POZOS_X.map(x => [x, 0, 0])));
  const l = grupo('lineas'); for (const x of POZOS_X.slice(0, 4)) linea(l, [[x + 0.9, 1.5, 0], [x + 1.6, 1.5, 0], [x + 1.6, 0.35, 0], [x + 1.6, 0.35, 16 + (x + 15) / 20], [45, 0.35, 16 + (x + 15) / 20]], 0.08, M.gris); soldar(l); g.add(l);
  const s = grupo('separador'); for (const z of [14, 20]) { cilX(s, 1.1, 7, M.blanco, 52, 2.4, z); for (const k of [-1, 1]) bola(s, 1.1, M.blanco, 52 + k * 3.5, 2.4, z).scale.x = 0.5; for (const x of [49.6, 54.4]) caja(s, 0.4, 1.4, 1.8, M.grisOsc, x, 0, z); cil(s, 0.25, 0.7, M.bronce, 50, 3.4, z); linea(s, [[53, 3.4, z], [53, 4.2, z], [58, 4.2, z], [58, 0.4, z]], 0.08, M.amarillo); } caja(s, 13, 0.25, 12, M.hormigon, 52, -0.1, 17); soldar(s); g.add(s);
  const t = grupo('tanques'); for (const z of [-12, -22]) { cil(t, 3.4, 6.5, M.blanco, 58, 0.1, z, 3.4, 28); cil(t, 3.4, 0.7, M.gris, 58, 6.6, z, 0.3, 28); escalera(t, [54, 0, z - 3], [57, 6.6, z - 3.4], 0.8); } for (const [a, b, c, d] of [[50, -30, 66, -30], [50, -4, 66, -4], [50, -30, 50, -4], [66, -30, 66, -4]]) { const L = Math.hypot(c - a, d - b); caja(t, a === c ? 0.8 : L, 0.9, a === c ? L : 0.8, M.tierra, (a + c) / 2, 0, (b + d) / 2); } soldar(t); g.add(t);
  const k = grupo('gaslift'); caja(k, 8, 0.3, 3.4, M.aceroOsc, 34, 0, -22); caja(k, 3, 2, 2.2, M.verde, 32, 0.3, -22); cilX(k, 0.6, 2.4, M.gris, 35.6, 1.3, -22.6); caja(k, 2, 2.6, 3, M.gris, 37, 0.3, -22); linea(k, [[30, 1, -22], [28, 0.35, -22], [28, 0.35, -5], [-15, 0.35, -5]], 0.06, M.amarillo); for (const x of POZOS_X.slice(0, 4)) linea(k, [[x - 0.6, 0.35, -5], [x - 0.6, 0.35, -0.8], [x - 0.6, 0.8, -0.3]], 0.05, M.amarillo); soldar(k); g.add(k);
  const e = grupo('telemetria'); caja(e, 1.6, 2, 0.8, M.gris, -30, 0.2, 8); cil(e, 0.07, 9, M.gris, -31.6, 0, 8); const p = caja(e, 2.4, 0.08, 1.4, M.azul, -33.5, 2, 8); p.rotation.x = 0.7; cil(e, 0.06, 2, M.gris, -33.5, 0, 8); caja(e, 1.2, 1.1, 1.2, M.blanco, -27, 0.2, 8); soldar(e); g.add(e);
  const v = grupo('vehiculos'), c = camioneta(M.blanco); c.position.set(-24, 0, 16); c.rotation.y = 0.4; v.add(c); persona(v, -20, 0, 6, M.overol, M.blanco, 1.5); soldar(v); g.add(v); return g;
}

// ---------- Armado del mundo ----------
function crearSuperficie() {
  const w = new Mundo('afuera', 'Afuera'), E = w.escena, luz = iluminar(E), cie = cielo(); E.add(cie); E.fog = new THREE.Fog(0xd5e0e0, 1600, 7500);
  E.add(terreno(9600, 220, 2048, true), terreno(1330, 150, 2048, false));
  const rio = new THREE.PlaneGeometry(9600, 70, 200, 1).rotateX(-Math.PI / 2), rp = rio.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i); rp.setZ(i, rp.getZ(i) + rioZ(x)); rp.setY(i, altura(x, rioZ(x)) + 7); } rio.computeVertexNormals(); E.add(malla(rio, M.agua));
  // jarillas
  const rnd = azar(5), jar = grupo(); for (const [x, y, z, r] of [[0, .35, 0, .5], [.4, .3, .2, .36], [-.35, .28, .25, .38], [.05, .3, -.4, .34]]) { const b = malla(new THREE.IcosahedronGeometry(r, 0), M.arbusto); b.position.set(x, y, z); jar.add(b); }
  const lj = []; while (lj.length < 5200) { const a = rnd() * 6.283, d = 100 + rnd() ** 1.6 * 620, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 100 && Math.abs(z) < 76) continue; if (Math.abs(x) < 16 && z > 0 && z < 430) continue; lj.push([x, altura(x, z), z, rnd() * 6, 0.7 + rnd() * 1.5]); }
  const arb = repetir(jar, lj); arb.traverse(o => o.castShadow = false); E.add(arb);
  const ala = grupo(); cil(ala, 0.25, 3, M.oxido, 0, 0, 0); const cop = malla(new THREE.ConeGeometry(1.7, 13, 7), M.alamo); cop.position.y = 8.5; ala.add(cop); const la = []; for (let i = 0; i < 700; i++) { const x = -4200 + rnd() * 8400, z = rioZ(x) + (rnd() < 0.5 ? -1 : 1) * (60 + rnd() * 150); la.push([x, altura(x, z), z, 0, 0.8 + rnd() * 0.7]); } E.add(repetir(ala, la));
  const cas = grupo(); caja(cas, 9, 3.4, 8, M.blanco); caja(cas, 9.6, 0.4, 8.6, M.rojo, 0, 3.4, 0); const lc = []; for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) { if (rnd() < 0.18) continue; const x = 2350 + i * 26, z = 1690 + j * 26; lc.push([x, altura(x, z), z, 0, 0.8 + rnd() * 0.5]); } const pueblo = repetir(cas, lc, 'anelo'); E.add(pueblo);
  // locaciones vecinas: tanques y árboles; tres con equipo de perforación
  const vec = grupo('vecinas'); LOCACIONES.forEach(([x, z], i) => { const y = H0[i]; for (let k = 0; k < 4; k++) { cil(vec, 0.5, 3, M.rojo, x - 15 + k * 10, y, z, 0.5, 6); } cil(vec, 5, 7, M.blanco, x + 50, y, z - 20, 5, 14); cil(vec, 5, 7, M.blanco, x + 50, y, z - 34, 5, 14); if (i % 4 === 0) { caja(vec, 13, 9, 12, M.azul, x, y, z); for (const s of [-1, 1]) for (const q of [-1, 1]) barra(vec, [x + s * 3.4, y + 9, z + q * 3], [x + s, y + 52, z + q], 0.35, M.rojo, 4); for (let k = 1; k < 9; k++) caja(vec, 6 - k * 0.45, 0.3, 5.4 - k * 0.4, M.blanco, x, y + 9 + k * 4.8, z); caja(vec, 40, 3, 14, M.grisOsc, x + 32, y, z + 24); } }); soldar(vec, false); E.add(vec);

  // locación: carpeta, antepozo, bocas de pozo
  const loc = grupo('locacion'); caja(loc, 174, 0.5, 126, M.calcareo, 0, -0.5, 0); for (const [a, b, x, z] of [[176, 1.4, 0, -63], [176, 1.4, 0, 63], [1.4, 126, -87, 0], [1.4, 126, 87, 0]]) caja(loc, a, 0.8, b, M.tierra, x, -0.1, z); soldar(loc); E.add(loc);
  const memb = grupo('membrana'); caja(memb, 34, 0.04, 36, M.membrana, 50, 0.01, -26); soldar(memb); E.add(memb);
  const bocas = grupo('antepozo'); for (const x of POZOS_X.slice(0, 4)) { for (const [a, b, c, d] of [[2.8, 0.25, 0, -1.4], [2.8, 0.25, 0, 1.4], [0.25, 2.8, -1.4, 0], [0.25, 2.8, 1.4, 0]]) caja(bocas, a, 0.18, b, M.hormigon, x + c, 0, d); caja(bocas, 2.6, 0.03, 2.6, M.negro, x, 0.005, 0); cil(bocas, 0.27, 0.7, M.aceroOsc, x, 0, 0); } soldar(bocas); E.add(bocas);
  const cab = grupo(); const ma = modeloCabezal(0.8); cab.add(ma); const cabezales = repetir(cab, POZOS_X.map(x => [x, 0, 0]), 'cabezal'); E.add(cabezales);
  const af = grupo(); af.add(modeloArbolFrac(1)); const arbF = repetir(af, POZOS_X.map(x => [x, 0, 0]), 'arbolfrac'); E.add(arbF);
  const luces = grupo(); caja(luces, 1.6, 1, 1.2, M.amarillo, 0, 0.4, 0); cil(luces, 0.07, 8.5, M.gris, 0, 1.4, 0); for (const s of [-0.5, 0.5]) for (const y of [9.4, 9.9]) caja(luces, 0.6, 0.4, 0.15, M.lampara, s, y, 0.1); const torres = repetir(luces, [[-60, 0, -52], [60, 0, -54], [78, 0, 55], [-60, 0, 56], [0, 0, 56], [-30, 0, -34]], 'iluminacion'); E.add(torres);
  const focos = [[0, 34, 12], [48, 20, -24], [-38, 18, 20], [20, 22, 34]].map(p => { const l = new THREE.PointLight(0xffe3b0, 0, 170, 1.4); l.position.set(...p); E.add(l); return l; });
  const cart = grupo('cartel'); cartel(cart, 'LOMA CAMPANA\nLocación de estudio\nUso obligatorio de casco, anteojos y calzado', 6, 3.4, -14, 2.8, 66); for (const x of [-16.6, -11.4]) barra(cart, [x, 0, 65.9], [x, 4.4, 65.9], 0.08, M.gris); E.add(cart);

  const rig = equipoPerforacion(), aux = auxiliares(), fra = setFractura(), obr = obraCivil(), sis = sismica(), ct = coiled(), ens = ensayo(), pro = produccionSup();
  E.add(rig, aux, fra, obr, sis, ct, ens, pro);
  // camiones en movimiento por el camino de acceso
  const ruta = new THREE.CatmullRomCurve3([[60, 900], [35, 640], [10, 420], [2, 240], [0, 90], [6, 58]].map(([x, z]) => V(x, altura(x, z) + 0.1, z))), circ = ['tolva', 'cisterna', 'tolva', 'tolva', 'plataforma'].map((t, i) => { const c = movil(soldar(camion(t, [M.blanco, M.azul, M.rojo, M.celeste, M.blanco][i]))); c.userData.ficha = t === 'cisterna' ? 'cisterna' : t === 'tolva' ? 'camionarena' : 'vehiculos'; E.add(c); return c; });
  const llamas = []; E.traverse(o => { if (o.userData.llama) llamas.push(o); });

  w.partes = { rig, aux, fra, obr, sis, ct, ens, pro, cabezales, arbF, loc, bocas, memb };
  let est = {}, noche = false; const ALREDOR = { piso: [[13, 17, 17], [0, 12, 0]], mastil: [[52, 40, 62], [2, 26, 0]], bop: [[7, 4.2, 10], [0, 3.4, 0]] };
  w.aplicar = (e) => {
    est = e; const f = e.fase, n = e.c.d.pozos;
    sis.visible = f === 'sismica'; obr.visible = f === 'obra'; loc.visible = bocas.visible = f !== 'sismica'; memb.visible = ['dtm', 'perf', 'mover'].includes(f); cart.visible = f !== 'sismica';
    const rigOn = ['dtm', 'perf', 'mover'].includes(f); rig.visible = aux.visible = rigOn; torres.visible = !['sismica', 'prod', 'obra'].includes(f);
    fra.visible = f === 'frac'; ct.visible = f === 'ct'; ens.visible = f === 'flow' || f === 'ct'; pro.visible = f === 'prod' || f === 'vista';
    cuantos(fra.userData.bombas, e.c.fra.bombas); cuantos(pro.userData.arboles, n); cuantos(pro.userData.jaulas, n);
    arbF.visible = ['frac', 'ct', 'flow'].includes(f); cuantos(arbF, n);
    cabezales.visible = f === 'mover' || (f === 'perf' && e.pozo > 0); cuantos(cabezales, f === 'mover' ? Math.floor(e.p * (n - 1) + 1) : e.pozo);
    if (rigOn) {
      const u = rig.userData, alza = f === 'dtm' ? suave(0.35, 0.85, e.p) : 1; u.mastil.rotation.x = (1 - alza) * Math.PI / 2 * 0.98; u.top.visible = u.parada.visible = alza > 0.99; u.gente.visible = alza > 0.99; u.bop.visible = f !== 'dtm' && e.conBop !== false;
      const paso = e.p * (n - 1), i = Math.min(n - 2, Math.floor(paso)); rig.position.x = f === 'mover' && n > 1 ? mezclar(POZOS_X[i], POZOS_X[i + 1], suave(0.55, 0.95, paso - i)) : POZOS_X[0]; aux.children.forEach((o, k) => o.visible = f !== 'dtm' || e.p > 0.1 + k * 0.06);
      for (const [k, v] of Object.entries(ALREDOR)) w.vistas[k] = v.map(([x, y, z]) => [x + rig.position.x, y, z]); // estas vistas siguen al equipo cuando camina
    }
  };
  w.noche = v => {
    noche = v; const cie1 = cie.material.uniforms; cie1.alto.value.set(v ? 0x0a1322 : 0x4f93c9); cie1.bajo.value.set(v ? 0x2b3546 : 0xdbe6e6); E.fog.color.set(v ? 0x222b39 : 0xd5e0e0);
    luz.hemi.intensity = v ? 0.22 : 1.15; luz.sol.intensity = v ? 0.3 : 2.7; luz.sol.color.set(v ? 0x9db8e0 : 0xfff1d8); M.lampara.emissiveIntensity = v ? 5 : 0.15; focos.forEach(l => l.intensity = v ? 210 : 0); E.environmentIntensity = v ? 0.08 : 0.45;
  };
  w.animar = (t) => {
    if (rig.visible) { const u = rig.userData, z = (t * 0.045) % 1; u.top.position.set(0, u.P + (z < 0.82 ? mezclar(29, 3.2, z / 0.82) : mezclar(3.2, 29, (z - 0.82) / 0.18)), 0); u.top.children.forEach(h => { if (h.userData.ficha === 'sarta') h.rotation.y = t * 6; }); u.mastil.children.forEach(h => { if (h.userData.bandera) h.rotation.y = Math.sin(t * 2.3) * 0.16; }); }
    llamas.forEach((l, i) => { l.scale.set(1 + Math.sin(t * 13 + i) * 0.13, 1 + Math.sin(t * 9 + i * 2) * 0.2 + Math.sin(t * 23) * 0.08, 1); l.rotation.z = Math.sin(t * 3 + i) * 0.13 - 0.12; });
    if (obr.visible) obr.userData.moviles.forEach((m, i) => { const q = m.userData.ida, s = (Math.sin(t * 0.25 + i * 1.7) + 1) / 2; m.position.x = q.x + q.vx * s; });
    circ.forEach((c, i) => { const on = ['frac', 'perf', 'obra', 'flow'].includes(est.fase) && (est.fase === 'frac' || i < 2); c.visible = on; if (!on) return; const u = (t * 0.018 + i * 0.2) % 1, ida = u < 0.5, k = ida ? u * 2 : 2 - u * 2, p = ruta.getPointAt(k), q = ruta.getTangentAt(k); c.position.copy(p).add(V(ida ? -3 : 3, 0, 0)); c.rotation.y = Math.atan2(-q.z, q.x) + (ida ? 0 : Math.PI); });
    if (sis.visible) sis.children[0].position.y = Math.abs(Math.sin(t * 28)) * 0.05;
  };

  const F = (...f) => e => f.includes(e.fase);
  w.vistas = { aerea: [[620, 520, 980], [0, 0, -120]], locacion: [[78, 62, 118], [4, 8, 2]], sismica: [[42, 26, 58], [4, 0, 0]], piso: [[13, 17, 17], [0, 12, 0]], mastil: [[52, 40, 62], [2, 26, 0]], lodo: [[24, 15, 0], [48, 2, -24]], bop: [[7, 4.2, 10], [0, 3.4, 0]], frac: [[-52, 38, 84], [6, 2, 22]], bombas: [[-32, 12, 58], [-4, 2, 34]], bocas: [[-3, 9, 20], [6, 3, 1]], prod: [[-32, 26, 48], [14, 1, 2]], arboles: [[-8, 5, 13], [-3, 1.8, 0]], ct: [[-46, 22, 34], [-14, 7, 0]], ensayo: [[2, 22, 48], [28, 2, 8]], valle: [[-900, 380, -900], [500, 0, 1400]] };
  const R = (...a) => w.rotulo(...a);
  R('Locación en estudio', [0, 26, 0], 'locacion', F('vista'), 3); R('Río Neuquén', [300, 10, 2150], 'rio', F('vista', 'prod'), 2); R('Añelo', [2650, 30, 1800], 'anelo', F('vista', 'prod'), 2); R('Barda colorada', [-200, 90, -1900], 'barda', F('vista'), 1); R('Locación vecina', [900, 40, -760], 'vecinas', F('vista'), 1); R('Locación vecina', [-1500, 70, -520], 'vecinas', F('vista'), 1);
  R('Camiones vibradores', [2, 6, 4], 'vibrador', F('sismica'), 3); R('Líneas de geófonos', [30, 2, 35], 'geofonos', F('sismica'), 2); R('Camión registrador', [-35, 6, 30], 'registro', F('sismica'), 2);
  R('Antepozos', [-5, 1.5, 0], 'antepozo', F('obra', 'dtm'), 3); R('Motoniveladora', () => obr.userData.moviles[1].position.clone().add(V(0, 5, 0)), 'maquinas', F('obra'), 2); R('Topadora', () => obr.userData.moviles[0].position.clone().add(V(0, 5, 0)), 'maquinas', F('obra'), 1); R('Rodillo compactador', () => obr.userData.moviles[2].position.clone().add(V(0, 5, 0)), 'maquinas', F('obra'), 1); R('Suelo calcáreo compactado', [50, 0.5, 10], 'locacion', F('obra'), 2);
  const rx = (x, y, z) => () => V(rig.position.x + x, y, z), P = F('perf', 'mover'), D = F('perf', 'dtm', 'mover');
  R('Mástil', rx(0, 44, 0), 'mastil', P, 3); R('Top drive', () => rig.userData.top.position.clone().add(V(rig.position.x + 1.5, 3, 0)), 'topdrive', P, 3); R('Piso de enganche', rx(3, 36, 4), 'mastil', P, 1); R('Mesa y cuñas', rx(1.5, 10.6, 1.5), 'mesa', P, 2); R('Cabina del perforador', rx(-5, 12.6, -1.6), 'cabina', P, 2); R('BOP', rx(1.5, 4.5, 2), 'bop', e => P(e) && e.conBop !== false, 3); R('Subestructura caminante', rx(-6.5, 3, 6), 'subestructura', D, 2); R('Planchada y tubos', rx(5, 2.4, 19), 'planchada', D, 2); R('Malacate', rx(2, 12, -4.4), 'malacate', P, 1); R('Barras paradas', rx(-2.4, 24, 3.2), 'sarta', P, 1);
  R('Piletas de lodo', [52, 3.6, -16], 'piletas', D, 2); R('Zarandas', [46, 5.2, -28], 'zaranda', D, 2); R('Control de sólidos', [54, 5.4, -25], 'solidos', D, 1); R('Bombas de lodo', [27, 3.8, -40], 'bombalodo', D, 2); R('Generadores', [2, 4.8, -48], 'generadores', D, 2); R('Silos de cemento', [-37, 10, -30], 'cementacion', D, 2); R('Manifold de ahogo', [30, 2.6, -20], 'manifold', D, 1); R('Acumulador de la BOP', [-26, 2.4, -12], 'acumulador', D, 1); R('Antorcha', [70, 13, -56], 'antorcha', D, 1); R('Oficinas y laboratorio', [-70, 5, -8], 'trailers', D, 1); R('Baritina y aditivos', [68, 3, -26], 'quimicos', D, 1);
  const Q = F('frac'); R('Bombas de fractura', [-14, 5, 46], 'bombafrac', Q, 3); R('Misil: une todas las bombas', [6, 2.6, 34], 'misil', Q, 2); R('Mezclador', [31, 5, 34], 'mezclador', Q, 2); R('Silos de arena', [47, 15, 34], 'silos', Q, 3); R('Hidratación y aditivos', [33, 5, 26], 'hidratacion', Q, 1); R('Tanques de agua', [68, 4, 26], 'agua', Q, 2); R('Pileta de agua', [45, 4, -34], 'agua', Q, 2); R('Cabina de control', [-45, 5, 34], 'control', Q, 2); R('Árbol de fractura', [-15, 6.2, 0], 'arbolfrac', F('frac', 'ct', 'flow'), 3); R('Manifold zipper', [-5, 3.4, 8], 'zipper', Q, 2); R('Unidad de cable', [5, 4.6, -26], 'cableado', Q, 2); R('Lubricador', [5, 17, 0], 'lubricador', Q, 2); R('Grúa', [12, 16, -8], 'grua', F('frac'), 1); R('Gas para los motores', [-44, 4.5, 50], 'gnc', Q, 1);
  R('Carrete de coiled tubing', [-24, 7, -4], 'coiled', F('ct'), 3); R('Inyector', [-15, 14.6, 0], 'coiled', F('ct'), 2); R('Atrapa arena', [13.5, 6, 14], 'desarenador', F('flow', 'ct'), 2); R('Separador de ensayo', [27, 4.4, 14], 'separador', F('flow', 'ct'), 3); R('Tanques de retorno', [44, 4, 16], 'tanquesret', F('flow', 'ct'), 2); R('Antorcha', [62, 17, -40], 'antorcha', F('flow', 'ct'), 1);
  const O = F('prod'); R('Árboles de producción', [-15, 4, 0], 'arbolprod', O, 3); R('Separadores', [52, 5, 17], 'separador', O, 2); R('Tanques', [58, 8.4, -16], 'tanques', O, 2); R('Compresor de gas lift', [34, 4, -22], 'gaslift', O, 2); R('Líneas de conducción', [14, 1.2, 16], 'lineas', O, 1); R('Telemetría', [-30, 5, 8], 'telemetria', O, 1);
  return w;
}
