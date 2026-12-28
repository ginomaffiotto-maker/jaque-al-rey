// La mesa en 3D: tablero, luces, cámara, animaciones y toques.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EJERCITOS, tallar } from './ejercitos.js';
import { geometrias, materiales, tapas, veteado, TABLEROS, CAL, mover, junta } from './fichas.js';
import { aligerar } from './aligerar.js';

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const X = s => (s & 7) - 3.5, Z = s => 3.5 - (s >> 4);
// Calidad: 0 alta, 1 media (fichas con menos triángulos), 2 liviana. En "auto" arranca según el aparato y baja sola si los cuadros tardan.
const NIV = [{ px: 2, mapa: 2048 }, { px: 1.5, mapa: 1024 }, { px: 1.1, mapa: 1024 }], TOQUE = matchMedia('(pointer: coarse)').matches;
export function crearEscena(canvas, calIni = 'auto') {
  const inicial = c => c === 'alta' ? 0 : c === 'liviana' ? 2 : TOQUE || (navigator.hardwareConcurrency || 8) < 4 ? 1 : 0;
  let cal = calIni, niv = inicial(cal); CAL.liviana = niv > 0;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  r.shadowMap.enabled = true; r.shadowMap.type = niv ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .5, 90);
  const pm = new THREE.PMREMGenerator(r); esc.environment = pm.fromScene(new RoomEnvironment(), .04).texture; esc.environmentIntensity = .34;
  const lamp = new THREE.SpotLight('#ffdcae', 520, 40, .62, .95, 2); lamp.position.set(-5.5, 11, 3.5); lamp.target.position.set(.4, 0, 0); lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(NIV[niv].mapa); lamp.shadow.camera.near = 5; lamp.shadow.camera.far = 22; lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .02; lamp.shadow.radius = 5;
  const rel = new THREE.DirectionalLight('#9fb8e0', .55); rel.position.set(6, 6, -7);
  esc.add(lamp, lamp.target, rel);

  // ---- tablero ----
  const G = { tab: new THREE.Group(), pz: new THREE.Group(), marcas: new THREE.Group(), flechas: new THREE.Group(), estrellas: new THREE.Group(), coord: new THREE.Group() };
  esc.add(...Object.values(G));
  const casillas = osc => {
    const L = []; for (let f = 0; f < 8; f++) for (let c = 0; c < 8; c++) if (((f + c) % 2 === 0) === osc) {
      const g = new THREE.PlaneGeometry(1, 1).toNonIndexed(); g.deleteAttribute('uv'); g.rotateX(-Math.PI / 2); g.translate(c - 3.5, 0, 3.5 - f);
      const o = new Float32Array(18); for (let i = 0; i < 18; i += 3) { o[i] = c * 3.7 + f; o[i + 1] = f * 5.3 + c * 1.1; o[i + 2] = 0; } g.setAttribute('aOff', new THREE.BufferAttribute(o, 3)); L.push(g);
    }
    return L;
  };
  const uneOff = L => { const g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'aOff']) { const n = L.reduce((s, q) => s + q.attributes[a].count, 0), v = new Float32Array(n * 3); let k = 0; for (const q of L) { v.set(q.attributes[a].array, k); k += q.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(v, 3)); } return g; };
  const gc = uneOff(casillas(false)), go = uneOff(casillas(true));
  function letra(t, color) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = 'italic 600 92px Newsreader, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(t, 64, 66); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; }
  let tablero = '';
  function ponTablero(id) {
    const T = TABLEROS[id] || TABLEROS.nogal; tablero = id; G.tab.clear(); G.coord.clear();
    const mat = (c, v, off, ru = .4) => veteado(new THREE.MeshPhysicalMaterial({ color: c, roughness: ru, clearcoat: .35, clearcoatRoughness: .3 }), T.tipo, T.f || .6, v, off);
    for (const [g, c, v] of [[gc, T.c, T.vc], [go, T.o, T.vo]]) { const m = new THREE.Mesh(g, mat(c, v, true)); m.receiveShadow = true; G.tab.add(m); }
    const osc = c => new THREE.Color(c).multiplyScalar(.45);
    const marco = new THREE.Mesh(new RoundedBoxGeometry(9.7, .55, 9.7, 5, .1), veteado(new THREE.MeshPhysicalMaterial({ color: T.marco, roughness: .38, clearcoat: .5, clearcoatRoughness: .25 }), T.tipo, .5, osc(T.marco))); marco.position.y = -.283; marco.castShadow = marco.receiveShadow = true; G.tab.add(marco);
    const oro = new THREE.MeshStandardMaterial({ color: T.oro, metalness: .85, roughness: .35 }), w = .035;
    for (const [a, b, x, z] of [[8.1, w, 0, 4.04], [8.1, w, 0, -4.04], [w, 8.1, 4.04, 0], [w, 8.1, -4.04, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(a, .012, b), oro); m.position.set(x, -.003, z); m.receiveShadow = true; G.tab.add(m); }
    const mesa = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), veteado(new THREE.MeshStandardMaterial({ color: T.mesa, roughness: .55 }), 1, .75, osc(T.mesa))); mesa.position.y = -.56; mesa.receiveShadow = true; G.tab.add(mesa);
    const fondo = new THREE.Color(T.mesa).multiplyScalar(.2); esc.background = fondo; esc.fog = new THREE.Fog(fondo, 20, 48);
    for (let i = 0; i < 8; i++) for (const lado of [0, 1]) {
      const p = (t, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.44, .44), new THREE.MeshBasicMaterial({ map: letra(t, T.oro), transparent: true, depthWrite: false })); m.rotation.set(-Math.PI / 2, 0, lado ? Math.PI : 0); m.position.set(x, .003, z); m.userData.lado = lado; G.coord.add(m); };
      const s = lado ? -1 : 1; p('abcdefgh'[i], i - 3.5, 4.42 * s); p(String(i + 1), -4.42 * s, 3.5 - i);
    }
    coordenadas(conCoord); sombra();
  }
  let conCoord = true, frente = 0;
  function coordenadas(si) { conCoord = si; G.coord.children.forEach(m => m.visible = si && m.userData.lado === frente); sucio = true; }

  // ---- fichas ----
  let pint0 = true, geo = [], mat, tap, jue = ['', ''], color = ''; const pla = n => jue[n] === 'planas';
  const en = new Map(); // casilla -> malla
  const manchaM = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 10, 32, 32, 32); g.addColorStop(0, 'rgba(20,6,2,.62)'); g.addColorStop(1, 'rgba(20,6,2,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); })();
  const manchaG = new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2), tapaG = new THREE.CircleGeometry(.355, 40).rotateX(-Math.PI / 2);
  let retratando = false;
  function nueva(p) {
    const k = p & 7, n = p >> 3, m = new THREE.Mesh(geo[n][k], mat[n]); m.castShadow = m.receiveShadow = true; m.userData = { p };
    if (pla(n)) { const t = new THREE.Mesh(tapaG, tap[n][k]); t.position.y = .1125; t.receiveShadow = true; m.add(t); }
    const s = new THREE.Mesh(manchaG, manchaM); s.position.y = .006; s.renderOrder = 1; m.add(s); gira(m); if (est && !retratando) izar(m); return m;
  }
  function gira(m) { const { p } = m.userData, n = p >> 3, k = p & 7; m.rotation.y = pla(n) ? (frente ? Math.PI : 0) : EJERCITOS[jue[n]] && k !== 2 ? (n ? .3 : 1.95) : k === 2 ? (n ? -Math.PI / 2 + .6 : Math.PI / 2 - .6) : k === 3 ? (n ? .5 : -.5) : 0; }
  function ponFichas(j, c, j2 = j, pintadas = true) {
    jue = [j, j2 || j]; color = c; pint0 = pintadas; geo = jue.map(q => EJERCITOS[q] ? tallar(q) : geometrias(q)); if (niv) geo = geo.map(L => Object.fromEntries(Object.entries(L).map(([k, g]) => [k, aligerar(g, niv > 1 ? 1500 : 2600)])));
    const L = jue.map((q, n) => EJERCITOS[q]?.col[jue[0] === jue[1] ? n : 0]); if (jue[0] !== jue[1] && L[0] && L[1]) { const C = EJERCITOS[jue[1]].col, lej = x => { const a = new THREE.Color(L[0]), b = new THREE.Color(x); return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b); }; L[1] = lej(C[1]) > .3 ? C[1] : C[0]; }
    mat = materiales(c, pintadas && (L[0] || L[1]) ? L.map(x => x || '#fff') : null); tap = jue.includes('planas') ? tapas(c) : null;
    for (const [s, m] of [...en]) { G.pz.remove(m); const q = nueva(m.userData.p); q.position.set(X(s), 0, Z(s)); G.pz.add(q); en.set(s, q); }
    sombra();
  }
  const anims = new Set();
  const facil = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  function anima(ms, f, fin, demora = 0) { if (quieto) { ms = Math.min(ms, 1); demora = 0; } const a = { t0: performance.now() + demora, ms, f, fin }; anims.add(a); sucio = true; pedir(); return a; }
  function saca(m, golpe) { m.children.forEach(h => h.material === manchaM && (h.visible = false)); const y = m.position.y, gx = golpe ? (Math.random() - .5) * 1.6 : 0; anima(golpe ? 430 : 200, t => { m.position.y = y + Math.sin(t * Math.PI) * .7 * !!golpe; m.rotation.z = gx * t; m.scale.setScalar(Math.max(.001, 1 - t * t)); }, () => G.pz.remove(m)); }
  // Lleva el tablero a la posición t (Int8Array 0x88). Las fichas que cambian se deslizan.
  function poner(t, { rapido = false, caen = false } = {}) {
    const faltan = [], sobran = [];
    for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const m = en.get(s), a = m ? m.userData.p : 0, b = t[s]; if (a !== b) { if (a) sobran.push(s); if (b) faltan.push(s); } }
    const van = [];
    for (const h of [...faltan]) {
      let mejor = -1, dm = 99; for (const d of sobran) if (en.get(d).userData.p === t[h]) { const q = Math.abs(X(d) - X(h)) + Math.abs(Z(d) - Z(h)); if (q < dm) { dm = q; mejor = d; } }
      if (mejor >= 0) { van.push([en.get(mejor), h]); sobran.splice(sobran.indexOf(mejor), 1); faltan.splice(faltan.indexOf(h), 1); en.delete(mejor); }
    }
    const pelea = accion && !rapido && !quieto && van.length === 1 && sobran.length === 1 && !faltan.length ? combate(van[0][0], van[0][1], sobran[0]) : null;
    if (!pelea) for (const d of sobran) { const m = en.get(d); en.delete(d); if (rapido) G.pz.remove(m); else setTimeout(() => saca(m, van.length > 0), van.length && !quieto ? 200 : 0); }
    for (const [m, h] of van) {
      en.set(h, m); if (m.userData.an) anims.delete(m.userData.an); const x0 = m.position.x, y0 = m.position.y, z0 = m.position.z, x1 = X(h), z1 = Z(h), d = Math.hypot(x1 - x0, z1 - z0), salto = (m.userData.p & 7) === 2 ? 1.15 : .22 + d * .03, ry = m.rotation.y;
      m.userData.an = anima(rapido ? 1 : d < .05 ? 90 : 300 + d * 32, q => { const e = facil(q); m.position.set(x0 + (x1 - x0) * e, y0 * (1 - e) + Math.sin(Math.PI * e) * (d < .6 ? 0 : salto), z0 + (z1 - z0) * e); if (pelea?.giro) m.rotation.y = ry + e * Math.PI * 4; }, () => { m.userData.an = null; m.position.set(x1, 0, z1); gira(m); if (!rapido && d > .05) api.alApoyar?.(); }, pelea?.demora || 0);
    }
    faltan.forEach(h => { const m = nueva(t[h]); en.set(h, m); G.pz.add(m); m.position.set(X(h), 0, Z(h)); if (rapido || quieto) return; const esp = caen ? ((h & 7) * 34 + (h >> 4) * 26) : 0, T = 380 + esp; m.position.y = 3; m.scale.setScalar(.001); anima(T, q => { const u = Math.max(0, (q * T - esp) / 380), e = 1 - (1 - u) ** 3; m.position.y = (1 - e) * 2.2; m.scale.setScalar(Math.max(.001, Math.min(1, u * 2.4))); }); });
    sucio = true; pedir();
  }

  // ---- capturas con acción ----
  let accion = true;
  const humoT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  function nube(x, y, z, color = '#e9dcc8', n = 11, tam = .5, vel = 1, ms = 760) {
    const L = Array.from({ length: n }, () => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: humoT, color, transparent: true, depthWrite: false })); const a = Math.random() * 6.3, v = (.35 + Math.random() * .6) * vel; q.userData = [Math.cos(a) * v, .3 + Math.random() * .9 * vel, Math.sin(a) * v, tam * (.6 + Math.random() * .8)]; q.renderOrder = 6; esc.add(q); return q; });
    anima(ms, t => L.forEach(q => { const [a, b, c, k] = q.userData, e = 1 - (1 - t) ** 2; const g = k * (.35 + e); q.scale.setScalar(g); q.position.set(x + a * e, Math.max(y + b * e, g * .5 + .02), z + c * e); q.material.opacity = (1 - t) * .9; }), () => L.forEach(q => { esc.remove(q); q.material.dispose(); }));
  }
  function chispas(x, y, z) { const L = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(gEst, new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd34d' : '#fff3d0', transparent: true, toneMapped: false })); esc.add(m); return m; }); anima(560, t => L.forEach((m, i) => { const a = i / 6 * 6.28, e = 1 - (1 - t) ** 2; m.position.set(x + Math.cos(a) * e * .95, y + e * .55 + Math.sin(i * 2) * .15, z + Math.sin(a) * e * .95); m.scale.setScalar(.5 * (1 - t * .6)); m.quaternion.copy(cam.quaternion); m.rotateZ(t * 5 + i); m.material.opacity = 1 - t * t; }), () => L.forEach(m => { esc.remove(m); m.material.dispose(); })); }
  function combate(m, h, d) { // devuelve cuánto espera el atacante antes de moverse
    const v = en.get(d), k = m.userData.p & 7, a = jue[m.userData.p >> 3], x0 = m.position.x, z0 = m.position.z, vx = X(d), vz = Z(d), l = Math.hypot(vx - x0, vz - z0) || 1, ux = (vx - x0) / l, uz = (vz - z0) / l; en.delete(d); if (v.userData.an) { anims.delete(v.userData.an); v.position.set(vx, 0, vz); }
    const tiro = a === 'napoleon' && k === 4 ? 'canon' : a === 'incas' && k === 2 ? 'escupe' : k === 3 ? 'magia' : k === 4 && l > 1.3 ? 'piedra' : '';
    let golpe, demora = 0;
    if (tiro) {
      const vuelo = 170 + l * 42, sale = tiro === 'canon' ? 230 : 160, [col, r, y0] = { canon: ['#24262b', .13, .62], escupe: ['#cfe6a0', .09, 1.1], magia: ['#ffe48a', .13, 1.15], piedra: ['#8d8478', .14, 1.05] }[tiro];
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), tiro === 'magia' ? new THREE.MeshBasicMaterial({ color: col, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: col, roughness: .5 })); b.castShadow = true; b.visible = false; esc.add(b);
      anima(sale, t => { const q = Math.sin(t * Math.PI) * .16; m.position.x = x0 - ux * q; m.position.z = z0 - uz * q; }, () => { b.visible = true; if (tiro === 'canon') { nube(x0 + ux * .5, .65, z0 + uz * .5, '#fff1d6', 14, .62, 1.1, 900); nube(x0 + ux * .45, .65, z0 + uz * .45, '#ff9a2e', 5, .5, .5, 260); } api.alAccion?.(tiro); });
      const alto = { canon: .25, escupe: .35, magia: .15, piedra: 1.1 }[tiro];
      anima(vuelo, t => { b.position.set(x0 + (vx - x0) * t, y0 + (.5 - y0) * t + Math.sin(t * Math.PI) * alto * Math.min(1, l / 3), z0 + (vz - z0) * t); b.rotation.x += .3; if (tiro === 'magia') b.scale.setScalar(1 + Math.sin(t * 30) * .2); }, () => esc.remove(b), sale);
      golpe = sale + vuelo; demora = golpe + 170;
    } else golpe = (300 + l * 32) * .62;
    setTimeout(() => {
      if (!v.parent) return; api.alAccion?.(tiro === 'escupe' ? 'plaf' : k === 5 ? 'giro' : 'golpe'); chispas(vx, .7, vz); nube(vx, .3, vz, { escupe: '#cfe6a0', magia: '#ffe9a8' }[tiro] || '#dccbb0', 12, .55);
      v.children.forEach(c => c.material === manchaM && (c.visible = false)); const q0 = v.quaternion.clone(), eje = new THREE.Vector3(uz, 0, -ux), q = new THREE.Quaternion(), fz = tiro === 'canon' ? 2.5 : 1.5;
      anima(640, t => { v.position.set(vx + ux * fz * t, Math.max(0, Math.sin(Math.min(1, t * 1.15) * Math.PI) * 1.05), vz + uz * fz * t); v.quaternion.copy(q.setFromAxisAngle(eje, t * 5.6)).multiply(q0); v.scale.setScalar(Math.max(.001, t > .7 ? 1 - (t - .7) / .3 : 1)); }, () => { nube(v.position.x, .3, v.position.z, '#f4ead8', 7, .4, .7, 520); G.pz.remove(v); });
    }, golpe);
    return { demora, giro: k === 5 };
  }
  // ---- estandarte propio en las torres y números sobre el tablero ----
  let est = null; const gBan = (() => { const g = new THREE.PlaneGeometry(.42, .28, 10, 1); g.translate(.21, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 13) * .035 * p.getX(i) * 3); g.computeVertexNormals(); return g; })(), gPal = new THREE.CylinderGeometry(.013, .013, .46, 8), mPal = new THREE.MeshStandardMaterial({ color: '#d9b26a', metalness: .7, roughness: .4 });
  function izar(m) { m.children.filter(c => c.userData.ban).forEach(c => m.remove(c)); const p = m.userData.p; if (!est || (p & 7) !== 4 || p >> 3 !== est.n || pla(est.n)) return; const g = m.geometry; g.boundingBox || g.computeBoundingBox(); const y = g.boundingBox.max.y - .03, q = new THREE.Group(), b = new THREE.Mesh(gBan, est.mat), l = new THREE.Mesh(gPal, mPal); q.userData.ban = true; l.position.y = .23; b.position.y = .32; b.castShadow = true; q.add(b, l); q.position.y = y; q.rotation.y = -m.rotation.y; m.add(q); }
  function estandarte(c, n) { if (c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; est = { n, mat: new THREE.MeshStandardMaterial({ map: t, side: 2, roughness: .7 }) }; } else est = null; en.forEach(izar); sombra(); }
  G.num = new THREE.Group(); esc.add(G.num);
  function numeros(L) { G.num.clear(); for (const [s, t, c] of L) { const f = new THREE.Mesh(gCas, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .75, depthWrite: false, toneMapped: false })); f.position.set(X(s), .012, Z(s)); const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ map: letra(t, '#fffaf0'), transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(X(s), .016, Z(s)); f.renderOrder = 2; m.renderOrder = 3; G.num.add(f, m); } sucio = true; pedir(); }

  // ---- marcas sobre las casillas ----
  const gCas = new THREE.PlaneGeometry(.98, .98).rotateX(-Math.PI / 2), gPun = new THREE.CircleGeometry(.15, 28).rotateX(-Math.PI / 2), gAro = new THREE.RingGeometry(.37, .46, 44).rotateX(-Math.PI / 2);
  const M = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
  const TIPO = { ult: [gCas, M('#ffc23d', .36)], sel: [gCas, M('#ff6a3d', .62)], ir: [gPun, M('#ff6a3d', .88)], comer: [gAro, M('#ff6a3d', .95)], jaque: [gCas, M('#ff1f1f', .62)], peligro: [gAro, M('#ffb300', .95)], cursor: [gAro, M('#ffffff', .95)], bien: [gCas, M('#4fbf6a', .6)], mal: [gCas, M('#ff2b2b', .6)], centro: [gCas, M('#ffd76a', .3)], camino: [gAro, M('#fff1d0', .7)], suger: [gAro, M('#ff6a3d', .95)] };
  function marcar(L) { G.marcas.clear(); L.forEach(([s, t], i) => { const [g, m] = TIPO[t], q = new THREE.Mesh(g, m); q.position.set(X(s), .008 + i * .0004, Z(s)); q.renderOrder = 2 + (t === 'cursor'); G.marcas.add(q); }); sucio = true; pedir(); }
  function flechas(L) {
    G.flechas.clear();
    for (const [d, h, c = '#ff6a3d', o = .85] of L) {
      const x = X(h) - X(d), z = Z(h) - Z(d), l = Math.hypot(x, z) - .1, s = new THREE.Shape(); s.moveTo(-.055, .12); s.lineTo(-.075, l - .32); s.lineTo(-.2, l - .34); s.lineTo(0, l); s.lineTo(.2, l - .34); s.lineTo(.075, l - .32); s.lineTo(.055, .12);
      const g = new THREE.ShapeGeometry(s).rotateX(Math.PI / 2), m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: 2, toneMapped: false }), q = new THREE.Mesh(g, m); q.position.set(X(d), .02, Z(d)); q.rotation.y = Math.atan2(x, z); q.renderOrder = 4; G.flechas.add(q);
    }
    sucio = true; pedir();
  }
  const gEst = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? .13 : .29; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }); g.translate(0, 0, -.035); return g; })(), mEst = new THREE.MeshPhysicalMaterial({ color: '#ffb81f', metalness: .55, roughness: .25, clearcoat: 1, emissive: '#c25a00', emissiveIntensity: .25 });
  const gMon = (() => { const g = new THREE.CylinderGeometry(.25, .25, .07, 32); g.rotateX(Math.PI / 2); return g; })();
  function estrellas(L, monedas) { G.estrellas.clear(); for (const s of L) { const m = new THREE.Mesh(monedas ? gMon : gEst, mEst); m.castShadow = true; m.position.set(X(s), .48, Z(s)); G.estrellas.add(m); } sombra(); }
  // papelitos de festejo
  function festejar() {
    if (quieto) return; const n = 130, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, .2), new THREE.MeshBasicMaterial({ side: 2, toneMapped: false }), n), D = new THREE.Object3D(), P = [], c = new THREE.Color();
    for (let i = 0; i < n; i++) { P.push([(Math.random() - .5) * 8, 4 + Math.random() * 4, (Math.random() - .5) * 8, Math.random() * 6, 2 + Math.random() * 5, (Math.random() - .5) * 2]); m.setColorAt(i, c.set(['#e8502f', '#f6c445', '#f4ebd8', '#3f8fb5', '#5da35a'][i % 5])); }
    m.frustumCulled = false; esc.add(m); anima(3400, t => { P.forEach((p, i) => { D.position.set(p[0] + p[5] * t + Math.sin(t * 9 + i) * .2, Math.max(-.5, p[1] + 1.5 * t - 11 * t * t * (.6 + p[4] / 14)), p[2]); D.rotation.set(t * p[4] * 3, p[3], t * p[4] * 2); D.scale.setScalar(t > .85 ? (1 - t) / .15 : 1); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.instanceMatrix.needsUpdate = true; }, () => esc.remove(m));
  }

  // ---- cámara ----
  const ctl = new OrbitControls(cam, canvas); ctl.enablePan = false; ctl.enableDamping = !quieto; ctl.dampingFactor = .09; ctl.maxPolarAngle = 1.44; ctl.rotateSpeed = .7; ctl.minDistance = 6; ctl.maxDistance = 34; canvas.style.touchAction = 'none';
  let vista = 'jugador', libre = { x: 0, y: 0, w: 1, h: 1 }, propia = false, viaje = null;
  const ELEV = { jugador: 54, cine: 31, arriba: 89.6 };
  function destino() {
    const el = THREE.MathUtils.degToRad(ELEV[vista]), az = (frente ? Math.PI : 0) + (vista === 'cine' ? .2 : 0), dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const q = new THREE.PerspectiveCamera(cam.fov, libre.w / libre.h, .1, 100), v = new THREE.Vector3(), tg = new THREE.Vector3(0, vista === 'arriba' ? 0 : .15, 0), pts = [];
    const b = conCoord ? 4.86 : 4.3; for (const x of [-b, b]) for (const z of [-b, b]) pts.push([x, 0, z]); if (vista !== 'arriba') for (const x of [-3.8, 3.8]) pts.push([x, 1.45, frente ? 3.5 : -3.5]);
    let lo = 5, hi = 60, cy = 0;
    for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; q.position.copy(tg).addScaledVector(dir, d); q.lookAt(tg); q.updateMatrixWorld(); let mx = 0, y0 = 9, y1 = -9; for (const p of pts) { v.set(...p).project(q); mx = Math.max(mx, Math.abs(v.x)); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } cy = (y0 + y1) / 2; if (mx < .97 && (y1 - y0) / 2 < .95) hi = d; else lo = d; }
    return { p: tg.clone().addScaledVector(dir, hi), tg, cy };
  }
  let subir = 0;
  function encuadre() { const W = canvas.clientWidth, H = canvas.clientHeight; cam.aspect = libre.w / libre.h; cam.setViewOffset(libre.w, libre.h, -libre.x, -libre.y - subir * libre.h / 2, W, H); }
  function camara(ms = 700) {
    const { p, tg, cy } = destino(), s0 = subir; propia = false; ctl.enableDamping = false;
    const a = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), b = new THREE.Spherical().setFromVector3(p.clone().sub(tg)); let dt = b.theta - a.theta; dt -= Math.round(dt / (2 * Math.PI)) * 2 * Math.PI;
    if (viaje) anims.delete(viaje); const s = new THREE.Spherical(), t0 = ctl.target.clone();
    viaje = anima(ms, t => { const e = facil(t); s.set(a.radius + (b.radius - a.radius) * e, a.phi + (b.phi - a.phi) * e, a.theta + dt * e); subir = s0 + (cy - s0) * e; ctl.target.lerpVectors(t0, tg, e); cam.position.setFromSpherical(s).add(ctl.target); cam.lookAt(ctl.target); encuadre(); }, () => { viaje = null; ctl.enableDamping = !quieto; ctl.update(); });
  }
  ctl.addEventListener('start', () => { propia = true; if (viaje) { anims.delete(viaje); viaje = null; } });
  ctl.addEventListener('change', () => { sucio = true; pedir(); });
  function medir(rect) { const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, NIV[niv].px)); r.setSize(W, H, false); libre = rect; if (propia) encuadre(); else camara(1); sucio = true; pedir(); }
  function luz() { const ar = vista === 'arriba', g = frente ? -1 : 1, [x, y, z] = ar ? [-13, 10, 9] : [-5.5, 11, 3.5]; lamp.position.set(x * g, y, z * g); rel.position.set(6 * g, 6, -7 * g); lamp.intensity = ar ? 1050 : 520; lamp.angle = ar ? .48 : .62; lamp.shadow.camera.far = ar ? 32 : 22; lamp.shadow.camera.updateProjectionMatrix(); sombra(); }
  function lado(n, ms) { if (frente !== n) { frente = n; luz(); coordenadas(conCoord); if (jue.includes('planas')) en.forEach(gira); } camara(ms); }

  // ---- calidad ----
  function ponNivel(n) {
    if (n === niv) return; niv = n; CAL.liviana = n > 0; r.shadowMap.type = n ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; lamp.shadow.mapSize.setScalar(NIV[n].mapa); lamp.shadow.map?.dispose(); lamp.shadow.map = null;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, NIV[n].px)); r.setSize(canvas.clientWidth, canvas.clientHeight, false); for (const a of [...anims]) if (a !== viaje) { a.f(1); anims.delete(a); a.fin?.(); }
    if (tablero) ponTablero(tablero); if (jue[0]) ponFichas(jue[0], color, jue[1], pint0); esc.traverse(o => { if (o.material) o.material.needsUpdate = true; }); sombra();
  }
  let tAnt = 0, tiempos = [], bajar = false, par = 0;
  function cronometro(t, sigue) { // mide solo cuadros seguidos de una animación
    if (tAnt && t - tAnt < 400) tiempos.push(t - tAnt); tAnt = sigue ? t : 0; if (cal !== 'auto' || tiempos.length < 24) return;
    const m = tiempos.sort((a, b) => a - b)[12]; tiempos = []; if (m > 27 && niv < 2) bajar = true;
  }
  // ---- ciclo de dibujo: solo cuando algo cambia ----
  let sucio = true, pedido = 0, sombras = true; const sombra = () => { sombras = sucio = true; pedir(); };
  function pedir() { if (!pedido) pedido = requestAnimationFrame(cuadro); }
  function cuadro(t) {
    pedido = 0; const mov = anims.size > 0;
    for (const a of [...anims]) { if (performance.now() < a.t0) continue; const q = Math.min(1, Math.max(0, (performance.now() - a.t0) / a.ms)); a.f(q); if (q >= 1) { anims.delete(a); a.fin?.(); } }
    if (G.estrellas.children.length && !quieto) { G.estrellas.children.forEach((m, i) => { m.rotation.y = t / 700 + i; m.position.y = .48 + Math.sin(t / 420 + i) * .05; }); sombras = sucio = true; }
    if (!viaje && ctl.update()) sucio = true;
    if (mov) { sucio = true; if (niv < 2 || !anims.size || ++par % 2) sombras = true; }
    if (sucio) { sucio = false; const dc = cam.position.length(); esc.fog.near = dc + 5; esc.fog.far = dc + 32; r.shadowMap.needsUpdate = sombras; sombras = false; r.render(esc, cam); }
    const sigue = anims.size > 0 || (G.estrellas.children.length > 0 && !quieto); cronometro(t || performance.now(), sigue || !!ini); if (sigue) pedir(); else if (bajar && !ini) { bajar = false; ponNivel(niv + 1); }
  }

  // ---- toques ----
  const rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt = new THREE.Vector3();
  function apunta(e) { const b = canvas.getBoundingClientRect(); rayo.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam); }
  function piso(e) { apunta(e); if (!rayo.ray.intersectPlane(plano, pt)) return -1; const c = Math.floor(pt.x + 4), f = Math.floor(4 - pt.z); return c < 0 || c > 7 || f < 0 || f > 7 ? -1 : f * 16 + c; }
  function fichas(e) { // todas las fichas bajo el dedo, de adelante hacia atrás
    const q = piso(e); apunta(e); const L = []; for (const h of rayo.intersectObjects([...en.values()], false)) for (const [s, m] of en) if (m === h.object && !L.includes(s)) L.push(s); if (en.has(q) && !L.includes(q)) L.push(q); return L; }
  const ficha = (e, toque) => { const L = fichas(e); return (api.elegir ? api.elegir(L, toque) : L[0]) ?? -1; };
  let ini = null;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary) { ini = null; return; } const s = ficha(e, true); ini = { x: e.clientX, y: e.clientY, s, piso: piso(e), t: performance.now() };
    if (s >= 0 && api.puedeArrastrar?.(s)) { ini.arr = en.get(s); ctl.enabled = false; canvas.setPointerCapture(e.pointerId); }
  }, true);
  canvas.addEventListener('pointermove', e => {
    if (ini?.arr) { if (!ini.mov && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 8) { ini.mov = true; api.alTomar?.(ini.s); } if (ini.mov) { apunta(e); if (rayo.ray.intersectPlane(plano, pt)) { ini.arr.position.set(THREE.MathUtils.clamp(pt.x, -4.6, 4.6), .32, THREE.MathUtils.clamp(pt.z, -4.6, 4.6)); sombra(); } } }
    else if (e.pointerType === 'mouse' && !ini) { const s = ficha(e); canvas.style.cursor = s >= 0 && api.puedeArrastrar?.(s) ? 'grab' : ''; }
  });
  const soltar = e => {
    ctl.enabled = true; const i = ini; ini = null; if (!i) return;
    if (i.mov) { const h = e.type === 'pointerup' ? piso(e) : -1; const m = i.arr; if (h < 0 || !api.alSoltar?.(i.s, h)) { const { x, y, z } = m.position, X1 = X(i.s), Z1 = Z(i.s); anima(180, t => m.position.set(x + (X1 - x) * t, y * (1 - t), z + (Z1 - z) * t)); } return; }
    if (e.type === 'pointerup' && Math.hypot(e.clientX - i.x, e.clientY - i.y) < 9) api.alTocar?.(i.s, i.piso);
  };
  canvas.addEventListener('pointerup', soltar); canvas.addEventListener('pointercancel', soltar);

  // Retrato de cada pieza para el panel
  function retratos() {
    retratando = true;
    const S = 168, rt = new THREE.WebGLRenderTarget(S, S, { samples: 4 }), e2 = new THREE.Scene(), c2 = new THREE.PerspectiveCamera(20, 1, .1, 20), out = {}, buf = new Uint8Array(S * S * 4), cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    e2.environment = esc.environment; e2.environmentIntensity = .5; const l = new THREE.DirectionalLight('#ffe6c4', 1.7); l.position.set(-2, 3, 3); e2.add(l);
    for (let n = 0; n < 2; n++) for (let k = 1; k < 7; k++) {
      const plana = pla(n), fig = EJERCITOS[jue[n]]; c2.position.set(0, plana ? 3.2 : 1.9, plana ? .9 : 4.6); const m = nueva(k | n << 3); m.children.forEach(c => c.material === manchaM && (c.visible = false)); m.rotation.y = plana ? 0 : k === 2 ? -.45 : fig ? .3 : k === 3 ? .5 : .2; e2.add(m); geo[n][k].computeBoundingBox(); const h = geo[n][k].boundingBox.max.y; c2.lookAt(0, h / 2, 0); c2.zoom = plana ? 1.15 : 2.05 / Math.max(h * 1.16, 1.12); c2.updateProjectionMatrix();
      r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(e2, c2); r.readRenderTargetPixels(rt, 0, 0, S, S, buf); e2.remove(m);
      const im = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = (j * S + i) * 4, b = ((S - 1 - j) * S + i) * 4, al = buf[a + 3] / 255 || 1; for (let q = 0; q < 3; q++) { const li = Math.min(1, buf[a + q] / 255 / al); im.data[b + q] = 255 * (li <= .0031308 ? 12.92 * li : 1.055 * li ** (1 / 2.4) - .055); } im.data[b + 3] = buf[a + 3]; }
      x.putImageData(im, 0, 0); out[k | n << 3] = cv.toDataURL();
    }
    retratando = false; r.setRenderTarget(null); rt.dispose(); sucio = true; pedir(); return out;
  }
  const api = { calidad: c => { cal = c; tiempos = []; ponNivel(inicial(c)); }, get nivel() { return niv; }, fijar: v => { ctl.enableRotate = ctl.enableZoom = !v; if (v) { const d = ctl.enableDamping; ctl.enableDamping = false; ctl.update(); ctl.enableDamping = d; } }, estandarte, numeros, nube: (s, c) => nube(X(s), .3, Z(s), c, 14, .6), accion: v => { accion = v; }, poner, marcar, flechas, estrellas, festejar, ponTablero, ponFichas, coordenadas, camara, medir, lado, retratos, vista: v => { vista = v; luz(); ctl.minPolarAngle = 0; camara(); }, get frente() { return frente; }, dibujar: () => { sucio = sombras = true; cuadro(performance.now()); }, _: { cam, r, esc, en, ctl } };
  return api;
}
