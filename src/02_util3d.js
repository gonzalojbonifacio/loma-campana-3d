// Herramientas 3D: materiales, formas básicas, soldado de mallas, ruido y texturas dibujadas a mano.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mezclar = (a, b, t) => a + (b - a) * t;
const acotar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = acotar((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const tramo = (p, a, b) => acotar((p - a) / (b - a)); // avance local entre a y b

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...o });
const PUNTO = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 15, 0, 7); x.fill(); return new THREE.CanvasTexture(c); })(); // para que las partículas sean redondas
const M = {
  acero: mat(0xa9b1b5, { metalness: 0.75, roughness: 0.36 }),
  aceroOsc: mat(0x565d61, { metalness: 0.7, roughness: 0.45 }),
  oxido: mat(0x7c5a45, { metalness: 0.45, roughness: 0.65 }),
  bronce: mat(0xb98a4a, { metalness: 0.8, roughness: 0.35 }),
  carburo: mat(0x2a2d30, { metalness: 0.6, roughness: 0.22 }),
  blanco: mat(0xeef0ee), crema: mat(0xe3dcc8), gris: mat(0x8f9698), grisOsc: mat(0x4a5053), negro: mat(0x1c1f21),
  rojo: mat(0xb8321f, { roughness: 0.5 }), azul: mat(0x1f5f9e, { roughness: 0.5 }), celeste: mat(0x6fb0d8, { roughness: 0.5 }),
  amarillo: mat(0xe9b31a, { roughness: 0.5 }), naranja: mat(0xdf6a1f, { roughness: 0.55 }), verde: mat(0x2f7a4d, { roughness: 0.55 }),
  goma: mat(0x191a1b, { roughness: 0.92 }), hormigon: mat(0xb9b6ad, { roughness: 0.95 }), cemento: mat(0x9b9c98, { roughness: 0.95 }),
  vidrio: mat(0x22343f, { roughness: 0.12, metalness: 0.5 }), calcareo: mat(0xcdbb98, { roughness: 1 }), tierra: mat(0xa98660, { roughness: 1 }),
  membrana: mat(0x26292b, { roughness: 0.6 }), arena: mat(0xe2cf9f, { roughness: 1 }), agua: mat(0x3d8fb8, { roughness: 0.12, metalness: 0.1 }),
  lodo: mat(0x7a5a38, { roughness: 0.35 }), petroleo: mat(0x120d09, { roughness: 0.12, metalness: 0.2 }), compuesto: mat(0xd8c98f, { roughness: 0.6 }),
  piel: mat(0xb98763), overol: mat(0x2b4d78), overolNar: mat(0xd2611e), arbusto: mat(0x5e5f3d, { roughness: 1 }), alamo: mat(0x4e6b34, { roughness: 1 }),
  lampara: mat(0xfff3d0, { emissive: 0xffe2a0, emissiveIntensity: 0.15 }),
  llama: new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.85, depthWrite: false }),
  llama2: new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, depthWrite: false }),
};

const grupo = (ficha) => { const g = new THREE.Group(); if (ficha) g.userData.ficha = ficha; return g; };
const poner = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const malla = (geo, m) => new THREE.Mesh(geo, m);

// caja y cil reciben la altura de su BASE, que es como se piensa al apoyar cosas en el suelo
const caja = (g, w, h, d, m, x = 0, y = 0, z = 0, ry = 0) => poner(g, malla(new THREE.BoxGeometry(w, h, d), m), x, y + h / 2, z, 0, ry, 0);
const cil = (g, r, h, m, x = 0, y = 0, z = 0, r2 = r, seg = 18) => poner(g, malla(new THREE.CylinderGeometry(r2, r, h, seg), m), x, y + h / 2, z);
const cilX = (g, r, l, m, x = 0, y = 0, z = 0, r2 = r, seg = 18) => poner(g, malla(new THREE.CylinderGeometry(r2, r, l, seg), m), x, y, z, 0, 0, -Math.PI / 2);
const cilZ = (g, r, l, m, x = 0, y = 0, z = 0, r2 = r, seg = 18) => poner(g, malla(new THREE.CylinderGeometry(r2, r, l, seg), m), x, y, z, Math.PI / 2, 0, 0);
const bola = (g, r, m, x = 0, y = 0, z = 0, seg = 14) => poner(g, malla(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), m), x, y, z);
const aro = (g, r, gr, m, x = 0, y = 0, z = 0, eje = 'y', seg = 24) => poner(g, malla(new THREE.TorusGeometry(r, gr, 8, seg), m), x, y, z, eje === 'y' ? Math.PI / 2 : 0, eje === 'x' ? Math.PI / 2 : 0, 0);
function barra(g, a, b, r, m, seg = 6) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A);
  const c = malla(new THREE.CylinderGeometry(r, r, d.length(), seg), m);
  c.position.copy(A).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  g.add(c); return c;
}
// Cañería con codos: une los puntos con tramos rectos y esferas
function linea(g, pts, r, m, seg = 8) {
  for (let i = 0; i < pts.length - 1; i++) { barra(g, pts[i], pts[i + 1], r, m, seg); if (i) bola(g, r * 1.12, m, ...pts[i], 8); }
}
const manguera = (g, pts, r, m, n = 24) => { const t = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7), m); g.add(t); return t; };
// Volante de válvula
function volante(g, r, m, x, y, z, eje = 'x') {
  aro(g, r, r * 0.12, m, x, y, z, eje, 18);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a) * r, s = Math.sin(a) * r;
    if (eje === 'x') barra(g, [x, y - c, z - s], [x, y + c, z + s], r * 0.08, m); else barra(g, [x - c, y - s, z], [x + c, y + s, z], r * 0.08, m);
  }
}
// Brida con espárragos, eje vertical
function brida(g, r, h, m, x, y, z, n = 12) {
  cil(g, r, h, m, x, y, z, r, 24);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; cil(g, r * 0.07, h * 1.9, M.aceroOsc, x + Math.cos(a) * r * 0.84, y - h * 0.45, z + Math.sin(a) * r * 0.84, r * 0.07, 6); }
}
const baranda = (g, x1, z1, x2, z2, y, m = M.amarillo) => {
  const l = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(l / 2));
  for (let i = 0; i <= n; i++) { const t = i / n, x = mezclar(x1, x2, t), z = mezclar(z1, z2, t); barra(g, [x, y, z], [x, y + 1.1, z], 0.035, m, 5); }
  for (const h of [0.55, 1.1]) barra(g, [x1, y + h, z1], [x2, y + h, z2], 0.035, m, 5);
};
function escalera(g, a, b, ancho, m = M.grisOsc) {
  const n = Math.max(3, Math.round((b[1] - a[1]) / 0.35)), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, px = -dz / L * ancho / 2, pz = dx / L * ancho / 2;
  for (const s of [-1, 1]) { barra(g, [a[0] + px * s, a[1], a[2] + pz * s], [b[0] + px * s, b[1], b[2] + pz * s], 0.07, m, 5); barra(g, [a[0] + px * s, a[1] + 1, a[2] + pz * s], [b[0] + px * s, b[1] + 1, b[2] + pz * s], 0.035, M.amarillo, 5); }
  for (let i = 1; i < n; i++) { const t = i / n; caja(g, Math.abs(px) * 2 + 0.25, 0.05, Math.abs(pz) * 2 + 0.25, m, a[0] + dx * t, mezclar(a[1], b[1], t), a[2] + dz * t); }
}

// Une todas las mallas de un grupo que comparten material. Baja muchísimo el trabajo de la placa de video.
// No toca lo que se mueve (userData.movil) ni subgrupos con ficha propia.
function soldar(g, sombra = true) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), por = new Map(), borrar = [];
  const rec = o => {
    for (const h of o.children) {
      if (h.userData.movil || (h.userData.ficha && h !== g)) continue;
      if (h.isMesh && !h.isInstancedMesh) {
        const geo = (h.geometry.index ? h.geometry.toNonIndexed() : h.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, h.matrixWorld));
        for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
        if (!por.has(h.material)) por.set(h.material, []);
        por.get(h.material).push(geo); borrar.push(h);
      }
      rec(h);
    }
  };
  rec(g);
  borrar.forEach(h => { h.removeFromParent(); h.geometry.dispose(); });
  for (const [m, geos] of por) {
    const u = malla(mergeGeometries(geos), m);
    u.castShadow = sombra && !m.transparent; u.receiveShadow = sombra; g.add(u);
  }
  return g;
}
const movil = o => { o.userData.movil = true; return o; };
const sombras = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

// ---------- Azar repetible y ruido ----------
function azar(semilla) { let s = semilla >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return mezclar(mezclar(hash2(xi, yi), hash2(xi + 1, yi), u), mezclar(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
const fbm = (x, y, n = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * ruido(x, y); t += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; } return s / t; };

// ---------- Texturas de roca: usan los símbolos litológicos clásicos de los perfiles geológicos ----------
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function textura(c, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const ROCAS = {
  neuquen: { base: '#b5553a', tinta: '#8c3a25', tipo: 'arenisca', txt: 'Areniscas y arcilitas rojas' },
  rayoso: { base: '#c98f6a', tinta: '#8f5a3b', tipo: 'evaporita', txt: 'Arcilitas, areniscas y evaporitas' },
  centenario: { base: '#d3b57c', tinta: '#94753c', tipo: 'arenisca', txt: 'Areniscas y arcilitas' },
  mulichinco: { base: '#c3b48f', tinta: '#857650', tipo: 'arenisca', txt: 'Areniscas y calizas' },
  quintuco: { base: '#a9b8b4', tinta: '#5f726d', tipo: 'caliza', txt: 'Calizas con fisuras naturales' },
  vacamuerta: { base: '#34302e', tinta: '#151312', tipo: 'lutita', txt: 'Margas y fangolitas negras con materia orgánica' },
  catriel: { base: '#dcb45a', tinta: '#a77f2a', tipo: 'eolica', txt: 'Areniscas eólicas' },
};
function dibujarRoca(id) {
  const r = ROCAS[id], rnd = azar(id.length * 977 + id.charCodeAt(0));
  return lienzo(512, 512, (x, w, h) => {
    x.fillStyle = r.base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; const s = 2 + rnd() * 12; x.fillRect(rnd() * w, rnd() * h, s * 3, s * 0.5); }
    x.strokeStyle = x.fillStyle = r.tinta;
    if (r.tipo === 'arenisca') {
      x.globalAlpha = 0.55; for (let i = 0; i < 900; i++) { x.beginPath(); x.arc(rnd() * w, rnd() * h, 1.4 + rnd() * 1.6, 0, 7); x.fill(); }
      x.globalAlpha = 0.5; x.lineWidth = 3; for (let y = 64; y < h; y += 128) { x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y - 8, w * .6, y + 8, w, y); x.stroke(); }
    } else if (r.tipo === 'caliza') {
      x.globalAlpha = 0.75; x.lineWidth = 3;
      for (let f = 0; f < 8; f++) { const y = f * 64; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let c = 0; c < 4; c++) { const X = c * 128 + (f % 2) * 64; x.beginPath(); x.moveTo(X, y); x.lineTo(X, y + 64); x.stroke(); } }
      x.lineWidth = 2; x.globalAlpha = 0.6; for (let i = 0; i < 9; i++) { let X = rnd() * w, Y = rnd() * h; x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 5; k++) { X += rnd() * 26 - 13; Y += 18; x.lineTo(X, Y); } x.stroke(); }
    } else if (r.tipo === 'evaporita') {
      x.globalAlpha = 0.6; x.lineWidth = 3; for (let f = 0; f < 8; f++) for (let c = 0; c < 6; c++) { const X = c * 86 + (f % 2) * 43 + 14, Y = f * 64 + 30; if (f % 3) { x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 34, Y); x.stroke(); } else { x.beginPath(); x.moveTo(X, Y - 8); x.lineTo(X + 16, Y + 8); x.moveTo(X + 16, Y - 8); x.lineTo(X, Y + 8); x.stroke(); } }
    } else if (r.tipo === 'eolica') {
      x.globalAlpha = 0.45; x.lineWidth = 2; for (let b = 0; b < 4; b++) for (let i = -4; i < 22; i++) { x.beginPath(); x.moveTo(i * 30, b * 128); x.quadraticCurveTo(i * 30 + 60, b * 128 + 90, i * 30 + 150, b * 128 + 126); x.stroke(); }
    } else {
      for (let y = 0; y < h; y += 5) { x.globalAlpha = 0.25 + rnd() * 0.5; x.fillStyle = rnd() < 0.25 ? '#5a534e' : r.tinta; x.fillRect(0, y, w, 1 + rnd() * 2.5); }
      x.globalAlpha = 0.8; x.fillStyle = '#cfc8ba'; for (const y of [92, 296, 431]) { x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 16; k++) x.lineTo(k * 32, y + Math.sin(k * Math.PI / 4) * 2.5); for (let k = 16; k >= 0; k--) x.lineTo(k * 32, y + 5 + Math.sin(k * Math.PI / 4) * 2.5); x.fill(); } // venillas "beef"
      x.fillStyle = '#8a8172'; for (const [X, Y] of [[120, 380], [390, 470], [300, 200]]) { x.beginPath(); x.ellipse(X, Y, 34, 13, 0, 0, 7); x.fill(); } // nódulos carbonáticos
      x.fillStyle = '#b7ab8c'; x.globalAlpha = 0.6; x.fillRect(0, 236, w, 3); x.fillRect(0, 160, w, 2);                                     // cenizas volcánicas
    }
    x.globalAlpha = 1;
  });
}
const lienzoRoca = {}; const rocaLienzo = id => lienzoRoca[id] ||= dibujarRoca(id);

// ---------- Caño barrido por una curva plana, cortado al medio para ver adentro ----------
// camino(s) devuelve {p, n}: posición y normal en el plano. Los triángulos quedan ordenados
// a lo largo de s, así se puede mostrar solo un tramo con mostrar(malla, sA, sB).
function cañoPlano(camino, s0, s1, ri, ro, m, { cortado = true, pasos = 0, arco = 24, escalaUV = 20 } = {}) {
  const n = pasos || Math.max(2, Math.ceil((s1 - s0) / 1.2));
  const a0 = cortado ? Math.PI / 2 : 0, a1 = cortado ? Math.PI * 1.5 : Math.PI * 2;
  // perfil cerrado de la sección: borde externo ida, interno vuelta
  const perfil = [];
  for (let i = 0; i <= arco; i++) { const a = mezclar(a0, a1, i / arco); perfil.push([Math.cos(a) * ro, Math.sin(a) * ro, Math.cos(a), Math.sin(a)]); }
  if (cortado) {
    if (ri > 0) {
      perfil.push([0, -ro, 1, 0], [0, -ri, 1, 0]);
      for (let i = arco; i >= 0; i--) { const a = mezclar(a0, a1, i / arco); perfil.push([Math.cos(a) * ri, Math.sin(a) * ri, -Math.cos(a), -Math.sin(a)]); }
      perfil.push([0, ri, 1, 0], [0, ro, 1, 0]);
    } else perfil.push([0, -ro, 1, 0], [0, ro, 1, 0]);
  }
  const K = perfil.length, pos = [], nor = [], uv = [], idx = [];
  for (let j = 0; j <= n; j++) {
    const s = mezclar(s0, s1, j / n), c = camino(s);
    for (const [bz, bn, nz, nn] of perfil) {
      pos.push(c.p.x + c.n.x * bn, c.p.y + c.n.y * bn, c.p.z + bz);
      nor.push(c.n.x * nn, c.n.y * nn, nz); uv.push((c.p.x + c.n.x * bn) / escalaUV, (c.p.y + c.n.y * bn) / escalaUV);
    }
  }
  const saltos = new Set(cortado ? (ri > 0 ? [arco, arco + 2, arco + 2 + arco + 1] : [arco]) : []);
  let porPaso = 0;
  for (let j = 0; j < n; j++) {
    let c = 0;
    for (let k = 0; k < K - 1; k++) { if (saltos.has(k)) continue; const a = j * K + k, b = a + 1, d = a + K, e = d + 1; idx.push(a, d, b, b, d, e); c += 6; }
    porPaso = c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const o = malla(g, m); o.userData.barrido = { s0, s1, n, porPaso }; return o;
}
function mostrar(o, sA, sB) {
  const { s0, s1, n, porPaso } = o.userData.barrido;
  const a = Math.round(acotar((sA - s0) / (s1 - s0)) * n), b = Math.round(acotar((sB - s0) / (s1 - s0)) * n);
  o.visible = b > a; o.geometry.setDrawRange(a * porPaso, (b - a) * porPaso);
}

// ---------- Vehículos y personas ----------
function rueda(g, x, z, r = 0.52, a = 0.3) { cilZ(g, r, a, M.goma, x, r, z, r, 16); cilZ(g, r * 0.5, a + 0.02, M.gris, x, r, z, r * 0.5, 10); }
function cabina(g, x, color) { // trompa hacia +x
  caja(g, 2.0, 2.3, 2.45, color, x - 1.7, 1.0, 0); caja(g, 1.7, 1.3, 2.0, color, x, 1.0, 0); caja(g, 0.1, 0.9, 1.6, M.aceroOsc, x + 0.86, 1.2, 0);
  caja(g, 0.06, 0.85, 2.1, M.vidrio, x - 0.68, 2.25, 0); for (const s of [-1, 1]) { caja(g, 1.1, 0.8, 0.05, M.vidrio, x - 1.6, 2.25, s * 1.22); caja(g, 0.1, 0.25, 0.35, M.lampara, x + 0.88, 1.15, s * 0.8); cil(g, 0.09, 2.6, M.acero, x - 2.85, 1.2, s * 1.05); }
  caja(g, 0.3, 0.4, 2.5, M.aceroOsc, x + 0.95, 0.6, 0);
  rueda(g, x + 0.1, 1.05); rueda(g, x + 0.1, -1.05);
}
function camion(tipo, color = M.blanco) {
  const g = grupo(), L = tipo === 'bomba' ? 9.5 : tipo === 'cemento' ? 9 : 12.5;
  cabina(g, L / 2 + 2.6, color);
  caja(g, L + 3, 0.35, 0.9, M.negro, 0.4, 0.95, 0);
  for (const x of tipo === 'bomba' ? [-L / 2 + 0.6, -L / 2 + 1.9, -L / 2 + 3.2] : [L / 2 - 0.6, L / 2 - 1.9, -L / 2 + 0.7, -L / 2 + 2, -L / 2 + 3.3]) { rueda(g, x, 1.0, 0.52, 0.55); rueda(g, x, -1.0, 0.52, 0.55); }
  if (tipo === 'cisterna') { cilX(g, 1.2, L, M.acero, 0, 2.55, 0); for (const s of [-1, 1]) bola(g, 1.2, M.acero, s * L / 2, 2.55, 0).scale.x = 0.35; caja(g, L * 0.8, 0.1, 0.6, M.gris, 0, 3.75, 0); }
  if (tipo === 'tolva') { for (const s of [-1, 1]) { caja(g, L / 2 - 0.1, 1.6, 2.4, M.gris, s * L / 4, 2.0, 0); cil(g, 0.35, 0.9, M.gris, s * L / 4, 1.15, 0, 1.1, 4); } caja(g, L - 0.4, 0.15, 2.0, M.arena, 0, 3.55, 0); }
  if (tipo === 'plataforma') { caja(g, L, 0.18, 2.5, M.oxido, 0, 1.3, 0); for (let f = 0; f < 3; f++) for (let i = 0; i < 7 - f; i++) cilX(g, 0.16, L - 0.4, M.oxido, 0, 1.66 + f * 0.3, -1 + i * 0.33 + f * 0.165, 0.16, 8); }
  if (tipo === 'volcador') { caja(g, L * 0.75, 1.7, 2.5, M.amarillo, -0.8, 1.35, 0); caja(g, L * 0.7, 0.2, 2.2, M.tierra, -0.8, 3.0, 0); }
  return g;
}
function camioneta(color = M.blanco) {
  const g = grupo(); caja(g, 5.2, 0.75, 1.85, color, 0, 0.55, 0); caja(g, 2.2, 0.75, 1.7, color, 0.2, 1.3, 0); caja(g, 2.0, 0.5, 1.74, M.vidrio, 0.2, 1.4, 0);
  caja(g, 1.6, 0.05, 1.5, M.negro, -1.75, 1.3, 0); barra(g, [-2.4, 1.3, 0.8], [-2.4, 4.0, 0.8], 0.02, M.rojo); caja(g, 0.02, 0.3, 0.4, M.naranja, -2.4, 3.7, 0.6);
  for (const x of [-1.6, 1.6]) for (const z of [-0.85, 0.85]) rueda(g, x, z, 0.38, 0.26); return g;
}
function persona(g, x, y, z, ropa = M.overol, casco = M.blanco, giro = 0) {
  const p = grupo(); for (const s of [-1, 1]) { cil(p, 0.09, 0.82, ropa, s * 0.11, 0, 0, 0.1, 7); caja(p, 0.13, 0.1, 0.28, M.negro, s * 0.11, 0, 0.05); barra(p, [s * 0.24, 1.38, 0], [s * 0.3, 0.85, 0.1], 0.055, ropa); }
  cil(p, 0.2, 0.62, ropa, 0, 0.8, 0, 0.24, 9); caja(p, 0.44, 0.07, 0.36, M.lampara, 0, 1.08, 0); bola(p, 0.12, M.piel, 0, 1.57, 0, 9); const c = bola(p, 0.155, casco, 0, 1.64, 0, 10); c.scale.y = 0.75;
  p.position.set(x, y, z); p.rotation.y = giro; g.add(p); return p;
}
function cartel(g, txt, w, h, x, y, z, ry = 0, fondo = '#f4f5f2', tinta = '#1b211f') {
  const t = textura(lienzo(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = fondo; c.fillRect(0, 0, W, H); c.fillStyle = tinta; c.textAlign = 'center'; c.textBaseline = 'middle'; const ls = txt.split('\n'); let f = H / ls.length * 0.62; c.font = `600 ${f}px Barlow, sans-serif`; const an = Math.max(...ls.map(l => c.measureText(l).width)); if (an > W * 0.88) { f *= W * 0.88 / an; c.font = `600 ${f}px Barlow, sans-serif`; } ls.forEach((l, i) => c.fillText(l, W / 2, H * (i + 0.5) / ls.length)); }));
  const m = movil(malla(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }))); return poner(g, m, x, y, z, 0, ry, 0);
}
function llamarada(g, x, y, z, e = 1) {
  const f = movil(grupo()); for (const [m, r, h] of [[M.llama, 0.75, 4.2], [M.llama2, 0.38, 2.4]]) { const c = malla(new THREE.ConeGeometry(r * e, h * e, 10), m); c.position.y = h * e / 2; f.add(c); }
  f.position.set(x, y, z); f.userData.llama = true; g.add(f); return f;
}

// Repite un objeto ya soldado muchas veces con una sola orden de dibujo por material
function repetir(proto, lugares, ficha) {
  soldar(proto); const g = grupo(ficha); g.userData.lugares = lugares.length; const o = new THREE.Object3D();
  proto.children.filter(h => h.isMesh).forEach(h => {
    const im = new THREE.InstancedMesh(h.geometry, h.material, lugares.length);
    lugares.forEach((l, i) => { o.position.set(l[0], l[1], l[2]); o.rotation.set(0, l[3] || 0, 0); o.scale.setScalar(l[4] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = im.receiveShadow = true; g.add(im);
  });
  return g;
}
const cuantos = (g, n) => g.children.forEach(m => { if (m.isInstancedMesh && m.count !== Math.min(n, g.userData.lugares)) { m.count = Math.min(n, g.userData.lugares); m.boundingSphere = m.boundingBox = null; } });

// Un mundo es una escena con sus vistas de cámara, etiquetas y forma de reaccionar al paso actual
class Mundo {
  constructor(id, nombre) { this.id = id; this.nombre = nombre; this.escena = new THREE.Scene(); this.etiquetas = []; this.vistas = {}; }
  rotulo(txt, pos, ficha, cuando, peso = 1) { this.etiquetas.push({ txt, pos: Array.isArray(pos) ? V(...pos) : pos, ficha, cuando, peso }); }
  aplicar() {} animar() {} rehacer() {}
}