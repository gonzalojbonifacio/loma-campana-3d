// Modelos detallados de cada pieza, con sus partes separables. También se usan en miniatura en los otros mundos.
// En los cortes, la cara cortada va en rojo, como en un plano de conjunto.

M.corte = mat(0xd4452a, { roughness: 0.8, side: THREE.DoubleSide });
M.aceroDos = mat(0xa9b1b5, { metalness: 0.7, roughness: 0.38, side: THREE.DoubleSide });
M.cristal = new THREE.MeshStandardMaterial({ color: 0xdfeef2, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });

function parte(g, nombre, desp, f, ficha) { const p = grupo(ficha); p.userData.parte = nombre; p.userData.desp = V(...desp); f(p); if (!ficha) delete p.userData.ficha; g.add(p); return p; }
// Sólido de revolución a partir de un perfil cerrado [radio, altura], con una ventana abierta hacia el frente
function torneado(g, perfil, m = M.aceroDos, abierto = 0, x = 0, y = 0, z = 0) {
  const c = grupo(), P = [...perfil, perfil[0]].map(([r, h]) => new THREE.Vector2(Math.max(0, r), h));
  c.add(malla(new THREE.LatheGeometry(P, 44, abierto / 2, Math.PI * 2 - abierto), m));
  if (abierto) for (const f of [abierto / 2, -abierto / 2]) { const s = malla(new THREE.ShapeGeometry(new THREE.Shape(perfil.map(([r, h]) => new THREE.Vector2(r, h)))), M.corte); s.rotation.y = f - Math.PI / 2; c.add(s); }
  c.position.set(x, y, z); g.add(c); return c;
}
const anillo = (ri, ro, a, b) => [[ri, a], [ro, a], [ro, b], [ri, b]];
function valvula(g, r, h, m, x, y, z, lado = 1) { // compuerta: cuerpo con dos bridas, bonete y volante
  cil(g, r * 0.8, h, m, x, y, z, r * 0.8, 20); brida(g, r, h * 0.16, m, x, y, z); brida(g, r, h * 0.16, m, x, y + h * 0.84, z);
  caja(g, r * 1.5, h * 0.52, r * 1.7, m, x, y + h * 0.24, z); cilX(g, r * 0.55, r * 1.1, m, x + lado * r * 1.2, y + h / 2, z); cilX(g, r * 0.18, r * 0.9, M.acero, x + lado * r * 2.1, y + h / 2, z); volante(g, r * 0.75, M.negro, x + lado * r * 2.4, y + h / 2, z);
}
function solidoHelicoidal(lob, r, amp, largo, vueltas, m, afuera = 0) { // sección lobulada que gira a lo largo del eje Y
  const A = 48, B = 90, pos = [], idx = []; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, R = r + amp * Math.cos(lob * a), g = a + j / B * vueltas * Math.PI * 2; pos.push(Math.cos(g) * R, (j / B - 0.5) * largo, Math.sin(g) * R); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return malla(g, m);
}

function modeloTrepano() { // radio 1; la cara de corte mira hacia +Y
  const g = grupo(), perfil = q => [q, -0.02 - 0.75 * q ** 3.4];
  parte(g, 'Cuerpo de matriz', [0, -0.2, 0], p => { torneado(p, [[0, -0.28], [0.35, -0.3], [0.62, -0.52], [0.7, -0.95], [0.62, -1.35], [0, -1.35]], M.aceroOsc); });
  parte(g, 'Aletas', [0, 0.5, 0], p => { for (let b = 0; b < 6; b++) for (let k = 0; k < 13; k++) { const q = 0.1 + k / 12 * 0.86, [r, y] = perfil(q), a = b * Math.PI / 3 + q * 0.75; const c = caja(p, 0.17, 0.42, 0.13, M.aceroOsc, Math.cos(a) * r, y - 0.44, Math.sin(a) * r, -a); c.rotation.z = -q * q * 0.5; } for (let b = 0; b < 6; b++) { const a = b * Math.PI / 3 + 0.8; const c = caja(p, 0.14, 0.7, 0.3, M.aceroOsc, Math.cos(a) * 0.9, -1.45, Math.sin(a) * 0.9, -a); c; } });
  parte(g, 'Cortadores de diamante (PDC)', [0, 1.2, 0], p => { for (let b = 0; b < 6; b++) for (let k = b % 2 ? 1 : 0; k < 11; k++) { const q = 0.14 + k / 10 * 0.82, [r, y] = perfil(q), a = b * Math.PI / 3 + q * 0.75 + 0.075 / Math.max(q, 0.35); const d = grupo(); cil(d, 0.072, 0.1, M.acero, 0, -0.05, 0, 0.072, 14); cil(d, 0.074, 0.025, M.carburo, 0, 0.05, 0, 0.074, 14); d.position.set(Math.cos(a) * r, y + 0.0, Math.sin(a) * r); d.quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.sin(a), 0.3, Math.cos(a)).normalize()); p.add(d); } });
  parte(g, 'Boquillas', [0, 0.85, 0], p => { for (let b = 0; b < 6; b++) { const a = b * Math.PI / 3 + 0.82, r = 0.45; cil(p, 0.075, 0.14, M.bronce, Math.cos(a) * r, -0.42, Math.sin(a) * r, 0.075, 12); cil(p, 0.04, 0.16, M.negro, Math.cos(a) * r, -0.42, Math.sin(a) * r, 0.04, 10); } });
  parte(g, 'Calibre de carburo', [0, -0.55, 0], p => { for (let b = 0; b < 6; b++) { const a = b * Math.PI / 3 + 0.8; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const an = a + (j - 0.5) * 0.14; bola(p, 0.035, M.bronce, Math.cos(an) * 0.98, -1.3 + i * 0.15, Math.sin(an) * 0.98, 8); } } });
  parte(g, 'Rosca API', [0, -1.0, 0], p => { cil(p, 0.52, 0.3, M.acero, 0, -1.75, 0, 0.58, 24); cil(p, 0.24, 0.55, M.acero, 0, -2.3, 0, 0.42, 24); for (let i = 0; i < 9; i++) aro(p, 0.25 + i * 0.02, 0.018, M.aceroOsc, 0, -2.27 + i * 0.058, 0); });
  return g;
}
function modeloBHA() {
  const g = grupo(), giro = grupo(); giro.rotation.z = Math.PI / 2; g.add(giro);
  parte(giro, 'Trépano', [0, 1.6, 0], p => { const t = modeloTrepano(); t.scale.setScalar(0.62); t.position.y = 5.2; p.add(t); }, 'trepano');
  parte(giro, 'Eje y cojinetes', [0, 0.8, 0], p => { cil(p, 0.36, 1.1, M.acero, 0, 2.7, 0); cil(p, 0.42, 0.25, M.bronce, 0, 3.0, 0); cil(p, 0.42, 0.25, M.bronce, 0, 3.45, 0); });
  parte(giro, 'Codo ajustable (1,5° a 2°)', [0, 0.35, 0], p => { const c = cil(p, 0.45, 0.8, M.bronce, 0, 1.9, 0); c.rotation.z = 0.035; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; caja(p, 0.04, 0.3, 0.04, M.negro, Math.cos(a) * 0.45, 2.15, Math.sin(a) * 0.45); } });
  parte(giro, 'Estator de goma', [0, 0, -1.3], p => { torneado(p, anillo(0.33, 0.45, -1.3, 1.8), M.aceroDos, 2.6); torneado(p, anillo(0.26, 0.33, -1.25, 1.75), M.goma, 2.6); });
  parte(giro, 'Rotor', [0, 0, 1.3], p => { const r = solidoHelicoidal(5, 0.185, 0.045, 2.9, 1.3, M.acero); r.position.y = 0.25; p.add(r); });
  parte(giro, 'Estabilizador', [0, -0.5, 0], p => { cil(p, 0.42, 1.1, M.aceroOsc, 0, -2.6, 0); for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const a = i * Math.PI / 2 + k * 0.13; caja(p, 0.18, 0.17, 0.2, M.acero, Math.cos(a) * 0.5, -2.55 + k * 0.16, Math.sin(a) * 0.5, -a); } });
  parte(giro, 'MWD: inclinación, rumbo y rayos gamma', [0, -1.0, 0], p => { cil(p, 0.42, 2.4, M.azul, 0, -5.2, 0); for (const y of [-4.8, -4.0, -3.4]) { cil(p, 0.43, 0.12, M.blanco, 0, y, 0); caja(p, 0.2, 0.35, 0.1, M.cristal, 0, y - 0.45, 0.4); } });
  parte(giro, 'Barras de perforación', [0, -1.6, 0], p => { cil(p, 0.25, 2.2, M.aceroOsc, 0, -7.6, 0); cil(p, 0.34, 0.5, M.acero, 0, -5.8, 0); cil(p, 0.34, 0.4, M.acero, 0, -7.7, 0); });
  return g;
}
function modeloUnion() {
  const g = grupo(), dientes = (base, sig, n, a, b, k) => { const o = []; for (let i = 0; i < n; i++) { const y = mezclar(a, b, i / n), dy = (b - a) / n, r = base + sig * i; o.push([r, y], [r + k, y + dy * 0.15], [r + k, y + dy * 0.75], [r, y + dy * 0.95]); } return o; };
  parte(g, 'Hembra (box)', [0, 1.3, 0], p => torneado(p, [[1.0, 2.6], [1.22, 2.6], [1.22, 0.6], [1.27, 0.3], [1.27, -1.15], [1.24, -1.2], ...dientes(1.21, -0.0115, 11, -1.05, 0.55, -0.032), [1.06, 0.62], [1.0, 0.66]], M.aceroDos, 1.9));
  parte(g, 'Macho (pin)', [0, -1.3, 0], p => torneado(p, [[1.0, -2.6], [1.22, -2.6], [1.22, -1.22], ...dientes(1.19, -0.0115, 11, -1.05, 0.55, -0.03), [1.05, 0.6], [1.0, 0.64]], mat(0x7f8a90, { metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide }), 1.9));
  parte(g, 'Sello metal con metal', [2.0, 0, 0], p => torneado(p, anillo(1.02, 1.07, 0.6, 0.68), M.bronce, 1.9));
  parte(g, 'Recubrimiento seco', [-2.0, 0, 0], p => torneado(p, anillo(1.265, 1.275, -1.1, 0.3), M.verde, 1.9));
  return g;
}
function modeloBOP(e = 1) {
  const g = grupo(), G = grupo(); G.scale.setScalar(e); g.add(G);
  parte(G, 'Cabezal de casing', [0, -1.6, 0], p => { cil(p, 0.75, 1.0, M.grisOsc, 0, 0, 0); brida(p, 1.15, 0.28, M.acero, 0, 0.9, 0); });
  parte(G, 'Carrete con líneas de ahogo', [0, -0.8, 0], p => { cil(p, 0.75, 1.3, M.rojo, 0, 1.2, 0); brida(p, 1.15, 0.26, M.rojo, 0, 1.2, 0); brida(p, 1.15, 0.26, M.rojo, 0, 2.3, 0); for (const s of [-1, 1]) { cilX(p, 0.24, 1.6, M.gris, s * 1.4, 1.87, 0); caja(p, 0.6, 0.75, 0.75, M.rojo, s * 1.75, 1.5, 0); volante(p, 0.32, M.negro, s * 1.75, 2.75, 0, 'z'); cil(p, 0.05, 0.5, M.acero, s * 1.75, 2.25, 0); cilX(p, 0.24, 1.0, M.gris, s * 2.6, 1.87, 0); } });
  const ram = (p, y) => { caja(p, 1.9, 1.35, 1.7, M.rojo, 0, y, 0); for (const s of [-1, 1]) { caja(p, 0.45, 1.2, 1.5, M.rojo, s * 1.2, y + 0.07, 0); cilX(p, 0.42, 1.2, M.aceroOsc, s * 2.0, y + 0.67, 0); cilX(p, 0.14, 0.8, M.acero, s * 2.9, y + 0.67, 0); for (let i = 0; i < 4; i++) cilX(p, 0.09, 0.2, M.acero, s * 1.5, y + (i < 2 ? 0.2 : 1.15), i % 2 ? 0.6 : -0.6); linea(p, [[s * 1.7, y + 1.05, 0.5], [s * 1.7, y + 1.6, 0.9], [s * 0.9, y + 1.6, 0.95]], 0.045, M.negro); } };
  parte(G, 'Esclusa de corte: cierra cortando el tubo', [0, 0, 0], p => ram(p, 2.6)); parte(G, 'Esclusa de tubería: cierra alrededor del tubo', [0, 1.0, 0], p => ram(p, 4.05));
  parte(G, 'Preventor anular', [0, 2.1, 0], p => { brida(p, 1.15, 0.26, M.rojo, 0, 5.5, 0); cil(p, 1.25, 1.5, M.rojo, 0, 5.75, 0, 1.45, 30); cil(p, 1.45, 0.5, M.rojo, 0, 7.25, 0, 1.0, 30); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; cil(p, 0.07, 0.25, M.acero, Math.cos(a) * 1.2, 7.55, Math.sin(a) * 1.2, 0.07, 6); } });
  parte(G, 'Elemento de goma', [0, 4.4, 0], p => torneado(p, [[0.42, 7.5], [0.8, 7.5], [1.05, 6.5], [1.0, 6.2], [0.42, 6.3]], mat(0x1c1c1d, { side: THREE.DoubleSide, roughness: 0.9 })));
  parte(G, 'Niple campana y línea de retorno', [0, 5.6, 0], p => { cil(p, 0.62, 4.6, M.gris, 0, 7.9, 0, 0.62, 24); aro(p, 0.65, 0.06, M.amarillo, 0, 12.5, 0); cilX(p, 0.35, 2.4, M.gris, 1.6, 11.2, 0); });
  return g;
}
function modeloCabezal(e = 1) {
  const g = grupo(), G = grupo(); G.scale.setScalar(e); g.add(G);
  parte(G, 'Cañería guía y placa base', [0, -1.2, 0], p => { cil(p, 0.62, 0.7, M_CAN.guia, 0, -0.3, 0); cil(p, 1.1, 0.12, M.aceroOsc, 0, 0.35, 0); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; caja(p, 0.4, 0.3, 0.06, M.aceroOsc, Math.cos(a) * 0.8, 0.05, Math.sin(a) * 0.8, -a); } });
  parte(G, 'Cuerpo inferior: cuelga la intermedia', [0, 0, 0], p => { cil(p, 0.68, 0.7, M.azul, 0, 0.45, 0); brida(p, 0.92, 0.2, M.azul, 0, 1.1, 0); for (const s of [-1, 1]) { cilX(p, 0.14, 0.6, M.azul, s * 0.9, 0.8, 0); caja(p, 0.35, 0.4, 0.4, M.rojo, s * 1.25, 0.6, 0); volante(p, 0.2, M.negro, s * 1.6, 0.8, 0); } });
  parte(G, 'Colgador de cañería', [0, 0.7, 0], p => torneado(p, [[0.4, 1.3], [0.62, 1.55], [0.62, 1.7], [0.4, 1.7]], M.bronce));
  parte(G, 'Carrete superior: cuelga la producción', [0, 1.4, 0], p => { brida(p, 0.92, 0.2, M.azul, 0, 1.32, 0); cil(p, 0.6, 0.8, M.azul, 0, 1.5, 0); brida(p, 0.85, 0.2, M.azul, 0, 2.2, 0); for (const s of [-1, 1]) { cilX(p, 0.12, 0.5, M.azul, s * 0.8, 1.85, 0); caja(p, 0.3, 0.35, 0.35, M.rojo, s * 1.1, 1.68, 0); volante(p, 0.18, M.negro, s * 1.4, 1.85, 0); } });
  parte(G, 'Tapa de protección', [0, 2.2, 0], p => { cil(p, 0.85, 0.2, M.amarillo, 0, 2.42, 0); aro(p, 0.18, 0.04, M.acero, 0, 2.75, 0, 'x'); });
  return g;
}
function modeloArbolFrac(e = 1) {
  const g = grupo(), G = grupo(); G.scale.setScalar(e); g.add(G);
  parte(G, 'Cabezal de pozo', [0, -1.3, 0], p => { cil(p, 0.42, 0.9, M.azul, 0, 0, 0); brida(p, 0.62, 0.16, M.azul, 0, 0.75, 0); });
  parte(G, 'Válvula maestra inferior', [0, -0.6, 0], p => valvula(p, 0.55, 1.15, M.rojo, 0, 0.95, 0)); parte(G, 'Válvula maestra hidráulica', [0, 0, 0], p => { valvula(p, 0.55, 1.15, M.rojo, 0, 2.15, 0, -1); cilX(p, 0.26, 0.9, M.aceroOsc, 1.05, 2.72, 0); });
  parte(G, 'Cabeza de fractura: entra la mezcla', [0, 0.7, 0], p => { cil(p, 0.46, 1.0, M.gris, 0, 3.35, 0); brida(p, 0.62, 0.16, M.gris, 0, 3.32, 0); brida(p, 0.62, 0.16, M.gris, 0, 4.25, 0); for (const s of [-1, 1]) { cilZ(p, 0.2, 0.9, M.gris, 0, 3.85, s * 0.75); caja(p, 0.45, 0.45, 0.4, M.rojo, 0, 3.62, s * 1.25); } });
  parte(G, 'Línea de alta presión', [0, 0.4, 1.8], p => linea(p, [[0, 3.85, 1.4], [0, 3.85, 2.2], [0, 0.8, 4.4], [0, 0.8, 7.6]], 0.17, M.rojo, 12));
  parte(G, 'Válvula superior: entra el cable', [0, 1.5, 0], p => valvula(p, 0.5, 1.0, M.rojo, 0, 4.45, 0)); parte(G, 'Conector rápido', [0, 2.3, 0], p => { cil(p, 0.35, 0.6, M.amarillo, 0, 5.5, 0, 0.28); brida(p, 0.45, 0.12, M.acero, 0, 5.45, 0); });
  return g;
}
function modeloArbol(e = 1) {
  const g = grupo(), G = grupo(); G.scale.setScalar(e); g.add(G);
  parte(G, 'Cabezal de pozo', [0, -0.9, 0], p => { cil(p, 0.34, 0.6, M.gris, 0, 0, 0); brida(p, 0.48, 0.12, M.gris, 0, 0.5, 0); });
  parte(G, 'Colgador del tubing y entrada de gas', [-0.9, 0, 0], p => { cil(p, 0.32, 0.4, M.gris, 0, 0.62, 0); cilX(p, 0.07, 0.6, M.amarillo, -0.55, 0.82, 0); caja(p, 0.22, 0.25, 0.25, M.amarillo, -0.8, 0.7, 0); });
  parte(G, 'Válvulas maestras', [0, 0, 0], p => { valvula(p, 0.26, 0.52, M.verde, 0, 1.0, 0, -1); valvula(p, 0.26, 0.52, M.verde, 0, 1.52, 0, -1); });
  parte(G, 'Cruz', [0, 0.6, 0], p => { caja(p, 0.42, 0.42, 0.42, M.gris, 0, 2.06, 0); });
  parte(G, 'Válvula lateral', [0.9, 0.6, 0], p => { cilX(p, 0.13, 0.6, M.verde, 0.5, 2.27, 0); caja(p, 0.3, 0.38, 0.36, M.verde, 0.55, 2.08, 0); cil(p, 0.05, 0.3, M.acero, 0.55, 2.46, 0); aro(p, 0.17, 0.025, M.negro, 0.55, 2.78, 0); });
  parte(G, 'Orificio regulador (choke)', [1.8, 0.2, 0], p => { cilX(p, 0.16, 0.35, M.bronce, 0.95, 2.27, 0); linea(p, [[1.1, 2.27, 0], [1.35, 2.27, 0], [1.35, 0.4, 0]], 0.08, M.gris, 10); });
  parte(G, 'Válvula de limpieza', [0, 1.2, 0], p => valvula(p, 0.24, 0.48, M.verde, 0, 2.5, 0, -1)); parte(G, 'Manómetro y tapa', [0, 1.9, 0], p => { cil(p, 0.18, 0.16, M.acero, 0, 3.0, 0); cil(p, 0.03, 0.2, M.acero, 0, 3.15, 0); cilZ(p, 0.13, 0.06, M.blanco, 0, 3.45, 0); cilZ(p, 0.14, 0.05, M.negro, 0, 3.45, -0.02); });
  return g;
}
function modeloZapato() {
  const g = grupo(), giro = grupo(); g.add(giro), giro.position.y = 0.5;
  parte(giro, 'Tapón superior de goma', [0, 2.0, 0], p => { cil(p, 0.35, 1.0, M.compuesto, 0, 2.9, 0); for (let i = 0; i < 4; i++) cil(p, 0.35, 0.16, M.goma, 0, 2.95 + i * 0.25, 0, 0.62, 26); });
  parte(giro, 'Collar flotador', [0, 1.0, 0], p => { torneado(p, anillo(0.66, 0.78, 1.0, 2.5), M_CAN.prod, 2.2); torneado(p, [[0.2, 1.3], [0.66, 1.3], [0.66, 2.2], [0.2, 2.0]], mat(0xb5b6b1, { side: THREE.DoubleSide }), 2.2); bola(p, 0.24, M.rojo, 0, 1.4, 0); });
  parte(giro, 'Casing', [0, 0.2, 0], p => torneado(p, anillo(0.66, 0.78, -1.3, 0.95), M_CAN.prod, 2.2));
  parte(giro, 'Centralizador de flejes', [0, 0.2, 2.2], p => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); const t = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(c * 0.8, -1.0, s * 0.8), V(c * 1.12, -0.3, s * 1.12), V(c * 0.8, 0.4, s * 0.8)]), 14, 0.055, 6), M.amarillo); p.add(t); } for (const y of [-1.05, 0.38]) torneado(p, anillo(0.79, 0.85, y, y + 0.16), M.amarillo); });
  parte(giro, 'Válvula de retención', [0, -0.7, 1.6], p => { torneado(p, [[0.2, -2.0], [0.66, -2.0], [0.66, -1.35], [0.2, -1.5]], mat(0xb5b6b1, { side: THREE.DoubleSide }), 2.2); bola(p, 0.24, M.rojo, 0, -1.95, 0); });
  parte(giro, 'Zapato con nariz guía', [0, -1.5, 0], p => torneado(p, [[0.22, -3.0], [0.45, -2.95], [0.78, -2.3], [0.78, -1.32], [0.66, -1.32], [0.66, -2.05], [0.22, -2.2]], mat(0x7f8a90, { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.5 }), 2.2));
  return g;
}
function modeloCanon() {
  const g = grupo(), giro = grupo(); giro.rotation.z = Math.PI / 2; g.add(giro);
  parte(giro, 'Cabeza y conexión al cable', [0, 1.3, 0], p => { cil(p, 0.4, 0.5, M.acero, 0, 3.0, 0); cil(p, 0.2, 0.6, M.acero, 0, 3.5, 0); cil(p, 0.03, 1.2, M.negro, 0, 4.1, 0); });
  parte(giro, 'Tubo portacargas', [0, 0, -1.7], p => torneado(p, anillo(0.44, 0.52, -3, 3), M.aceroDos, 2.4));
  parte(giro, 'Cargas huecas', [0, 0, 0.9], p => { for (let i = 0; i < 11; i++) { const a = i * 1.047, d = grupo(); cil(d, 0.17, 0.3, M.acero, 0, 0, 0, 0.2, 16); cil(d, 0.02, 0.2, M.bronce, 0, 0.12, 0, 0.17, 16); d.position.set(0, -2.5 + i * 0.5, 0); d.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), 0, Math.sin(a))); const q = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.05); d.position.add(q); p.add(d); } });
  parte(giro, 'Cordón detonante', [0, 0, 2.0], p => { const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 11 * 1.047 + Math.PI; pts.push([Math.cos(a) * 0.22, -2.7 + i / 60 * 5.4, Math.sin(a) * 0.22]); } manguera(p, pts, 0.03, M.naranja, 160); });
  parte(giro, 'Detonador direccionable', [0, -1.0, 0], p => { cil(p, 0.4, 0.8, M.azul, 0, -3.9, 0); cil(p, 0.41, 0.1, M.blanco, 0, -3.6, 0); });
  parte(g, 'Una carga por dentro: caja, explosivo y cono de cobre', [0, 2.6, 0], p => { const q = grupo(); torneado(q, [[0.12, 0], [0.5, 0.1], [0.62, 1.0], [0.55, 1.0], [0.44, 0.18], [0.12, 0.1]], M.aceroDos, 2.4); torneado(q, [[0, 0.1], [0.42, 0.18], [0.53, 0.95], [0.02, 0.35]], mat(0xe7d9b8, { side: THREE.DoubleSide }), 2.4); torneado(q, [[0, 0.34], [0.53, 0.98], [0.49, 1.0], [0, 0.42]], mat(0xc77b3b, { side: THREE.DoubleSide, metalness: 0.7, roughness: 0.35 }), 2.4); q.position.set(0, 1.2, 0); p.add(q); });
  return g;
}
function modeloTapon() { // eje Y; el cable baja desde +Y
  const g = grupo();
  parte(g, 'Mandril de material compuesto', [0, 0, 0], p => torneado(p, anillo(0.34, 0.62, -2.2, 2.2), M.compuesto)); parte(g, 'Asiento de la bola', [0, 1.6, 0], p => torneado(p, [[0.34, 1.9], [0.95, 2.2], [1.25, 2.2], [1.25, 1.6], [0.62, 1.6]], M.compuesto));
  parte(g, 'Cuñas superiores', [0, 0.9, 0], p => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; caja(p, 0.5, 0.75, 0.62, M.compuesto, Math.cos(a) * 1.18, 0.8, Math.sin(a) * 1.18, -a); for (const y of [0.95, 1.25]) bola(p, 0.12, M.carburo, Math.cos(a) * 1.45, y, Math.sin(a) * 1.45, 8); } });
  parte(g, 'Sello de goma', [0, 0, 0], p => { cil(p, 1.4, 0.55, M.goma, 0, 0.12, 0, 1.4, 30); cil(p, 1.5, 0.5, M.goma, 0, -0.4, 0, 1.5, 30); });
  parte(g, 'Cuñas inferiores', [0, -0.9, 0], p => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; caja(p, 0.5, 0.75, 0.62, M.compuesto, Math.cos(a) * 1.18, -1.3, Math.sin(a) * 1.18, -a); for (const y of [-1.1, -0.8]) bola(p, 0.12, M.carburo, Math.cos(a) * 1.45, y, Math.sin(a) * 1.45, 8); } });
  parte(g, 'Nariz guía', [0, -1.7, 0], p => torneado(p, [[0.34, -2.8], [0.8, -2.7], [1.25, -2.1], [1.25, -1.4], [0.62, -1.4], [0.34, -1.9]], M.compuesto)); return g;
}
function modeloBomba() {
  const g = grupo(), n = 5;
  parte(g, 'Carcasa del extremo de potencia', [-0.4, 1.9, 0], p => { caja(p, 2.6, 0.25, 4.6, M.rojo, -1.5, 2.3, 0); caja(p, 0.25, 2.3, 4.6, M.rojo, -2.85, 0.15, 0); caja(p, 2.6, 0.25, 4.6, M.rojo, -1.5, 0, 0); for (const z of [-2.35, 2.35]) caja(p, 2.6, 0.3, 0.12, M.rojo, -1.5, 0.2, z); });
  parte(g, 'Cigüeñal', [-1.8, 0, 0], p => { for (let i = 0; i <= n; i++) cilZ(p, 0.3, 0.16, M.acero, -2.0, 1.3, -2.1 + i * 0.84); for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; cilZ(p, 0.34, 0.5, M.aceroOsc, -2.0 + Math.cos(a) * 0.3, 1.3 + Math.sin(a) * 0.3, -1.68 + i * 0.84); } cilZ(p, 0.2, 0.9, M.acero, -2.0, 1.3, 2.6); });
  parte(g, 'Bielas y crucetas', [-0.6, 0, 0], p => { for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n, z = -1.68 + i * 0.84, x = -0.85 + Math.cos(a) * 0.3; barra(p, [-2.0 + Math.cos(a) * 0.3, 1.3 + Math.sin(a) * 0.3, z], [x, 1.3, z], 0.12, M.bronce, 10); cilX(p, 0.27, 0.45, M.acero, x + 0.15, 1.3, z); } });
  parte(g, 'Émbolos', [0.5, 0, 0], p => { for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; cilX(p, 0.2, 1.3, M.acero, 0.1 + Math.cos(a) * 0.3, 1.3, -1.68 + i * 0.84); cilX(p, 0.27, 0.35, M.verde, 0.35, 1.3, -1.68 + i * 0.84); } });
  parte(g, 'Bloque hidráulico: trabaja a más de 10.000 psi', [1.5, 0, 0], p => { caja(p, 1.3, 2.1, 4.5, M.acero, 1.35, 0.3, 0); for (let i = 0; i < n; i++) { const z = -1.68 + i * 0.84; cil(p, 0.28, 0.22, M.aceroOsc, 1.35, 2.4, z); cilX(p, 0.28, 0.25, M.aceroOsc, 2.1, 1.3, z); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; cilX(p, 0.04, 0.12, M.negro, 2.26, 1.3 + Math.cos(a) * 0.2, z + Math.sin(a) * 0.2); } } });
  parte(g, 'Válvulas y resortes', [1.5, 1.9, 0], p => { for (let i = 0; i < n; i++) { const z = -1.68 + i * 0.84; cil(p, 0.17, 0.14, M.bronce, 1.35, 2.7, z, 0.24, 18); const h = []; for (let k = 0; k <= 40; k++) h.push([1.35 + Math.cos(k * 0.75) * 0.13, 2.86 + k * 0.013, z + Math.sin(k * 0.75) * 0.13]); manguera(p, h, 0.025, M.acero, 90); } });
  parte(g, 'Colector de succión', [1.5, -1.3, 0], p => { cilZ(p, 0.26, 4.8, M.azul, 1.35, -0.25, 0); for (let i = 0; i < n; i++) cil(p, 0.16, 0.4, M.azul, 1.35, -0.1, -1.68 + i * 0.84); });
  return g;
}
function modeloGasLift() {
  const g = grupo();
  parte(g, 'Tubing', [0, 0, -1.2], p => torneado(p, anillo(0.5, 0.62, -3, 3), M.aceroDos, 2.4)); parte(g, 'Mandril con bolsillo lateral', [-1.3, 0, 0], p => { torneado(p, [[0.5, -1.7], [0.62, -1.7], [0.95, -1.2], [0.95, 1.2], [0.62, 1.7], [0.5, 1.7], [0.83, 1.15], [0.83, -1.15]], mat(0x2f7a4d, { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.5 }), 2.4); for (const y of [-0.7, -0.4]) bola(p, 0.09, M.negro, -0.95, y, 0, 8); });
  parte(g, 'Válvula de gas lift', [0, 0, 1.5], p => { cil(p, 0.17, 1.9, M.bronce, -0.62, -0.95, 0.1, 0.17, 18); cil(p, 0.1, 0.35, M.acero, -0.62, 0.95, 0.1); for (const y of [-0.75, -0.1, 0.55]) cil(p, 0.19, 0.12, M.goma, -0.62, y, 0.1); });
  parte(g, 'Fuelle con nitrógeno', [0, 1.9, 1.5], p => { for (let i = 0; i < 10; i++) cil(p, 0.15, 0.045, M.acero, -0.62, 0.35 + i * 0.09, 0.1, 0.2, 18); }); parte(g, 'Burbujas: aligeran la columna', [1.6, 0.6, 0], p => { const r = azar(4); for (let i = 0; i < 34; i++) bola(p, 0.035 + r() * 0.075, M.cristal, (r() - 0.5) * 0.7, -0.6 + r() * 3.4, (r() - 0.5) * 0.5, 9); });
  return g;
}
function modeloSeparador() {
  const g = grupo(); const cap = (r, y0, y1, m, d = 0) => { const s = new THREE.Shape(); const a0 = Math.asin(acotar(y0 / r, -1, 1)), a1 = Math.asin(acotar(y1 / r, -1, 1)); s.moveTo(Math.cos(a0) * r, y0); s.absarc(0, 0, r, a0, a1, false); s.absarc(0, 0, r, Math.PI - a1, Math.PI - a0, false); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 18 }); };
  parte(g, 'Recipiente a presión', [0, 0, -1.8], p => { const c = malla(new THREE.CylinderGeometry(1.32, 1.32, 6.4, 40, 1, true, Math.PI * 0.5, Math.PI * 1.15), new THREE.MeshStandardMaterial({ color: 0xe9ebe8, side: THREE.DoubleSide, roughness: 0.5 })); c.rotation.z = Math.PI / 2; p.add(c); for (const s of [-1, 1]) { const b = malla(new THREE.SphereGeometry(1.32, 30, 18), M.blanco); b.scale.x = 0.45; b.position.x = s * 3.3; p.add(b); } for (const x of [-2.2, 2.2]) caja(p, 0.35, 1.1, 1.9, M.grisOsc, x, -2.2, 0); });
  const liq = (n, y0, y1, x0, x1, m, desp) => parte(g, n, desp, p => { const e = malla(cap(1.27, y0, y1, m, x1 - x0), m); e.rotation.y = Math.PI / 2; e.position.x = x0; p.add(e); });
  liq('Agua, al fondo', -1.26, -0.45, -3, 1.2, new THREE.MeshStandardMaterial({ color: 0x3d8fb8, transparent: true, opacity: 0.8, roughness: 0.1 }), [0, -1.4, 0]); liq('Petróleo, flota sobre el agua', -0.44, 0.05, -3, 1.2, mat(0x2a170b, { roughness: 0.12 }), [0, -0.5, 0.0]); liq('Cámara de petróleo', -1.26, -0.25, 1.32, 3, mat(0x2a170b, { roughness: 0.12 }), [0.9, -0.7, 0]);
  parte(g, 'Vertedero', [0, 1.0, 0], p => { const e = malla(cap(1.28, -1.27, 0.08, null, 0.08), M.acero); e.rotation.y = Math.PI / 2; e.position.x = 1.22; p.add(e); }); parte(g, 'Placa deflectora de entrada', [-0.6, 0.9, 0], p => { cilX(p, 0.22, 1.3, M.gris, -3.7, 0.55, 0); const d = caja(p, 0.08, 1.0, 1.3, M.amarillo, -2.6, 0.1, 0); d.rotation.z = 0.25; });
  parte(g, 'Malla atrapa gotas', [0.4, 1.2, 0], p => { const r = azar(9); caja(p, 0.35, 0.95, 1.5, M.cristal, 2.3, 0.2, 0); for (let i = 0; i < 40; i++) barra(p, [2.15 + r() * 0.3, 0.2 + r() * 0.95, -0.7 + r() * 1.4], [2.15 + r() * 0.3, 0.2 + r() * 0.95, -0.7 + r() * 1.4], 0.012, M.acero, 4); });
  parte(g, 'Salida de gas', [0, 1.9, 0], p => { cil(p, 0.2, 0.9, M.amarillo, 2.7, 1.2, 0); brida(p, 0.33, 0.1, M.amarillo, 2.7, 2.05, 0); }); parte(g, 'Válvula de seguridad', [0, 1.9, 0], p => { cil(p, 0.12, 0.6, M.bronce, -0.6, 1.25, 0); cil(p, 0.2, 0.5, M.rojo, -0.6, 1.8, 0); }); parte(g, 'Salidas de agua y petróleo', [0, -1.6, 0], p => { cil(p, 0.16, 0.7, M.azul, 0.2, -1.95, 0); cil(p, 0.16, 0.7, M.negro, 2.4, -1.95, 0.9); });
  return g;
}
function modeloMuestras() {
  const g = grupo(), r = azar(3); const fr = [['Arena malla 100', 0xe9d7a6, 0.05], ['Arena malla 40/70', 0xdcc083, 0.085], ['Baritina', 0xc9b7a8, 0.02], ['Bentonita', 0xa79f86, 0.02], ['Cemento clase G', 0x9a9c99, 0.02], ['Recortes de Vaca Muerta', 0x2f2b29, 0.13], ['Petróleo liviano', 0x3b1d08, 0], ['Agua de retorno', 0x9db3a4, 0], ['Reductor de fricción', 0xe8ecec, 0]];
  fr.forEach(([n, c, t], i) => { const x = (i % 5 - 2) * 1.35 + (i > 4 ? 0.67 : 0), z = i > 4 ? 1.0 : -0.9; parte(g, n, [0, i > 4 ? 0.4 : 1.2, i > 4 ? 0.9 : -0.6], p => { const m = mat(c, { roughness: t ? 1 : 0.1 }); cil(p, 0.47, 0.95, m, x, 0.05, z, 0.47, 26); if (t) for (let k = 0; k < (t > 0.03 ? 130 : 0); k++) { const a = r() * 6.283, q = r() < 0.5 ? 0.46 : Math.sqrt(r()) * 0.44, h = q === 0.46 ? 0.08 + r() * 0.9 : 1.0; bola(p, t * (0.6 + r() * 0.6), m, x + Math.cos(a) * q, h, z + Math.sin(a) * q, 6); } cil(p, 0.52, 1.35, M.cristal, x, 0, z, 0.52, 26); cil(p, 0.53, 0.16, M.aceroOsc, x, 1.35, z, 0.53, 26); }); });
  parte(g, 'Testigo de Vaca Muerta', [0, 0, 1.6], p => { const t = malla(new THREE.CylinderGeometry(0.42, 0.42, 4.6, 40, 1), [new THREE.MeshStandardMaterial({ map: textura(rocaLienzo('vacamuerta'), 1, 1.6), roughness: 0.8 }), M.negro, M.negro]); t.rotation.z = Math.PI / 2; t.rotation.x = 0.3; t.position.set(0, 0.46, 2.7); t.userData.movil = true; p.add(t); caja(p, 5, 0.16, 1.1, M.compuesto, 0, 0, 2.7); caja(p, 5, 0.35, 0.08, M.compuesto, 0, 0.1, 3.2); });
  return g;
}
function modeloZaranda() {
  const g = grupo(); parte(g, 'Base', [0, -0.9, 0], p => { caja(p, 4, 0.5, 2.4, M.grisOsc, 0, 0, 0); for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) cil(p, 0.16, 0.6, M.aceroOsc, x, 0.5, z); }); parte(g, 'Caja de entrada del lodo', [-1.3, 0, 0], p => { caja(p, 0.9, 1.5, 2.3, M.azul, -2.4, 0.5, 0); caja(p, 0.8, 0.05, 2.1, M.lodo, -2.4, 1.95, 0); });
  parte(g, 'Canasta vibratoria', [0, 0.2, 0], p => { for (const z of [-1.15, 1.15]) { const c = caja(p, 3.9, 0.7, 0.1, M.amarillo, 0.1, 1.15, z); c.rotation.z = 0.06; } }); parte(g, 'Mallas de acero', [0, 0.9, 0], p => { for (let k = 0; k < 3; k++) { const q = grupo(); caja(q, 1.2, 0.06, 2.1, M.aceroOsc, 0, 0, 0); for (let i = 0; i < 16; i++) barra(q, [-0.57 + i * 0.076, 0.07, -1.03], [-0.57 + i * 0.076, 0.07, 1.03], 0.008, M.acero, 4); for (let i = 0; i < 26; i++) barra(q, [-0.58, 0.07, -1 + i * 0.08], [0.58, 0.07, -1 + i * 0.08], 0.008, M.acero, 4); q.position.set(-1.2 + k * 1.25, 1.28 + k * 0.075, 0); q.rotation.z = 0.06; p.add(q); } });
  parte(g, 'Motores vibradores', [0, 1.9, 0], p => { caja(p, 0.3, 0.2, 2.4, M.amarillo, -0.2, 1.95, 0); for (const z of [-0.5, 0.5]) { cilZ(p, 0.26, 0.75, M.rojo, -0.2, 2.35, z); } }); parte(g, 'Recortes de roca', [1.2, 0.3, 0], p => { const r = azar(6); for (let i = 0; i < 160; i++) { const b = malla(new THREE.DodecahedronGeometry(0.035 + r() * 0.05, 0), i % 3 ? M.negro : M.oxido); const x = -1.6 + r() * 3.9; b.position.set(x, 1.42 + (x + 1.6) * 0.062, -1 + r() * 2); b.rotation.set(r() * 6, r() * 6, 0); p.add(b); } }); return g;
}

const PIEZAS = [
  ['muestras', 'Materiales y testigo', modeloMuestras], ['trepano', 'Trépano PDC', modeloTrepano], ['motor', 'Motor de fondo y MWD', modeloBHA], ['zaranda', 'Zaranda vibratoria', modeloZaranda], ['bop', 'BOP', modeloBOP], ['zapato', 'Zapato y centralizador', modeloZapato], ['union', 'Unión de casing', modeloUnion], ['cabezal', 'Cabezal de pozo', modeloCabezal],
  ['canon', 'Cañón de punzado', modeloCanon], ['tapon', 'Tapón de fractura', modeloTapon], ['arbolfrac', 'Árbol de fractura', modeloArbolFrac], ['bombafrac', 'Bomba de fractura', modeloBomba], ['arbolprod', 'Árbol de producción', modeloArbol], ['gaslift', 'Válvula de gas lift', modeloGasLift], ['separador', 'Separador trifásico', modeloSeparador],
];
function crearPiezas() {
  const w = new Mundo('piezas', 'Piezas'), E = w.escena; E.background = new THREE.Color(0xccd3d4); E.fog = new THREE.Fog(0xccd3d4, 22, 60); const luz = iluminar(E, 9); luz.sol.position.set(-9, 15, 11); luz.sol.shadow.camera.near = 1; luz.sol.shadow.camera.far = 45; luz.hemi.intensity = 1.3;
  const piso = malla(new THREE.CircleGeometry(60, 48), mat(0xbfc7c8, { roughness: 0.9 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; piso.userData.nopicar = true; E.add(piso); const mesa = malla(new THREE.CylinderGeometry(5.6, 5.7, 0.25, 64), mat(0xe9ecec)); mesa.position.y = -0.13; mesa.receiveShadow = true; mesa.userData.nopicar = true; E.add(mesa);
  const eje = grupo(); E.add(eje); let partes = [], act = null; w.gira = true; w.despiece = 0;
  w.elegir = id => {
    const P = PIEZAS.find(p => p[0] === id) || PIEZAS[1]; if (act === P[0]) return; act = P[0]; w.pieza = act; eje.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); eje.clear(); eje.rotation.y = -0.35; w.etiquetas.length = 0; partes = [];
    const g = P[2](1), G = grupo(P[0]); G.add(g); if (act === 'trepano') { g.rotation.z = Math.PI; g.rotation.y = 0.4; } eje.add(G); G.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(G), t = c.getSize(V()), e = 5.4 / Math.max(t.x, t.y, t.z); G.scale.setScalar(e); const m = c.getCenter(V()); G.position.set(-m.x * e, -c.min.y * e + 0.5, -m.z * e); w.alto = t.y * e; G.updateMatrixWorld(true);
    const juntar = o => o.children.forEach(h => h.userData.parte ? partes.push(h) : juntar(h)); juntar(G); // solo las partes de primer nivel
    partes.forEach(p => { const b = new THREE.Box3().setFromObject(p), cc = b.getCenter(V()), loc = p.worldToLocal(cc.clone()), off = V(0, (b.max.y - b.min.y) * 0.32, 0); soldar(p); sombras(p); w.rotulo(p.userData.parte, () => p.localToWorld(loc.clone()).add(off), null, null, 2); });
    w.vistas = { pieza: [[0.5, w.alto * 0.5 + 3.4, 11], [0, w.alto * 0.5 + 0.4, 0]], cerca: [[2.5, w.alto * 0.5 + 1.8, 6.2], [0, w.alto * 0.5 + 0.4, 0]] };
  };
  w.aplicar = e => { w.elegir(w.pedida || e.pieza || 'trepano'); };
  w.animar = (t, dt) => { if (w.gira) eje.rotation.y += dt * 0.22; partes.forEach(p => p.position.lerp(p.userData.desp.clone().multiplyScalar(w.despiece * 0.75), 0.16)); };
  return w;
}
