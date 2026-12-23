// Une todo: estado, cámara, paneles y bucle de dibujo.

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const guardado = (() => { try { return JSON.parse(localStorage.getItem('loma-campana') || '{}'); } catch { return {}; } })();
const est = { i: 0, p: 0, jugando: !quieto, mundo: 'afuera', vista: null, solapa: 'hacer', continuo: false, noche: false, rotulos: true, seguir: true, ficha: null };
let d = { ...Calc.BASE }; for (const k of Object.keys(d)) if (typeof guardado[k] === typeof d[k]) d[k] = guardado[k];
let c = Calc.todo(d), cv = c; // c: diseño que muestran los paneles. cv: el que ya está dibujado en 3D, que se actualiza todo junto

// ---------- Motor ----------
const lienzo3 = $('#lienzo'), ren = new THREE.WebGLRenderer({ canvas: lienzo3, antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: false });
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.0; ren.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const cam = new THREE.PerspectiveCamera(42, 1, 0.5, 12000), ctl = new OrbitControls(cam, lienzo3); ctl.enableDamping = true; ctl.dampingFactor = 0.09; ctl.zoomToCursor = true;
const amb = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), 0.04).texture;
const CREAR = { afuera: crearSuperficie, subsuelo: crearSubsuelo, pozo: crearPozo, fractura: crearFractura, grano: crearGrano, planta: crearPlanta, piezas: crearPiezas };
const NOMBRES = { afuera: 'Afuera', subsuelo: 'Bajo tierra', pozo: 'Pozo por dentro', fractura: 'Fractura', grano: 'Microscopio', planta: 'Planta', piezas: 'Piezas' };
const LIMITES = { afuera: [3, 2600, 1.52, 0.5, 12000], subsuelo: [12, 1300, 3.1, 1, 5000], pozo: [10, 620, 3.1, 0.5, 2000], fractura: [8, 380, 1.62, 0.5, 1500], grano: [10, 110, 3.1, 0.2, 500], planta: [5, 420, 1.52, 0.5, 10000], piezas: [2.5, 26, 1.6, 0.05, 200] };
const V_NOM = { aerea: 'Desde el aire', locacion: 'Locación', sismica: 'Vibradores', piso: 'Piso de trabajo', mastil: 'Equipo completo', lodo: 'Circuito de lodo', bop: 'BOP', frac: 'Set completo', bombas: 'Bombas', bocas: 'Bocas de pozo', prod: 'Locación', arboles: 'Árboles', ct: 'Coiled tubing', ensayo: 'Ensayo', valle: 'Valle', general: 'General', esquina: 'En esquina', reservorio: 'Reservorio', arriba: 'Arriba', entero: 'Pozo entero', medio: 'Tramo medio', curva: 'Curva', horizontal: 'Horizontal', macro: 'Muy cerca', cerca: 'De cerca', adentro: 'Por dentro', lado: 'De frente', separadores: 'Separadores', calor: 'Calentadores', tanques: 'Tanques', gas: 'Gas', despacho: 'Despacho', agua: 'Agua', pieza: 'Entera' };
const V_FASE = { vista: ['aerea', 'valle', 'arboles'], sismica: ['sismica', 'locacion', 'aerea'], obra: ['locacion', 'bocas', 'aerea'], dtm: ['locacion', 'mastil', 'lodo', 'aerea'], perf: ['locacion', 'mastil', 'piso', 'bop', 'lodo', 'aerea'], mover: ['mastil', 'locacion', 'bop', 'aerea'], frac: ['frac', 'bombas', 'bocas', 'aerea'], ct: ['ct', 'ensayo', 'aerea'], flow: ['ensayo', 'bocas', 'aerea'], prod: ['prod', 'arboles', 'aerea', 'valle'] };
const mundos = {}, sucio = {}; let espera = 0;
function mundo(id) { if (!mundos[id]) { const w = mundos[id] = CREAR[id](); w.escena.environment = amb; w.escena.environmentIntensity = 0.45; w.rehacer(cv); if (w.noche) w.noche(est.noche); } else if (sucio[id]) { mundos[id].rehacer(cv); } sucio[id] = false; return mundos[id]; }

// ---------- Estado de la obra en el paso actual ----------
function ponerAlDia() { clearTimeout(espera); if (cv === c) return; cv = c; for (const k of Object.keys(mundos)) sucio[k] = true; }
function estadoBajo(paso, p, pz) {
  const o = { pozo: 0, md: 0, guia: false, inter: false, prod: 0, frac: 0, flujo: 0 }, i = ORDEN_PASOS.indexOf(paso), n = cv.d.pozos, idx = q => ORDEN_PASOS.indexOf(q);
  if (i < idx('guia')) { o.md = pz.hoyo ? 30 : 0; if (paso === 'yacimiento') { o.pozo = n; o.frac = 1; o.flujo = 1; } return o; }
  o.md = escalaPozo(cv).aMD(pz.hoyo); o.guia = pz.guia > 1; o.inter = pz.inter > 1; o.prod = pz.prod / SP.fin;
  if (paso === 'caminar') { const a = 1 + p * (n - 1); o.pozo = Math.min(n, Math.floor(a + 1e-6)); const f = a - o.pozo; o.md = f * cv.tray.md; o.guia = o.md > cv.zap.guia; o.inter = o.md > cv.zap.inter; o.prod = 0; }
  if (i > idx('caminar')) o.pozo = n; if (paso === 'fractura') o.frac = p; if (i > idx('fractura')) o.frac = 1; if (i > idx('rotado')) o.flujo = 1; return o;
}
function estado() { const P = PASOS[est.i], pz = estadoPozo(P.id, est.p); return { paso: P.id, i: est.i, p: est.p, fase: P.sup, conBop: P.conBop, pozo: 0, pieza: P.pieza || P.equipos.map(k => FICHAS[k]?.[3]).find(Boolean), c: cv, pz, bajo: estadoBajo(P.id, est.p, pz), orden: q => ORDEN_PASOS.indexOf(q) }; }
let E = null; const aplicar = () => { E = estado(); mundo(est.mundo).aplicar(E); };

// ---------- Cámara ----------
let vuelo = null, focoAnt = null;
function volar(pos, mira, ms = 900) { const a = { p: cam.position.clone(), t: ctl.target.clone() }, b = { p: V(...pos), t: V(...mira) }; if (quieto || !ms) { cam.position.copy(b.p); ctl.target.copy(b.t); vuelo = null; ctl.update(); } else vuelo = { a, b, t0: performance.now(), ms }; focoAnt = null; }
function encuadrar(pos, mira) { const r = cam.aspect; if (r >= 1.25) return pos; const k = Math.min(2.1, 1.25 / r); return pos.map((v, i) => mira[i] + (v - mira[i]) * k); } // en pantallas angostas se aleja
function irVista(id, ms) { const w = mundos[est.mundo], v = w.vistas[id] || Object.values(w.vistas)[0]; est.vista = w.vistas[id] ? id : Object.keys(w.vistas)[0]; let pos = encuadrar(v[0], v[1]), mira = v[1]; const f = sigue(w) && w.foco(); if (f) { const q = f.toArray(); pos = pos.map((a, i) => a + q[i] - mira[i]); mira = q; } volar(pos, mira, ms); pintarVistas(); }
const sigue = w => est.seguir && w.foco && est.vista !== 'entero' && (est.mundo !== 'pozo' || PASOS[est.i].seguir); // ¿la cámara acompaña a la herramienta?
function vistaInicial() { const P = PASOS[est.i]; if (est.mundo === P.mundo) return P.vista; return est.mundo === 'afuera' ? V_FASE[P.sup][0] : Object.keys(mundos[est.mundo].vistas)[0]; }
function abrirMundo(id, vista) {
  ponerAlDia();
  const cambia = est.mundo !== id || !mundos[id]; est.mundo = id; const w = mundo(id), [mn, mx, pol, near, far] = LIMITES[id]; Object.assign(ctl, { minDistance: mn, maxDistance: mx, maxPolarAngle: pol }); cam.near = near; cam.far = far; cam.updateProjectionMatrix(); aplicar(); quitarMarca(); if (cambia && window.listo) $('#ayuda').style.opacity = 0; irVista(vista || vistaInicial(), cambia ? 0 : 900);
  $('#xrayos').hidden = id !== 'subsuelo'; $('#xdesp').hidden = $('#selpieza').hidden = $('#bgira').hidden = id !== 'piezas'; $('#bnoche').hidden = !w.noche; $('#bseguir').hidden = !(id === 'pozo' || id === 'fractura'); if (id === 'piezas') $('#selpieza').value = w.pieza; pintarMundos(); pintarRotulos();
}

// ---------- Rótulos sobre la escena ----------
let caps = [];
function pintarRotulos() { const w = mundos[est.mundo], z = $('#rotulos'); z.textContent = ''; z.className = est.mundo; caps = w.etiquetas.map(l => { const e = document.createElement(l.ficha && FICHAS[l.ficha] ? 'button' : 'span'); if (e.tagName === 'BUTTON') { e.onclick = () => abrirFicha(l.ficha); e.tabIndex = -1; } e.style.visibility = 'hidden'; z.append(e); return { l, e, txt: null, w: 0 }; }).sort((a, b) => b.l.peso - a.l.peso); }
const pv = V();
// En las piezas el nombre va a un costado, con una línea hasta la parte, para no taparla
function alCostado(q, ax, ay, W, usados, n) {
  const de = ax - W / 2; if (q.izq === undefined) q.izq = Math.abs(de) < W * 0.05 ? n % 2 === 0 : de < 0; else if (q.izq ? de > W * 0.09 : de < -W * 0.09) q.izq = !q.izq; const izq = q.izq, x = izq ? Math.max(6, W * 0.29 - q.w) : Math.min(W - q.w - 6, W * 0.71); let y = ay - q.h / 2;
  for (let k = 0; k < 9; k++) { const r = [x - 3, y - 3, x + q.w + 3, y + q.h + 3]; if (y > 4 && !usados.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) { usados.push(r); const x0 = izq ? x + q.w : x, dx = ax - x0, dy = ay - (y + q.h / 2); q.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; q.e.style.setProperty('--x', izq ? '100%' : '0'); q.e.style.setProperty('--l', (izq ? dx > 4 : dx < -4) ? Math.hypot(dx, dy).toFixed(0) + 'px' : '0px'); q.e.style.setProperty('--a', Math.atan2(dy, dx).toFixed(3) + 'rad'); return true; } y += q.h + 6; }
  return false;
}
function ubicarRotulos() {
  const W = lienzo3.clientWidth, H = lienzo3.clientHeight, usados = [], zona = $('#vistas').getBoundingClientRect(), org = lienzo3.getBoundingClientRect(); const lejos = est.mundo === 'afuera' || est.mundo === 'planta' ? Math.max(30, 2.6 * cam.position.distanceTo(ctl.target)) : Infinity; usados.push([zona.left - org.left, zona.top - org.top, zona.right - org.left, zona.bottom - org.top]); const ze = $('#extras').getBoundingClientRect(); usados.push([ze.left - org.left, ze.top - org.top, ze.right - org.left, ze.bottom - org.top]); const max = W < 600 ? 7 : 16, costado = est.mundo === 'piezas' && W >= 600; let n = 0;
  for (const q of caps) {
    let ver = est.rotulos && n < max && (!q.l.cuando || q.l.cuando(E)); if (ver) { const P = typeof q.l.pos === 'function' ? q.l.pos() : q.l.pos; const di = P.distanceTo(cam.position); pv.copy(P).project(cam); ver = di < lejos && pv.z < 1 && Math.abs(pv.x) < 1 && Math.abs(pv.y) < 0.97; }
    if (ver) { const t = typeof q.l.txt === 'function' ? q.l.txt() : q.l.txt; if (t !== q.txt) { q.e.textContent = q.txt = t; q.w = q.e.offsetWidth; q.h = q.e.offsetHeight; } if (!q.w) { q.w = q.e.offsetWidth; q.h = q.e.offsetHeight; } if (costado) { ver = alCostado(q, (pv.x + 1) / 2 * W, (1 - pv.y) / 2 * H, W, usados, n); if (ver) n++; q.e.style.visibility = ver ? 'visible' : 'hidden'; continue; } let x = (pv.x + 1) / 2 * W - q.w / 2, y = (1 - pv.y) / 2 * H - q.h - 12; const x0 = x; x = acotar(x, 4, W - q.w - 4); if (Math.abs(x - x0) > q.w * 0.45 || y < 2) ver = false; else { const r = [x - 3, y - 2, x + q.w + 3, y + q.h + 6]; if (usados.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) ver = false; else { usados.push(r); n++; q.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } } }
    q.e.style.visibility = ver ? 'visible' : 'hidden';
  }
}

// ---------- Tocar objetos ----------
const rayo = new THREE.Raycaster(); let marca = null, abajoEn = null;
function quitarMarca() { if (marca) { marca.removeFromParent(); marca.geometry.dispose(); marca = null; } }
function cajaDe(o, inst) { if (inst !== undefined && o.isInstancedMesh) { const b = new THREE.Box3(), m = new THREE.Matrix4(), g = o.parent; g.children.forEach(h => { if (!h.isInstancedMesh) return; h.getMatrixAt(Math.min(inst, h.count - 1), m); h.geometry.boundingBox || h.geometry.computeBoundingBox(); b.union(h.geometry.boundingBox.clone().applyMatrix4(m).applyMatrix4(h.matrixWorld)); }); return b; } return new THREE.Box3().setFromObject(o); }
lienzo3.addEventListener('pointerdown', e => { abajoEn = [e.clientX, e.clientY]; $('#ayuda').style.opacity = 0; });
lienzo3.addEventListener('pointerup', e => {
  if (!abajoEn || Math.hypot(e.clientX - abajoEn[0], e.clientY - abajoEn[1]) > 5 || e.button) return; const r = lienzo3.getBoundingClientRect(); rayo.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
  const w = mundos[est.mundo], visible = o => { for (; o; o = o.parent) if (!o.visible || o.userData.nopicar) return false; return true; };
  for (const h of rayo.intersectObjects(w.escena.children, true)) { if (!h.object.isMesh || !visible(h.object)) continue; let o = h.object, f = null; for (let q = o; q; q = q.parent) if (q.userData.ficha && FICHAS[q.userData.ficha]) { f = q; break; } if (!f) break; const b = cajaDe(h.object.isInstancedMesh ? h.object : f, h.instanceId); quitarMarca(); if (b.getSize(V()).length() < LIMITES[est.mundo][1] * 0.6 && est.mundo !== 'pozo') { marca = new THREE.Box3Helper(b, 0xffffff); w.escena.add(marca); } abrirFicha(f.userData.ficha, b); return; }
  quitarMarca(); cerrarFicha();
});
function abrirFicha(id, caja3) {
  const f = FICHAS[id]; if (!f) return; est.ficha = id; const [n, t, datos, pieza] = f, z = $('#ficha'); z.hidden = false;
  z.innerHTML = `<button data-a="cerrar">Volver al paso</button><h2>${n}</h2><p>${t}</p>${datos(c).length ? `<table>${datos(c).map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>` : ''}<div class="chips">${caja3 ? '<button data-a="acercar">Acercar la cámara</button>' : ''}${pieza ? '<button class="fuerte" data-a="pieza">Ver la pieza desarmada</button>' : ''}</div>`;
  z.onclick = e => { const a = e.target.dataset.a; if (a === 'cerrar') { cerrarFicha(); quitarMarca(); } if (a === 'pieza') verPieza(pieza); if (a === 'acercar') { const m = caja3.getCenter(V()), s = caja3.getSize(V()).length(), dir = cam.position.clone().sub(ctl.target).normalize(); dir.y = Math.max(dir.y, 0.25); volar(m.clone().addScaledVector(dir.normalize(), Math.max(LIMITES[est.mundo][0] * 1.2, s * 1.25)).toArray(), m.toArray()); } };
  $('#panel').scrollTop = 0;
}
function cerrarFicha() { est.ficha = null; $('#ficha').hidden = true; }
function verPieza(id) { const w = mundo('piezas'); w.pedida = id; w.elegir(id); abrirMundo('piezas', 'pieza'); $('#selpieza').value = id; }

// ---------- Paneles ----------
function pintarMundos() { $('#mundos').innerHTML = Object.entries(NOMBRES).map(([k, n]) => `<button data-m="${k}" aria-pressed="${k === est.mundo}">${n}</button>`).join(''); const z = $('#mundos'), b = z.querySelector('[aria-pressed=true]'); z.scrollLeft = b.offsetLeft - z.offsetLeft - z.clientWidth / 2 + b.offsetWidth / 2; }
function pintarVistas() { const w = mundos[est.mundo], v = est.mundo === 'afuera' ? V_FASE[PASOS[est.i].sup] : Object.keys(w.vistas); $('#vistas').innerHTML = v.map(k => `<button data-v="${k}" aria-pressed="${k === est.vista}">${V_NOM[k] || k}</button>`).join(''); }
function pintarPasos() { let f = ''; $('#pasos').innerHTML = PASOS.map((p, i) => `${p.fase !== f ? `<h3>${f = p.fase}</h3>` : ''}<button data-i="${i}" class="${i < est.i ? 'hecho' : ''}" ${i === est.i ? 'aria-current="step"' : ''}>${p.titulo}</button>`).join(''); const b = $('#pasos [aria-current]'), z = $('#pasos'); if (b) { z.scrollLeft = b.offsetLeft - z.clientWidth / 2 + b.offsetWidth / 2; if (z.scrollHeight > z.clientHeight + 4) { const y = b.offsetTop - z.offsetTop; if (y < z.scrollTop || y > z.scrollTop + z.clientHeight - 60) z.scrollTop = y - z.clientHeight / 2; } } }
let subAct = -1;
const subpaso = () => { const pr = PASOS[est.i].proc; let k = 0; pr.forEach(([a], j) => { if (est.p >= a - 1e-6) k = j; }); return k; };
function pintarCuerpo() {
  const P = PASOS[est.i], z = $('#cuerpo'); $('#fase').textContent = P.fase; $('#titulo').textContent = P.titulo; document.querySelectorAll('#solapas button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === est.solapa)); const mal = problemas(c), av = mal.length ? `<div class="aviso"><b>Revisá el diseño</b>${mal.join('<br>')}</div>` : '';
  if (est.solapa === 'hacer') z.innerHTML = `<p>${P.que}</p><h3>Por qué</h3><p>${P.porque}</p><h3>Procedimiento</h3><ol class="pr">${P.proc.map(([a, t], k) => `<li><button data-p="${a}" data-n="${k + 1}">${t}</button></li>`).join('')}</ol>${P.riesgos.length ? `<h3>Riesgos y cómo se controlan</h3><dl class="ri">${P.riesgos.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''}<h3>Equipos y objetos</h3><div class="chips">${P.equipos.map(k => `<button data-f="${k}">${FICHAS[k][0]}</button>`).join('')}</div>`;
  if (est.solapa === 'materiales') z.innerHTML = `<p>Cantidades calculadas para el diseño actual. ${P.params.length ? 'Se cambian en Cálculos.' : ''}</p>` + P.mat(c).map(([n, q, t, f]) => `<div class="mat">${f && FICHAS[f] ? `<button data-f="${f}">${n}</button>` : `<strong>${n}</strong>`}<b>${q}</b><span>${t}</span></div>`).join('');
  if (est.solapa === 'calculos') { z.innerHTML = `<div id="avisos">${av}</div>${P.params.length ? `<h3 style="margin-top:0">Cambiar el diseño</h3>${controles(P.params, d)}<button id="base">Volver al diseño base</button>` : ''}<div id="bloques"></div>`; pintarBloques(); }
  subAct = -1; marcarSub();
}
function pintarBloques() { const z = $('#bloques'); if (!z) return; z.innerHTML = PASOS[est.i].calc.map(b => { const [k, a] = b.split(':'); return BLOQUES[k](c, a); }).join('') || '<p class="nota">Este paso no tiene cálculos propios.</p>'; dibujarVentana(c); dibujarProduccion(c); dibujarTratamiento(c, est.p); const m = problemas(c); $('#avisos').innerHTML = m.length ? `<div class="aviso"><b>Revisá el diseño</b>${m.join('<br>')}</div>` : ''; }
function marcarSub() { const k = subpaso(); if (k === subAct) return; subAct = k; document.querySelectorAll('ol.pr button').forEach((b, j) => b.classList.toggle('on', j === k)); $('#ahora').textContent = PASOS[est.i].proc[k][1]; }
function pintarMarcas() { $('#marcas').innerHTML = PASOS[est.i].proc.slice(1).map(([a]) => `<i style="left:${a * 100}%"></i>`).join(''); }
const pintarPlay = () => { $('#bplay').textContent = est.jugando ? 'Pausar' : est.p >= 1 ? 'Repetir' : 'Reproducir'; };
function irPaso(i, { p = 0, sinHash } = {}) {
  est.i = acotar(i, 0, PASOS.length - 1); est.p = p; est.jugando = !quieto; const P = PASOS[est.i]; ponerSeguir(true); cerrarFicha(); if (mundos.piezas) mundos.piezas.pedida = null; abrirMundo(P.mundo); pintarPasos(); pintarCuerpo(); pintarMarcas(); pintarPlay(); $('#avance').value = est.p; $('#bant').disabled = est.i === 0; $('#bsig').disabled = est.i === PASOS.length - 1; $('#panel').scrollTop = 0; if (!sinHash) { try { history.replaceState(null, '', '#' + P.id); } catch { location.hash = P.id; } }
}
function ponerP(p) { est.p = acotar(p); aplicar(); $('#avance').value = est.p; marcarSub(); moverReloj(est.p); }
function cambiarDiseno() { c = Calc.todo(d); try { localStorage.setItem('loma-campana', JSON.stringify(d)); } catch { /* sin almacenamiento */ } pintarBloques(); clearTimeout(espera); espera = setTimeout(() => { ponerAlDia(); mundo(est.mundo); aplicar(); pintarRotulos(); if (est.mundo === 'subsuelo') irVista(est.vista); if (est.ficha) abrirFicha(est.ficha); }, 140); }

// ---------- Eventos ----------
$('#pasos').onclick = e => { const i = e.target.dataset.i; if (i !== undefined) irPaso(+i); };
$('#mundos').onclick = e => { const m = e.target.dataset.m; if (m) abrirMundo(m); };
$('#vistas').onclick = e => { const v = e.target.dataset.v; if (v) { if (['pozo', 'fractura'].includes(est.mundo)) ponerSeguir(['macro', 'cerca', 'adentro'].includes(v)); irVista(v); } };
$('#solapas').onclick = e => { if (e.target.dataset.t) { est.solapa = e.target.dataset.t; pintarCuerpo(); } };
$('#contenido').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.p !== undefined) { ponerP(+t.dataset.p + 0.001); } if (t.dataset.f) abrirFicha(t.dataset.f); if (t.id === 'base') { d = { ...Calc.BASE }; cambiarDiseno(); pintarCuerpo(); } });
$('#contenido').addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; const nu = typeof Calc.BASE[k] === 'number'; d[k] = nu ? +e.target.value : e.target.value; const o = $('#o-' + k); if (o) o.textContent = `${nf(d[k], 2)} ${CONTROLES[k][4]}`; cambiarDiseno(); });
$('#bant').onclick = () => irPaso(est.i - 1); $('#bsig').onclick = () => irPaso(est.i + 1);
$('#bplay').onclick = () => { if (est.p >= 1) ponerP(0); est.jugando = !est.jugando || est.p === 0; pintarPlay(); };
$('#avance').oninput = e => { est.jugando = false; pintarPlay(); ponerP(+e.target.value); };
$('#continuo').onchange = e => { est.continuo = e.target.checked; };
$('#rayos').oninput = e => mundos.subsuelo?.transparencia(+e.target.value); $('#despiece').oninput = e => { mundos.piezas.despiece = +e.target.value; };
$('#selpieza').innerHTML = PIEZAS.map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); $('#selpieza').onchange = e => { verPieza(e.target.value); if (FICHAS[e.target.value]) abrirFicha(e.target.value); };
const alternar = (b, f) => { $(b).onclick = () => { const v = $(b).getAttribute('aria-pressed') !== 'true'; $(b).setAttribute('aria-pressed', v); f(v); }; };
const ponerSeguir = v => { est.seguir = v; focoAnt = null; $('#bseguir').setAttribute('aria-pressed', v); };
alternar('#bgira', v => { mundos.piezas.gira = v; }); alternar('#bseguir', ponerSeguir); alternar('#bnoche', v => { est.noche = v; for (const w of Object.values(mundos)) w.noche?.(v); }); alternar('#brotulos', v => { est.rotulos = v; }); alternar('#blimpio', v => { document.body.classList.toggle('limpio', v); });
$('#bfuentes').onclick = () => { $('#fuentescuerpo').innerHTML = `<h2>Fuentes y supuestos</h2><p>Es una simulación de estudio. El pozo modelo es ficticio y no representa ninguno en particular.</p><h3>Publicado</h3><ul>${FUENTES.map(([q, n, u]) => `<li>${q}.<br><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul><h3>Supuesto</h3><ul>${SUPUESTOS.map(s => `<li>${s}</li>`).join('')}</ul>`; $('#fuentes').showModal(); };
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('#fuentes').open) return; if (e.key === 'ArrowRight') irPaso(est.i + 1); if (e.key === 'ArrowLeft') irPaso(est.i - 1); if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#bplay').click(); } });
addEventListener('hashchange', () => { const i = ORDEN_PASOS.indexOf(location.hash.slice(1)); if (i >= 0 && i !== est.i) irPaso(i, { sinHash: true }); });
const medir = () => { const W = lienzo3.parentElement.clientWidth, H = lienzo3.parentElement.clientHeight; if (!W || !H) return; ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }; const obsLienzo = new ResizeObserver(medir); obsLienzo.observe(lienzo3.parentElement);
let anchoPanel = 0; const obsPanel = new ResizeObserver(() => { const w = $('#cuerpo').clientWidth; if (w !== anchoPanel) { anchoPanel = w; dibujarVentana(c); dibujarProduccion(c); dibujarTratamiento(c, est.p); } }); obsPanel.observe($('#cuerpo'));

// ---------- Bucle ----------
let ant = 0, tt = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const dt = Math.min(0.06, (ahora - ant) / 1000 || 0); ant = ahora; const w = mundos[est.mundo]; if (!w) return; if (!quieto || est.jugando) tt += dt;
  if (est.jugando) { const P = PASOS[est.i]; ponerP(est.p + dt / P.dur); if (est.p >= 1) { if (est.continuo && est.i < PASOS.length - 1) irPaso(est.i + 1); else { est.jugando = false; pintarPlay(); } } }
  if (vuelo) { const k = acotar((ahora - vuelo.t0) / vuelo.ms), s = k * k * (3 - 2 * k); cam.position.lerpVectors(vuelo.a.p, vuelo.b.p, s); ctl.target.lerpVectors(vuelo.a.t, vuelo.b.t, s); if (k >= 1) vuelo = null; }
  else if (sigue(w)) { const f = w.foco(); if (f) { const del = f.clone().sub(ctl.target).multiplyScalar(1 - Math.exp(-dt * 5)); ctl.target.add(del); cam.position.add(del); } }
  w.animar(tt, dt); ctl.update(); ren.render(w.escena, cam); ubicarRotulos();
}
window.loma = { est, irPaso, ponerP, abrirMundo, verPieza, irVista, mundos, ren, cam, ctl, get c() { return c; } };
setTimeout(() => { medir(); $('#cargatxt').textContent = 'Dibujando el terreno y los equipos'; setTimeout(() => { const i = ORDEN_PASOS.indexOf(location.hash.slice(1)); irPaso(Math.max(0, i), { sinHash: true }); requestAnimationFrame(cuadro); window.listo = true; $('#carga').classList.add('fin'); setTimeout(() => { $('#ayuda').style.opacity = 0; }, 14000); }, 60); }, 30);
