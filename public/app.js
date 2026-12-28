// El juego: menús, modos, entrenador, lecciones, desafíos, aperturas, repaso y reloj.
import { crearEscena } from './escena.js';
import { TABLEROS, FICHAS, COLORES } from './fichas.js';
import { EJERCITOS, BATALLAS } from './ejercitos.js';
import { REINOS, MINIS, COLORES_P, EMBLEMAS, GORROS, PIELES, PELOS, PERSONAJE, REYES, escudo, avatar, ficha, mapa } from './aventura.js';
import { decir, callar, preparar, oral, hablando, decirComo } from './voz.js';
import { VOZ, JEFES, traer, elegir, decidir, sucesos, estado, logro, anotarFin, historia } from './dialogo.js';
import { WEB, ENLACE, empacar, traerProgreso, abrirPaquete } from './pasar.js';
import * as Red from './red.js';
import { qrSVG } from './qr.js';
import { MAESTROS, cargarGM, cerrarGM, jugarGM, comentarGM } from './gm.js';
import { Reloj, MODOS, hora } from './reloj.js';
const A = Ajedrez, $ = i => document.getElementById(i), espera = ms => new Promise(r => setTimeout(r, ms));
const azar = n => Math.floor(Math.random() * n), PIEZA = ['', 'el peón', 'el caballo', 'el alfil', 'la torre', 'la dama', 'el rey'];

// ---------- Lo que queda guardado en este navegador ----------
const VACIO = () => ({ lec: {}, des: {}, gan: {}, rec: {}, epi: {}, lin: {}, dia: {}, ult: { gm: null, elo: 250, color: 'b', variante: 'clasico', reloj: 'no' }, op: { tablero: 'nogal', fichas: 'staunton', fichas2: '', pintadas: true, color: 'madera', vista: 'jugador', coord: true, posibles: true, peligro: false, coach: true, sonido: true, ingles: true, sugiere: false, nino: false, comp: false, voz: true, accion: true, dia: true, vozp: true, ayAb: false }, partida: null, reloj: null, cfg: null, hist: [], av: { j: {}, m: {}, p: {} }, aj: { j: {}, m: 0, l: 300 }, per: null, mini: {}, elo: { v: null, n: 0, max: 0, g: 0, e: 0, p: 0, h: [] } });
const leer = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, anotar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let U = leer('sala-ajedrez-jugadores') || { act: '', L: [{ id: '', n: '' }] }, D;
const llave = () => 'sala-ajedrez' + (U.act ? '-' + U.act : ''), yoSoy = () => U.L.find(x => x.id === U.act)?.n || 'Vos', guardar = () => anotar(llave(), D), guardarU = () => anotar('sala-ajedrez-jugadores', U);
const nivelDe = e => RIVALES.reduce((b, x, i) => Math.abs(x.elo - e) < Math.abs(RIVALES[b].elo - e) ? i : b, 0);
function cargar() {
  const v = VACIO(), g = leer(llave()); D = g ? { ...v, ...g, op: { ...v.op, ...g.op }, ult: { ...v.ult, ...g.ult } } : v; D.ult.elo ??= 250; if (D.op.fichas !== 'planas' && !['staunton', 'moderno'].includes(D.op.fichas) && !EJERCITOS[D.op.fichas]) D.op.fichas = 'vikingos';
  for (const h of [D.partida, ...D.hist]) if (h?.modo === 'bot') { h.elo ??= [250, 500, 800, 1100, 1450, 1850][h.nivel] || 250; h.nivel = nivelDe(h.elo); }
  if (!D.nom) { ANTES.forEach((v, i) => { if (D.gan[v]) { const n = RIVALES[i].n; D.gan[n] = (D.gan[n] || 0) + D.gan[v]; delete D.gan[v]; } }); D.nom = 1; }
  if (!D.gmr) { const M = MAESTROS.find(x => x.id === D.ult.gm); if (M && D.ult.elo === M.viejo) D.ult.elo = M.elo; D.gmr = 1; } // los maestros pasan a su ELO real
}
cargar();
const rival = h => h.jefe != null ? { n: REINOS[h.jefe].jefe.n, p: 6, a: REINOS[h.jefe].jefe.con || REINOS[h.jefe].id, k: 6, d: REINOS[h.jefe].jefe.dice } : h.gm ? maestro(h.gm) : RIVALES[h.nivel];
function maestro(id) { return MAESTROS.find(x => x.id === id) || MAESTROS[0]; }
const cara = (R, t = 44, l = 0) => R.a ? `<svg class="fi" width="${t}" height="${t}" viewBox="${(R.k - 1) * 168 + (R.k === 2 ? 46 : 26)} 0 ${R.k === 2 ? 92 : 112} ${R.k === 2 ? 92 : 112}" aria-hidden="true"><image href="img/${R.a}${l ? '-n' : ''}.webp" width="1008" height="168"/></svg>` : img(R.p | l);

// ---------- Inglés debajo del español ----------
const NES = ['', 'Peón', 'Caballo', 'Alfil', 'Torre', 'Dama', 'Rey'], NEN = ['', 'Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King'];
const en = t => D.op.ingles && t ? `<small class="en" lang="en">${t}</small>` : '';
const ing = s => s.replace(/^[CATDR]/, x => ({ C: 'N', A: 'B', T: 'R', D: 'Q', R: 'K' })[x]).replace(/=([CATD])/, (_, x) => '=' + { C: 'N', A: 'B', T: 'R', D: 'Q' }[x]);
const enSan = s => ing(s) === s ? '' : en(ing(s)), par = s => D.op.ingles && ing(s) !== s ? `${s} (${ing(s)})` : s;
function frase(p, m) { // la jugada en palabras, en los dos idiomas
  const k = p.t[A.de(m)] & 7, c = A.comida(m) & 7, h = A.nombre(A.a(m)), mk = A.marcas(m); let a, b;
  if (mk & A.ENROQUE) [a, b] = A.a(m) > A.de(m) ? ['Enroque corto', 'Kingside castling'] : ['Enroque largo', 'Queenside castling'];
  else if (c) [a, b] = [`${NES[k]} come ${NES[c].toLowerCase()} en ${h}`, `${NEN[k]} takes ${NEN[c].toLowerCase()} on ${h}`]; else [a, b] = [`${NES[k]} a ${h}`, `${NEN[k]} to ${h}`];
  if (mk & A.PASO) { a += ', al paso'; b += ', en passant'; } if (A.corona(m)) { a += `, corona ${NES[A.corona(m)].toLowerCase()}`; b += `, promotes to ${NEN[A.corona(m)].toLowerCase()}`; }
  p.hacer(m); if (p.jaque()) { const mt = !p.legales().length; a += mt ? ', jaque mate' : ', jaque'; b += mt ? ', checkmate' : ', check'; } p.deshacer(); return [a, b];
}

// ---------- ELO del jugador ----------
const eloFin = (yo, riv, r) => Math.round((D.elo.n < 15 ? 40 : 24) * (r - 1 / (1 + 10 ** ((riv - yo) / 400))));
function contar(riv, r) { // r: 1 gana, 0.5 empata, 0 pierde
  const e = D.elo, d = Math.max(100 - e.v, eloFin(e.v, riv, r)); e.v += d; e.n++; e.max = Math.max(e.max, e.v); e[r === 1 ? 'g' : r ? 'e' : 'p']++; e.h.push({ v: e.v, d, r: riv, q: r }); if (e.h.length > 60) e.h.shift(); return d;
}
const arrancarElo = v => { D.elo = { v, n: 0, max: v, g: 0, e: 0, p: 0, h: [] }; guardar(); };

// ---------- Motor en segundo plano ----------
let nid = 0; // dos hilos: uno para el rival y otro para el entrenador, así el rival no espera a que termine el análisis
function hilo() {
  const pend = new Map(); let w = null; const caer = () => { w = null; for (const p of pend.values()) p.ok(A.atender(p.q)); pend.clear(); };
  try { w = new Worker('engine.js'); w.onmessage = e => { pend.get(e.data.id)?.ok(e.data.r); pend.delete(e.data.id); }; w.onerror = caer; } catch { w = null; }
  return q => new Promise(ok => { if (w) { pend.set(q.id, { ok, q }); w.postMessage(q); } else setTimeout(() => ok(A.atender(q)), 30); });
}
const hRival = hilo(), hAyuda = hilo(), motor = (cmd, fen, js, x) => (cmd === 'bot' || cmd === 'pista' ? hRival : hAyuda)({ id: ++nid, cmd, fen, js, x });

// ---------- Sonidos ----------
let ac; const audio = () => { if (!D.op.sonido) return null; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; } catch { return null; } };
function toc(f = 210, v = .5) { const c = audio(); if (!c) return; const t = c.currentTime, n = c.createBufferSource(), b = c.createBuffer(1, 2400, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < 2400; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); n.buffer = b; const q = c.createBiquadFilter(), g = c.createGain(); q.type = 'bandpass'; q.frequency.value = f * 5; q.Q.value = 1.2; g.gain.value = v; n.connect(q).connect(g).connect(c.destination); n.start(); nota(f, .09, v * .5, 'sine', t); }
function ruido(dur, frec, v) { const c = audio(); if (!c) return; const n = c.createBufferSource(), L = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 2; n.buffer = b; const q = c.createBiquadFilter(), g = c.createGain(); q.type = 'lowpass'; q.frequency.value = frec * 2; g.gain.value = v; n.connect(q).connect(g).connect(c.destination); n.start(); }
function nota(f, dur = .2, v = .2, tipo = 'triangle', t) { const c = audio(); if (!c) return; t ??= c.currentTime; const o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur); }
const melodia = L => { const c = audio(); if (c) L.forEach((f, i) => nota(f, .32, .16, 'triangle', c.currentTime + i * .11)); };
const bienS = () => melodia([523, 659, 784]), malS = () => melodia([233, 196]), ganaS = () => melodia([523, 659, 784, 1047, 784, 1047]);

// ---------- Escena ----------
let calG = 'auto'; try { calG = localStorage.getItem('jaque-calidad') || 'auto'; } catch {} // es de cada aparato, no del jugador
const E = crearEscena($('mesa'), calG); let F = {};
try { await Promise.race([document.fonts.load('italic 600 40px Newsreader', 'abc'), espera(1800)]); } catch {}
E.ponTablero(D.op.tablero); const vestir = (a, b) => { E.ponFichas(a || D.op.fichas, D.op.color, a ? b : D.op.fichas2 || undefined, D.op.pintadas); F = E.retratos(); };
E.ponFichas(D.op.fichas, D.op.color, D.op.fichas2 || undefined, D.op.pintadas); E.coordenadas(D.op.coord);
E.accion(D.op.accion); E.fijar(!!D.op.fijo);
E.alAccion = t => { ({ canon: () => { ruido(.55, 120, .9); nota(55, .5, .5, 'sine'); }, escupe: () => ruido(.12, 1800, .3), magia: () => melodia([784, 1175]), piedra: () => ruido(.18, 500, .35), plaf: () => ruido(.2, 900, .5), giro: () => { ruido(.3, 2400, .25); toc(110, .7); }, golpe: () => { toc(105, .9); ruido(.16, 420, .5); } })[t]?.(); };
E.alApoyar = () => toc(190 + azar(40), .45);
const angosto = () => innerWidth <= 820;
function medir() { const pl = document.body.classList.contains('plegado'), cc = D.op.comp; E.medir(angosto() ? { x: 0, y: 52, w: innerWidth, h: Math.max(120, (pl ? innerHeight - 130 : innerHeight * .54 - 56) - (cc ? 58 : 0)) } : { x: 8, y: J ? 46 : 60, w: innerWidth - (pl ? 16 : 412), h: innerHeight - (cc ? 176 : pl ? 140 : J ? 104 : 120) }); }
function plegar(si) { setTimeout(() => J && verDicho()); document.body.classList.toggle('plegado', si); $('abrir').hidden = !si; $('plegar').setAttribute('aria-expanded', !si); medir(); $(si ? 'abrir' : 'plegar').focus({ preventScroll: true }); }
$('plegar').onclick = () => plegar(true); $('abrir').onclick = () => plegar(false);
let J = null, pant = 'menu', sel = -1, cursor = -1, ocupado = false, extra = [], turnoId = 0;
const di = t => { $('voz').textContent = t; };
const ruta = () => { const p = A.armar(J.fen, J.js); return p; };
const lista = p => { const L = []; for (let s = 0; s < 128; s++) if (!(s & 0x88) && p.t[s]) L.push(s); return L; };
const estrella = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function pintar() { // marcas del tablero según el estado
  const g = $('pz'), q = J && sel >= 0 ? J.pos.t[sel] & 7 : 0; g.hidden = !q; if (q) g.innerHTML = `<b>${NES[q]}</b> ${A.nombre(sel)}${en(NEN[q])}${(x => x ? `<small class="en">${x.q[q - 1]}</small>` : '')(EJERCITOS[J.pos.t[sel] >> 3 ? D.op.fichas2 || D.op.fichas : D.op.fichas])}`;
  if (!J) { E.marcar([]); E.flechas([]); return; }
  const M = [], v = J.ver ?? J.js.length, p = v === J.js.length ? J.pos : A.armar(J.fen, J.js.slice(0, v)), u = J.js[v - 1];
  if (J.variante === 'colina') for (const s of [51, 52, 67, 68]) M.push([s, 'centro']);
  if (u && !['leccion'].includes(J.modo)) M.push([A.de(u), 'ult'], [A.a(u), 'ult']);
  if (p.jaque()) M.push([p.rey[p.turno >> 3], 'jaque']);
  if (D.op.peligro && !J.pe && J.modo === 'bot' && v === J.js.length) for (const s of lista(p)) if ((p.t[s] & 8) === J.yo && (p.t[s] & 7) !== 6 && p.atacada(s, J.yo ^ 8) && (!p.atacada(s, J.yo) || masBarata(p, s))) M.push([s, 'peligro']);
  if (sel >= 0) { M.push([sel, 'sel']); if (D.op.posibles || J.modo === 'leccion') for (const m of unicas(J.pos.legales().filter(m => A.de(m) === sel))) M.push([A.a(m), A.comida(m) ? 'comer' : 'ir']); }
  if (cursor >= 0) M.push([cursor, 'cursor']);
  E.marcar([...M, ...extra]);
}
function masBarata(p, s) { const V = A.VAL[p.t[s] & 7]; for (const d of lista(p)) if ((p.t[d] & 8) !== (p.t[s] & 8) && A.VAL[p.t[d] & 7] < V && (p.t[d] & 7) !== 6) { const q = new A.Posicion(p.fen()); q.turno = p.t[d] & 8; if (q.seudo(true).some(m => A.de(m) === d && A.a(m) === s)) return true; } return false; }
const unicas = L => L.filter((m, i) => L.findIndex(q => A.a(q) === A.a(m)) === i);
const limpiarAyuda = () => { extra = []; E.flechas([]); };

// ---------- Compañero, voz y personaje ----------
let dicho = '', deJefe = false, quietoC = 0;
const cuadroRey = i => { const b = $('cara').firstElementChild; if (b) b.style.backgroundPosition = `${i * 33.3333}% 0`; }, boca = v => cuadroRey(v < .16 ? 0 : v < .5 ? 1 : 2), nomRey = () => D.op.rey || REYES[0], elRey = () => /^(rey|reina|don|doña|sir|lord)\b/i.test(nomRey()) ? nomRey() : 'Rey ' + nomRey();
setInterval(() => { const c = $('comp'); if (c.hidden || c.classList.contains('voz') || Math.random() < .3) return; cuadroRey(3); setTimeout(() => cuadroRey(0), 140); }, 3100); // pestañeo
const presenta = (cola, gesto) => habla(`¡Hola! Soy ${elRey().replace(/^Rey/i, 'el rey')}${cola}`, gesto, REYES.includes(nomRey()) ? '' : `¡Hola! Soy el rey${cola}`);
// t: lo que se lee en el globo; dicha: lo que se dice, si es distinto; jefe: lo dice el jefe con voz grave
function habla(t, gesto = '', dicha = '', jefe = false) {
  if (!D.op.comp || !t) return; dicho = t = String(t).replace(/<[^>]*>/g, ''); deJefe = jefe; const c = $('comp'); $('globo').textContent = t; c.hidden = false; c.className = 'habla ' + gesto; const cerrar = ms => { clearTimeout(quietoC); quietoC = setTimeout(() => { c.className = 'callado'; }, ms); }; cerrar(3200 + t.length * 65);
  if (D.op.voz && D.op.sonido) decir((jefe !== false ? 'JEFE ' : '') + (dicha || oral(t)), audio(), boca, s => { c.classList.add('voz'); cerrar(s * 1000 + 1300); }, jefe !== false && VOZ[JEFES[jefe]]?.r || 1); else callar();
}
const unaDe = L => L[azar(L.length)], BIEN = ['¡Eso es!', '¡Muy bien!', '¡Excelente jugada!', '¡Qué bien pensado!', '¡Lo lograste!'];
function verComp() { const c = $('comp'); if (!$('cara').firstElementChild) $('cara').innerHTML = '<span class="rey"></span>'; $('cara').setAttribute('aria-label', `${elRey()}: repetir`); if (D.op.comp && D.op.voz && ac) preparar(ac); if (!D.op.comp) { c.hidden = true; callar(); } else { c.hidden = false; if (!dicho) c.className = 'callado'; } document.body.classList.toggle('nino', !!D.op.nino); document.body.classList.toggle('cc', !!D.op.comp); medir(); }
$('cara').onclick = () => { audio(); dicho ? habla(dicho, '', '', deJefe) : presenta('. Tocame cuando quieras que repita.'); };
function pano() { const p = D.per || PERSONAJE, c = document.createElement('canvas'); c.width = 192; c.height = 128; const x = c.getContext('2d'); x.fillStyle = p.color; x.fillRect(0, 0, 192, 128); x.fillStyle = '#f2c14a'; x.fillRect(0, 0, 192, 9); x.fillRect(0, 119, 192, 9); x.translate(53, 21); x.scale(.86, .86); x.fillStyle = '#fffaf0'; x.fill(new Path2D(EMBLEMAS[p.emblema]), 'evenodd'); return c; }
const izarPropia = (n = 0) => E.estandarte(D.per || D.op.nino ? pano() : null, n);
const LIBRES = ['staunton', 'moderno', 'planas'], ganados = () => new Set([...LIBRES, ...REINOS.flatMap((r, i) => D.av.j[i] ? r.da : [])]), libre = id => !D.op.nino || ganados().has(id);
function modoNino(si) { D.op.nino = si; D.op.comp = si; if (si && !libre(D.op.fichas)) D.op.fichas = 'staunton'; if (si && D.op.fichas2 && !libre(D.op.fichas2)) D.op.fichas2 = ''; guardar(); vestir(); izarPropia(); verComp(); ir('menu'); if (si) presenta(', tu consejero. ¿Arrancamos por la aventura?', 'feliz'); }

// ---------- Panel ----------
const acc = {}; let na = 0; const on = f => { const k = 'a' + na++; acc[k] = f; return `data-a="${k}"`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { const f = acc[b.dataset.a]; audio(); f?.(b, e); } });
document.addEventListener('change', e => { const b = e.target.closest('[data-c]'); if (b) acc[b.dataset.c]?.(b); });
const cambia = f => on(f).replace('data-a', 'data-c');
const chips = (L, val, f) => `<div class="fila">${L.map(([k, n]) => `<button class="ch" aria-pressed="${k === val}" ${on(() => f(k))}>${n}</button>`).join('')}</div>`;
const volver = (f = () => ir('menu'), t = 'Menú') => `<button class="volver" ${on(f)}>← ${t}</button>`;
const img = p => `<img src="${F[p] || ''}" alt="">`;
function ir(p) { callar(); $('comp').classList.add('callado'); $('comp').classList.remove('habla', 'voz'); if (['menu', 'seccion', 'aprender', 'reino', 'minis', 'personaje', 'jugarN', 'linea'].includes(p)) cerrarJuego(); $('mapa').hidden = true; if (['menu', 'seccion', 'aprender', 'minis', 'jugarN', 'linea'].includes(p)) av = null; pant = p; pal = null; pintar(); $('cuerpo').scrollTop = 0; dibujar(); }
function dibujar() {
  for (const k in acc) if (!$('modal').querySelector(`[data-a="${k}"]`) && !$('rb').querySelector(`[data-a="${k}"]`)) delete acc[k];
  const foco = document.activeElement?.closest('#panel') ? [...$('panel').querySelectorAll('button,input,select')].indexOf(document.activeElement) : -1;
  const [c, p = ''] = PANT[pant](); $('cuerpo').innerHTML = c; $('pie').innerHTML = p; document.body.classList.toggle('jugando', !!J);
  const igual = dibujar.p === pant + (J?.modo || ''); dibujar.p = pant + (J?.modo || ''); if (foco >= 0 && igual) $('panel').querySelectorAll('button,input,select')[foco]?.focus({ preventScroll: true });
  const x = $('cuerpo').querySelector('.jugadas .aca'), z = $('cuerpo').querySelector('.corta'); if (z) { if (x) z.scrollTop = x.offsetTop - z.clientHeight + x.offsetHeight + 6; else z.scrollTop = z.scrollHeight; } if (!z && x && pant === 'juego' && !J?.rep) { const q = $('cuerpo'), r = x.getBoundingClientRect(), b = q.getBoundingClientRect(); if (!angosto() && r.bottom > b.bottom) q.scrollTop += r.bottom - b.bottom + 8; }
  relojes(); flechasSug(); if (J && (J.pausa || J.fin && !J.avise && J.modo !== 'epica') && document.body.classList.contains('plegado')) { J.avise = true; plegar(false); }
}
const GRUPOS = [['Principiante', 'Beginner', 0, 2], ['Intermedio', 'Intermediate', 2, 4], ['Avanzado', 'Advanced', 4, 6], ['Maestro', 'Master', 6, 9]];
const RELOJES = { no: ['Sin reloj'], 10: ['10 min', 600, 0], '5+3': ['5 min + 3 s', 300, 3], '3+2': ['3 min + 2 s', 180, 2], '15+10': ['15 min + 10 s', 900, 10], 30: ['30 min', 1800, 0] };
const hechas = o => Object.keys(o).length;
const pasa = {}; let saliendo = false;
let av = null, disfraz = false, pal = null; const NOMDE = { m1: 'Mate in 1', m2: 'Mate in 2', m3: 'Mate in 3', tac: 'Win material' };
const NOMD = { m1: 'Mate en 1', m2: 'Mate en 2', m3: 'Mate en 3', tac: 'Ganá material' };

const PANT = {
  menu() {
    if (D.op.nino) return menuNino();
    const P = D.partida, tot = LECCIONES.length, hl = LECCIONES.filter((_, i) => D.lec[i]).length;
    const m = (im, t, d, f, x = '') => `<button class="modo" ${on(f)}>${img(im)}<span><b>${t}</b><small>${d}</small></span><i>${x}</i></button>`;
    return [`${U.L[0].n || U.act ? `<button class="volver" ${on(() => ir('jugadores'))}>Jugás como <b style="color:var(--coral)">${estrella(yoSoy())}</b> · Cambiar</button>` : `<label class="num" style="margin-bottom:12px">¿Cómo te llamás?<span class="dos" style="grid-template-columns:1fr auto"><input id="nombre" maxlength="18" autocomplete="off" placeholder="Tu nombre" ${cambia(b => ponNombre(b.value))}><button class="b f" ${on(() => ponNombre($('nombre').value))}>Listo</button></span></label>`}<h2 style="margin-bottom:12px">¿A qué jugamos?</h2>${P ? `<div class="caja"><b class="g">Partida sin terminar</b>${P.modo === 'bot' ? `Contra ${rival(P).n} (${P.elo})` : 'De a dos'}, ${P.js.length} jugadas${P.pe ? '. Es por ELO: si empezás otra, esta cuenta como perdida.' : ''}<div class="fila"><button class="b f" ${on(retomar)}>Seguir jugando</button></div></div>` : ''}
    <button class="modo nin" ${on(() => modoNino(true))}><span class="cab">${ficha('medievales', 4, 56)}</span><span><b>Modo aventura</b><small>Para niños: mapa, jefes, minijuegos y ejércitos para ganar</small></span><i></i></button>
    ${m(6, 'Contra un rival', 'Elegí su ELO, con entrenador o por puntos', () => ir('elegir'))}
    ${m(4, 'Tu ELO', D.elo.v ? `${D.elo.n} partida${D.elo.n === 1 ? '' : 's'}, máximo ${D.elo.max}` : 'Un puntaje que sube cuando ganás', () => ir('elo'), D.elo.v || '')}
    ${m(2, 'Aprender', 'Aperturas, medio juego, finales y más', () => ir('aprender'), `${hl}/${tot}`)}
    ${m(5, 'Desafíos', 'Mates, tácticas y carrera de 3 minutos', () => ir('desafios'))}
    ${m(13, 'Partidas épicas', 'Historias reales y jugadas increíbles', () => ir('epicas'), hechas(D.epi) ? `${hechas(D.epi)}/${EPICAS.length}` : '')}
    ${m(5 | 8, 'Mis partidas', 'Analizá jugadas y errores', () => ir('partidas'), D.hist.length || '')}
    ${WEB ? m(14, 'Jugar en línea', 'Con alguien que conocés, cada uno en su aparato', () => ir('linea'), Red.sesionGuardada() ? 'Seguir' : '') : ''}
    ${m(1, 'De a dos', 'Los dos en esta pantalla', () => ir('dos'))}
    ${m(3, 'Fichas y batallas', 'Incas, vikingos, gauchos, samuráis…', () => { antes = 'menu'; ir('ver'); })}
    ${m(12, 'Reloj para tablero real', 'La pantalla es el reloj, ustedes mueven', () => ir('reloj'))}
    <button class="volver" style="margin-top:12px" ${on(() => ir('pasar'))}>${WEB ? 'Traer mi progreso de otra versión' : ENLACE ? 'Pasar mi progreso a la web o a otro aparato' : 'Pasar mi progreso a otro aparato'}</button>`];
  },
  linea() { return panelLinea(); },
  pasar() {
    const h = pasa.t; return [`${volver()}<h2>Pasar mi progreso</h2><p class="sub" style="margin:8px 0 14px">Tu ELO, lecciones, aventura, partidas y jugadores viajan en un código. No se sube a ningún lado.</p>
    ${WEB || !ENLACE ? '' : `<div class="caja"><b class="g">Llevarlo a la web</b>Tocá el botón para copiar el código. Después abrí <a href="${ENLACE}" target="_blank" rel="noopener">la web del juego</a>, entrá a “Traer mi progreso” y pegalo.</div>`}
    <h3>Llevar</h3><button class="b f" ${on(async () => { pasa.t = await empacar(); pasa.m = ''; try { await navigator.clipboard.writeText(pasa.t); pasa.m = 'Código copiado.'; } catch { pasa.m = 'Seleccioná todo el código y copialo.'; } dibujar(); })}>Copiar mi código</button>${h ? `<label class="num" style="margin-top:10px">Tu código<textarea rows="3" readonly onclick="this.select()">${h}</textarea></label>` : ''}
    <h3>Traer</h3><label class="num">Pegá acá el código<textarea id="ptx" rows="3" autocomplete="off" spellcheck="false"></textarea></label><button class="b" style="margin-top:8px" ${on(async () => { const x = await abrirPaquete($('ptx').value); if (!x) { pasa.m = 'Ese código no sirve o está incompleto. Copialo de nuevo, entero.'; return dibujar(); } preguntar('¿Traer este progreso?', `Trae ${x.resumen}. Reemplaza lo que haya guardado en este aparato.`, 'Traer', () => { saliendo = true; if (traerProgreso(x)) location.reload(); else { saliendo = false; pasa.m = 'No se pudo guardar en este navegador.'; dibujar(); } }); })}>Traer</button><p role="status" style="margin-top:10px;font-weight:600">${pasa.m || ''}</p>`];
  },
  elegir() {
    const u = D.ult, G = u.gm && maestro(u.gm), lo = G ? 2200 : 200, hi = G ? 2900 : 2000, aj = e => Math.max(lo, Math.min(hi, e)); u.elo = aj(u.elo);
    const n = nivelDe(u.elo), R = G || RIVALES[n], V = VARIANTES.find(v => v.id === u.variante), set = (k, v) => { u[k] = v; guardar(); dibujar(); }, sub = d => set('elo', aj(u.elo + d)), clas = u.variante === 'clasico', pe = clas && u.pe && D.elo.v, gmA = abre.gm ?? !!G;
    const g = D.elo.v && [eloFin(D.elo.v, u.elo, 1), eloFin(D.elo.v, u.elo, 0)], bot = (r, si, f) => `<button aria-pressed="${si}" ${on(f)}>${cara(r)}<span>${r.corto || r.n}<small>ELO ${r.elo}</small></span></button>`;
    return [`${volver()}<h2>Elegí rival</h2>${GRUPOS.map(([t, te, a, b]) => `<div class="niv"><h3>${t}${en(te)}</h3><div class="riv">${RIVALES.slice(a, b).map((r, k) => bot(r, !G && a + k === n, () => { u.gm = null; set('elo', r.elo); })).join('')}</div></div>`).join('')}
    <button class="pleg gmc" aria-expanded="${gmA}" ${on(() => { abre.gm = !gmA; dibujar(); })}><span><b>Gran maestro${en('Grandmaster')}</b></span><small>${G ? G.corto : 'ELO 2200 a 2900'}</small><i></i></button>${gmA ? `<div class="riv">${MAESTROS.map(r => bot(r, G === r, () => { u.gm = r.id; set('elo', r.elo); })).join('')}</div><p class="chico" style="margin:8px 0 0">Son bots inspirados en el estilo de cada jugador. No son ellos ni los representan. Motor: Stockfish 19, <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">código abierto</a> con <a href="sf/LICENCIA.txt" target="_blank" rel="noopener">licencia GPL 3</a>.</p>` : ''}
    <div class="caja"><b class="g">${G ? `Inspirado en el estilo de ${G.n}` : R.n}, ELO <span id="elov">${u.elo}</span></b>${R.d}${G ? ` Su ELO más alto fue ${G.elo} (${G.pico}). Es un bot.` : ''}${D.gan[R.n] ? ` Le ganaste a este bot ${D.gan[R.n]} ${D.gan[R.n] > 1 ? 'veces' : 'vez'}.` : ''}
    <div class="rango"><button class="b" aria-label="Bajar 50" ${on(() => sub(-50))}>−</button><input type="range" id="elor" min="${lo}" max="${hi}" step="${G ? 1 : 50}" value="${u.elo}" aria-label="ELO del rival" ${cambia(b => set('elo', +b.value))}><button class="b" aria-label="Subir 50" ${on(() => sub(50))}>+</button></div>
    ${G && u.elo !== G.elo ? `<div class="fila"><button class="b" ${on(() => set('elo', G.elo))}>Volver a su ELO real (${G.elo})</button></div>` : ''}${D.elo.v && !G ? `<div class="fila"><button class="b" ${on(() => set('elo', aj(Math.round(D.elo.v / 50) * 50)))}>Parejo conmigo (${D.elo.v})</button></div>` : ''}</div>
    <label class="op">Jugar por ELO<input type="checkbox" id="ope" ${u.pe && clas ? 'checked' : ''} ${clas ? '' : 'disabled'} ${cambia(b => set('pe', b.checked))}></label>
    ${!clas ? '<p class="chico">El ELO se juega solo en partidas clásicas.</p>' : !u.pe ? '<p class="chico">Suma o resta puntos. Se juega sin entrenador, pistas ni deshacer.</p>' : D.elo.v ? `<p class="chico">Tenés ${D.elo.v}. Si ganás, ${g[0] >= 0 ? '+' : ''}${g[0]}. Si perdés, ${g[1]}. Sin entrenador, pistas ni deshacer.</p>` : inicioElo()}
    <h3>Tus fichas</h3>${chips([['b', 'Blancas' + en('White')], ['n', 'Negras' + en('Black')], ['?', 'Al azar' + en('Random')]], u.color, k => set('color', k))}
    <h3>Tipo de partida</h3>${chips(VARIANTES.map(v => [v.id, v.n + en(v.en)]), u.variante, k => set('variante', k))}<p class="sub" style="margin-top:9px">${V.d}</p><button class="b" style="margin-top:10px" ${on(() => comoSe(u.variante, 0, 'elegir'))}>Cómo se juega</button>
    <h3>Reloj</h3>${chips(Object.entries(RELOJES).map(([k, v]) => [k, v[0]]).sort((a, b) => (b[0] === 'no') - (a[0] === 'no')), u.reloj, k => set('reloj', k))}
    ${pe ? '' : `<button class="pleg" id="ayp" aria-expanded="${!!D.op.ayAb}" ${on(() => { D.op.ayAb = !D.op.ayAb; guardar(); dibujar(); })}><span><b>Ayudas</b></span><small>${resAyudas()}</small><i></i></button>${D.op.ayAb ? ayudas() : ''}`}`, `<button class="b f" ${u.pe && clas && !D.elo.v ? 'disabled' : ''} ${on(() => nueva({ modo: 'bot', gm: u.gm, elo: u.elo, pe: !!pe, variante: u.variante, yo: (u.color === '?' ? azar(2) : +(u.color === 'n')) * 8, reloj: u.reloj }))}>${pe ? 'Jugar por ELO' : 'Empezar a jugar'}</button>`];
  },
  partidas() {
    return [`${volver()}<h2>Mis partidas</h2><p class="sub" style="margin-top:8px">Tocá una partida y se analizan todas sus jugadas. Adentro, tocá cualquier jugada para ver si fue buena y qué convenía.</p>
    ${D.hist.map(h => { const g = h.fin.gana, t = h.modo === 'dos' ? (h.t || 'De a dos') : `Contra ${rival(h).n} (${h.elo})`, q = g === undefined ? 'Tablas' : h.modo === 'dos' ? `Ganan ${g ? 'negras' : 'blancas'}` : g === h.yo ? 'Ganaste' : 'Perdiste', pr = h.rep && precision(h, h.modo === 'dos' ? 0 : h.yo >> 3); return `<button class="modo" style="grid-template-columns:1fr auto" ${on(() => abrirPartida(h))}><span><b>${estrella(t)}</b><small>${h.fin.tipo === 'pegada' ? '' : q + ', '}${Math.ceil(h.js.length / 2)} jugadas, ${new Date(h.f).toLocaleDateString('es-UY', { day: 'numeric', month: 'short' })}${h.pe ? `, ELO ${h.dElo >= 0 ? '+' : ''}${h.dElo}` : ''}</small></span><i>${h.rep ? pr + '%' : 'Analizar'}</i></button>`; }).join('') || '<div class="caja">Todavía no terminaste ninguna partida. Cuando juegues, va a quedar guardada acá.</div>'}
    <h3>Analizar otra partida</h3><label class="num">Pegá las jugadas (PGN o lista, en español o inglés)<textarea id="pgn" rows="4" placeholder="1. e4 e5 2. Cf3 Cc6 …"></textarea></label><p class="chico" id="pgne" style="color:var(--coral)"></p><button class="b" style="margin-top:8px" ${on(() => { const x = leerTexto($('pgn').value); if (x.error) { $('pgne').textContent = x.error; return; } const h = { f: Date.now(), modo: 'dos', t: 'Partida pegada', variante: 'clasico', yo: 0, fen: A.INICIAL, js: x.js, fin: new A.Posicion() && (A.armar(A.INICIAL, x.js).final() || { tipo: 'pegada' }) }; D.hist.unshift(h); D.hist = D.hist.slice(0, 25); guardar(); abrirPartida(h); })}>Analizar</button>`];
  },
  elo() {
    const e = D.elo; if (!e.v) return [`${volver()}<h2>Tu ELO</h2><p class="rel" style="margin:12px 0">El ELO es un número que dice qué tan fuerte jugás. Si le ganás a alguien más fuerte, subís mucho. Si le ganás a alguien más flojo, subís poquito.</p>${inicioElo()}`];
    const H = e.h.slice(-30), ini = H.length ? H[0].v - H[0].d : e.v, P = [ini, ...H.map(x => x.v)], lo = Math.min(...P), hi = Math.max(...P), al = Math.max(hi - lo, 40), X = i => 6 + i * 306 / Math.max(1, P.length - 1), Y = v => 92 - (v - lo) / al * 74;
    return [`${volver()}<h2>Tu ELO</h2><div class="num1">${e.v}</div>
    <div class="dato"><div>Máximo<b>${e.max}</b></div><div>Ganadas, tablas, perdidas<b>${e.g} · ${e.e} · ${e.p}</b></div></div>
    ${H.length > 1 ? `<h3>Cómo viene</h3><svg viewBox="0 0 326 108" width="100%" role="img" aria-label="Tu ELO pasó de ${ini} a ${e.v} en ${H.length} partidas"><polyline points="${P.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="var(--tinta)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(P.length - 1)}" cy="${Y(e.v)}" r="5.5" fill="var(--coral)"/></svg><div class="chico" style="display:flex;justify-content:space-between"><span>Empezó en ${ini}</span><span>Ahora ${e.v}</span></div>` : ''}
    ${H.length ? `<h3>Últimas partidas</h3>${H.slice(-10).reverse().map(x => `<div class="lec" style="cursor:default">${x.q === 1 ? 'Ganaste' : x.q ? 'Tablas' : 'Perdiste'} contra ${x.r}<span style="color:${x.d >= 0 ? 'var(--verde)' : 'var(--coral)'}">${x.d > 0 ? '+' : ''}${x.d}</span></div>`).join('')}` : '<div class="caja">Jugá tu primera partida por ELO y acá vas a ver cómo cambia.</div>'}
    <p class="chico" style="margin-top:14px">Es un ELO de este juego. Sirve para medir tu avance, no equivale al de un club ni al de otra página. Cambia más rápido en las primeras 15 partidas.</p>`,
    `<button class="b f" ${on(() => { D.ult.pe = true; D.ult.gm = null; D.ult.variante = 'clasico'; D.ult.elo = Math.max(200, Math.min(2000, Math.round(e.v / 50) * 50)); guardar(); ir('elegir'); })}>Jugar por ELO</button><button class="b" ${on(() => preguntar('¿Empezar el ELO de nuevo?', 'Se borra el historial de puntos.', 'Borrar y empezar', () => { D.elo.v = null; D.elo.h = []; guardar(); dibujar(); }))}>De nuevo</button>`];
  },
  palabras() {
    const voz = window.speechSynthesis?.getVoices?.().find(v => v.lang.startsWith('en'));
    return [`${volver(() => { secc = 'lenguaje'; ir('seccion'); }, 'Casillas y palabras')}<h2>Palabras del ajedrez${en('Chess words')}</h2><p class="sub" style="margin-top:8px">Las piezas y el tablero se marcan en la mesa al tocarlos.${voz ? ' También escuchás la palabra en inglés.' : ''}</p>
    ${PALABRAS.map(([t, te, L]) => `<h3>${t}${en(te)}</h3>${L.map(([a, b, d, q]) => `<button class="pal" aria-pressed="${pal === a}" ${on(() => { pal = a; marcaPal(q); if (voz && D.op.sonido) try { speechSynthesis.cancel(); const o = new SpeechSynthesisUtterance(b); o.voice = voz; o.lang = voz.lang; o.rate = .85; speechSynthesis.speak(o); } catch {} dibujar(); })}>${typeof q === 'number' ? img(q) : ''}<span><b>${a}</b><small class="en" lang="en" style="font-size:16px">${b}</small></span><i>${d}</i></button>`).join('')}`).join('')}`];
  },
  dos() {
    const u = D.ult, set = (k, v) => { u[k] = v; guardar(); dibujar(); }, V = VARIANTES.find(v => v.id === u.variante);
    return [`${volver()}<h2>De a dos</h2><p class="sub" style="margin-top:8px">Se turnan en esta pantalla. ¿Tienen tablero de verdad? Usen el <button class="volver" style="text-decoration:underline;display:inline;min-height:0;padding:0;color:var(--coral)" ${on(() => ir('reloj'))}>reloj para tablero real</button>.</p>
    <h3>Tipo de partida</h3>${chips(VARIANTES.map(v => [v.id, v.n + en(v.en)]), u.variante, k => set('variante', k))}<p class="sub" style="margin-top:9px">${V.d}</p><button class="b" style="margin-top:10px" ${on(() => comoSe(u.variante, 0, 'dos'))}>Cómo se juega</button>
    <h3>Reloj</h3>${chips(Object.entries(RELOJES).map(([k, v]) => [k, v[0]]).sort((a, b) => (b[0] === 'no') - (a[0] === 'no')), u.reloj, k => set('reloj', k))}
    <h3>Jugadores</h3><div class="dos"><label class="num">Blancas<input id="nblan" maxlength="18" value="${estrella(U.L.find(x => x.id === U.act)?.n || '')}" placeholder="Tu nombre" ${cambia(b => { U.L.find(x => x.id === U.act).n = b.value.trim(); guardarU(); })}></label><label class="num">Negras<input id="nneg" maxlength="18" value="${estrella(U.negras || '')}" placeholder="Su nombre" ${cambia(b => { U.negras = b.value.trim(); guardarU(); })}></label></div><h3>Mesa</h3><label class="op">Girar el tablero en cada turno<input type="checkbox" id="ogira" ${u.gira ? 'checked' : ''} ${cambia(b => { u.gira = b.checked; guardar(); })}></label>`,
    `<button class="b f" ${on(() => nueva({ modo: 'dos', variante: u.variante, yo: 0, reloj: u.reloj, gira: u.gira }))}>Empezar a jugar</button>`];
  },
  aprender() {
    return [`${volver()}<h2>Aprender</h2><p class="sub" style="margin:8px 0 12px">Se aprende moviendo. Empezá por donde quieras.</p>${SECCIONES.map(([id, n, e, p, d, G]) => { const L = LECCIONES.map((l, i) => [l, i]).filter(([l]) => G.includes(l.g)), h = L.filter(([, i]) => D.lec[i]).length; return `<button class="modo" ${on(() => { secc = id; ir('seccion'); })}>${img(p)}<span><b>${n}${en(e)}</b><small>${d}</small></span><i>${L.length ? `${h}/${L.length}` : ''}</i></button>`; }).join('')}`];
  },
  seccion() {
    const [id, n, e, , , G] = SECCIONES.find(x => x[0] === secc), fila = (t, te, d, f, ok) => `<button class="lec" ${on(f)}><b>${t}${en(te)}</b><span class="${ok ? 'ok' : ''}">${d}</span></button>`;
    const consejo = k => `<h3>${CONSEJOS[k][0]}</h3><dl class="cons">${CONSEJOS[k][1].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
    let c = G.map(g => `${G.length > 1 ? `<h3>${g}</h3>` : '<div style="height:12px"></div>'}${LECCIONES.map((l, i) => l.g === g ? fila(l.n, l.en, D.lec[i] ? 'Aprendida' : l.pasos.length + (l.pasos.length > 1 ? ' pasos' : ' paso'), () => leccion(i), D.lec[i]) : '').join('')}`).join('');
    if (id === 'aperturas') c += `<h3>Explorar</h3>${fila('Mapa de aperturas', 'Openings explorer', APERTURAS.length + ' líneas', () => abrirAperturas())}<h3>Jugalas de memoria</h3><p class="sub">Vos hacés tu bando, el rival contesta solo.</p>${APERTURAS.map((a, i) => [a, i]).filter(([a]) => a[3] && a[1].split(' ').length > 1).map(([a, i]) => fila(a[0], AP_EN[a[0]], D.lin[a[0]] ? 'De memoria' : a[1].split(' ').length % 2 ? 'Blancas' : 'Negras', () => memoria(i), D.lin[a[0]])).join('')}`;
    if (id === 'medio') c += consejo('medio'); if (id === 'finales') c += consejo('finales');
    if (id === 'tactica' || id === 'mates') c += `<h3>Seguí practicando</h3>${(id === 'mates' ? ['m1', 'm2', 'm3'] : ['tac']).map(k => fila(NOMD[k], NOMDE[k], `${DESAFIOS[k].filter((_, j) => D.des[k + j]).length}/${DESAFIOS[k].length}`, () => serie(k))).join('')}`;
    if (id === 'lenguaje') c += `<div style="height:12px"></div>${fila('Palabras del ajedrez', 'Chess words', PALABRAS.reduce((n, g) => n + g[2].length, 0) + ' palabras', () => ir('palabras'))}${fila('Encontrá la casilla', 'Find the square', D.rec.coord ? 'Récord ' + D.rec.coord : '30 segundos', coordIni)}`;
    if (id === 'partidas') c += `<div style="height:12px"></div>${VARIANTES.map(v => fila(v.n, v.en, `${COMO[v.id].length} pasos`, () => comoSe(v.id, 0, 'seccion'))).join('')}`;
    if (id === 'relojes') c += `<div style="height:12px"></div>${Object.entries(MODOS).map(([k, v]) => fila(v[0], '', 'Ver', () => comoReloj(k, 'seccion'))).join('')}` + consejo('reloj');
    if (id === 'pensar') c += consejo('pensar') + consejo('torneo');
    return [`${volver(() => ir('aprender'), 'Aprender')}<h2>${n}${en(e)}</h2>${c}`];
  },
  jugadores() {
    return [`${volver()}<h2>¿Quién juega?</h2><p class="sub" style="margin:8px 0 12px">Cada jugador tiene su propio ELO, lecciones, partidas y fichas.</p>${U.L.map(x => `<button class="lec" ${on(() => { cambiarJugador(x.id); ir('menu'); })}><b>${estrella(x.n || 'Sin nombre')}</b><span class="${x.id === U.act ? 'ok' : ''}">${x.id === U.act ? 'Jugando' : 'ELO ' + (leer('sala-ajedrez' + (x.id ? '-' + x.id : ''))?.elo?.v || 'sin empezar')}</span></button>`).join('')}
    <h3>Cambiar mi nombre</h3><label class="num">Nombre<input id="nmio" maxlength="18" value="${estrella(U.L.find(x => x.id === U.act).n)}" ${cambia(b => ponNombre(b.value))}></label>
    <h3>Agregar jugador</h3><span class="dos" style="grid-template-columns:1fr auto"><label class="num"><input id="nnuevo" maxlength="18" autocomplete="off" aria-label="Nombre del nuevo jugador" placeholder="Nombre"></label><button class="b f" ${on(() => { const n = $('nnuevo').value.trim(); if (!n) return $('nnuevo').focus(); const id = 'j' + Date.now().toString(36); U.L.push({ id, n }); cambiarJugador(id); ir('menu'); })}>Agregar</button></span>
    ${U.L.length > 1 ? `<div style="margin-top:22px"><button class="b" ${on(() => preguntar(`¿Borrar a ${estrella(yoSoy())}?`, 'Se pierde su ELO, sus partidas y su progreso.', 'Borrar', () => { const id = U.act; try { localStorage.removeItem(llave()); } catch {} U.L = U.L.filter(x => x.id !== id); U.act = U.L[0].id; cambiarJugador(U.act, true); ir('menu'); }))}>Borrar a ${estrella(yoSoy())}</button></div>` : ''}
    <p class="chico" style="margin-top:14px">Los nombres quedan en este aparato, no se envían a ningún lado.</p>`];
  },
  desafios() {
    const m = (im, t, d, f, x = '') => `<button class="modo" ${on(f)}>${img(im)}<span><b>${t}</b><small>${d}</small></span><i>${x}</i></button>`;
    return [`${volver()}<h2 style="margin-bottom:12px">Desafíos</h2>${m(4, 'Carrera de 3 minutos', 'Resolvé todos los que puedas. Con tres errores se termina.', () => carrera(180), D.rec.r180 ? 'Récord ' + D.rec.r180 : '')}${m(6, 'Supervivencia', 'Sin reloj, cada vez más difíciles. Tres errores y se termina.', () => carrera(0), D.rec.r0 ? 'Récord ' + D.rec.r0 : '')}
    <h3>A tu ritmo</h3>${Object.keys(NOMD).map((k, i) => m([4, 5, 6, 2][i], NOMD[k] + en(NOMDE[k]), ['Encontrá la jugada que termina la partida', 'Pensá tu jugada, su respuesta y el remate', 'Para calcular en serio', 'Ganá una pieza o una gran ventaja'][i], () => serie(k), `${DESAFIOS[k].filter((_, j) => D.des[k + j]).length}/${DESAFIOS[k].length}`)).join('')}`];
  },
  epicas() {
    const f = (g, i) => `<button class="modo" style="grid-template-columns:1fr auto" ${on(() => epica(i))}><span><b>${g.n}${en(g.en)}</b><small>${g.l}. ${g.d}</small></span><i>${D.epi[i] ? '★' : ''}</i></button>`;
    return [`${volver()}<h2>Partidas épicas</h2><p class="sub" style="margin:8px 0 14px">Partidas que se jugaron de verdad. Mirá la historia jugada a jugada o tratá de encontrar vos la jugada famosa.</p><button class="b f" style="width:100%;margin-bottom:16px" ${on(() => { const L = EPICAS.map((_, i) => i).filter(i => !D.epi[i]); jugadaEpica(L.length ? L[azar(L.length)] : azar(EPICAS.length)); })}>¿Encontrás la jugada épica?</button>${EPICAS.map(f).join('')}<p class="chico" style="margin-top:12px">La estrella marca las jugadas que ya encontraste.</p>`];
  },
  juego() { return panelJuego(); },
  reino() {
    const r = REINOS[av], P = pasosReino(av), sig = P.findIndex(x => !x.ok), N = P.length;
    return [`${volver(abrirMapa, 'Mapa')}<h2>${r.n}</h2><div class="tropa">${[1, 2, 3, 4, 5, 6].map(k => ficha(r.id, k, 50)).join('')}</div><p style="margin:8px 0 12px">${r.h}</p><div class="barra2"><div style="width:${100 * P.filter(x => x.ok).length / N}%"></div></div>
    ${P.map((x, i) => `<button class="paso ${x.ok ? 'ok' : i === sig ? 'sig' : ''} ${x.jefe ? 'jefe' : ''}" ${on(x.f)}><span class="num">${x.ok ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5 9-11"/></svg>' : i + 1}</span><span><b>${x.n}</b><small>${x.d}</small></span></button>`).join('')}`, sig >= 0 ? `<button class="b f" ${on(P[sig].f)}>${sig ? 'Seguir' : 'Empezar'}: ${P[sig].n}</button>` : `<button class="b f" ${on(abrirMapa)}>Volver al mapa</button>`];
  },
  minis() { return [`${volver()}<h2>Minijuegos</h2><p class="sub" style="margin:8px 0 12px">Partiditas de uno o dos minutos.</p>${Object.entries(MINIS).map(([k, x]) => `<button class="modo" ${on(() => { av = null; mini(k); })}>${ficha('staunton', x.p, 52)}<span><b>${x.n}</b><small>${x.d}</small></span><i>${D.mini[k] ? 'Récord ' + D.mini[k] : ''}</i></button>`).join('')}`]; },
  personaje() {
    const p = D.per ||= { ...PERSONAJE }, s = (k, v) => { p[k] = v; guardar(); verComp(); izarPropia(); dibujar(); }, mues = (L, k) => `<div class="fila">${L.map((c, i) => `<button class="mc" style="background:${c}" aria-label="Color ${i + 1}" aria-pressed="${p[k] === (k === 'color' ? c : i)}" ${on(() => s(k, k === 'color' ? c : i))}></button>`).join('')}</div>`;
    return [`${volver()}<h2>Mi personaje</h2><div class="yoG">${avatar(p, 120)}${escudo(p, 92)}</div><p class="sub">Tu bandera flamea en tus torres.</p>
    <h3>Mi color</h3>${mues(COLORES_P, 'color')}<h3>Mi escudo</h3><div class="fila">${Object.keys(EMBLEMAS).map(k => `<button class="em" aria-label="${k}" aria-pressed="${p.emblema === k}" ${on(() => s('emblema', k))}><svg viewBox="0 0 100 100" width="34" height="34"><path d="${EMBLEMAS[k]}" fill="currentColor" fill-rule="evenodd"/></svg></button>`).join('')}</div>
    <h3>Sombrero</h3><div class="gor">${Object.entries(GORROS).map(([k, [n, a]]) => { const ok = !a || !D.op.nino || ganados().has(a); return `<button aria-pressed="${p.gorro === k}" ${ok ? '' : 'disabled'} ${on(() => s('gorro', k))}>${avatar({ ...p, gorro: k }, 56)}<small>${ok ? n : 'Se gana en ' + REINOS.find(r => r.da.includes(a)).n}</small></button>`; }).join('')}</div>
    <h3>Piel</h3>${mues(PIELES, 'piel')}<h3>Pelo</h3>${mues(PELOS, 'pelo')}<label class="op" style="margin-top:12px">Pelo largo<input type="checkbox" id="plargo" ${p.largo ? 'checked' : ''} ${cambia(b => s('largo', b.checked))}></label><h3>Tu rey consejero</h3>${eligeRey()}`, `<button class="b f" ${on(() => ir('menu'))}>¡Listo!</button>`];
  },
  jugarN() {
    const G = ['staunton', ...[...ganados()].filter(x => EJERCITOS[x])].at(-1);
    return [`${volver()}<h2>¡A jugar!</h2><p class="sub" style="margin:8px 0 12px">Elegí qué tan fuerte juega tu rival. Tu rey te aconseja.</p><button class="modo" ${on(() => nueva({ modo: 'bot', medida: true, elo: D.aj.l, variante: 'clasico', yo: 0, reloj: 'no' }))}>${ficha(G, 3, 52)}<span><b>A tu medida</b><small>Se pone más fuerte cuando ganás y afloja cuando perdés</small></span><i></i></button>${[[200, 'Muy fácil', 1], [400, 'Fácil', 2], [650, 'Normal', 4], [950, 'Difícil', 5]].map(([e, n, p]) => `<button class="modo" ${on(() => { D.ult.elo = e; D.ult.gm = null; nueva({ modo: 'bot', elo: e, variante: 'clasico', yo: 0, reloj: 'no' }); })}>${ficha(G, p, 52)}<span><b>${n}</b></span><i></i></button>`).join('')}<button class="modo" ${on(() => ir('dos'))}>${ficha(G, 6, 52)}<span><b>Con otra persona</b><small>Los dos en esta pantalla</small></span><i></i></button>`];
  },

  aperturas() { return panelAperturas(); },
  ver() {
    const o = D.op, s = (k, v) => { o[k] = v; guardar(); if (k === 'tablero') E.ponTablero(v); else if (k === 'vista') E.vista(v); else { vestir(); } pintar(); dibujar(); };
    const mu = c => `<span class="mu" style="background:${c}"></span>`;
    return [`${volver(() => { pant = antes; dibujar(); }, 'Volver')}<h2>Tablero y fichas${en('Board and pieces')}</h2>
    <h3>Fichas de batallas${en('Battle sets')}</h3><p class="sub" style="margin-bottom:6px">Cada bando es un ejército de una batalla real.</p>${D.op.nino ? `<div class="caja">Tenés ${ganados().size - LIBRES.length} de ${Object.keys(EJERCITOS).length} ejércitos. Los demás se ganan en la aventura.</div>` : ''}${BATALLAS.filter(([a, b]) => libre(a) && libre(b)).map(([a, b, t, te, l, d]) => `<button class="pal bat" aria-pressed="${o.fichas === a && (o.fichas2 || a) === b}" ${on(() => { o.fichas = a; o.fichas2 = b === a ? '' : b; if (o.vista === 'arriba') o.vista = 'jugador'; o.pintadas = true; s('vista', o.vista); s('fichas', a); })}><span><b>${t}${en(te)}</b><small>${l}: ${d}</small></span></button>`).join('')}
    ${[0, 1].map(n => { const X = EJERCITOS[n ? o.fichas2 || o.fichas : o.fichas]; return X && (!n || o.fichas2) ? `<div class="caja"><b class="g">${X.n}${en(X.en)}</b>${X.d}<div class="quien">${X.q.map((q, k) => `<span>${img(k + 1 | n << 3)}<b>${NES[k + 1]}</b><small>${q}</small></span>`).join('')}</div></div>` : ''; }).join('')}
    <h3>Cómo se ve la mesa</h3>${chips([['jugador', 'Desde la silla'], ['cine', 'De cerca'], ['arriba', 'Desde arriba']], o.vista, k => s('vista', k))}
    ${[['fichas', 'Fichas blancas', 'White'], ['fichas2', 'Fichas negras', 'Black']].map(([k, t, te]) => `<button class="pleg" aria-expanded="${!!abre[k]}" ${on(() => { abre[k] = !abre[k]; dibujar(); })}><span><b>${t}${en(te)}</b></span><small>${nomFichas(k === 'fichas' ? o.fichas : o.fichas2 || o.fichas)}</small><i></i></button>${!abre[k] ? '' : chips([...Object.entries(FICHAS).map(([i, n]) => [i, n + en({ staunton: 'Classic', moderno: 'Modern', planas: 'Flat' }[i])]), ...Object.entries(EJERCITOS).filter(([i]) => libre(i)).map(([i, x]) => [i, x.n + en(x.en)])], k === 'fichas' ? o.fichas : o.fichas2 || o.fichas, v => { if (k === 'fichas') { if (!o.fichas2) o.fichas2 = o.fichas; o.fichas = v; } else o.fichas2 = v; if (o.fichas2 === o.fichas) o.fichas2 = ''; s('pintadas', o.pintadas); })}`).join('')}
    <label class="op" style="margin-top:12px">Ejércitos pintados<input type="checkbox" id="opint" ${o.pintadas ? 'checked' : ''} ${cambia(b => s('pintadas', b.checked))}></label>
    <h3>Material de las fichas</h3>${chips(Object.entries(COLORES).map(([k, c]) => [k, `<span class="mu" style="background:linear-gradient(90deg,${c.b} 50%,${c.q} 50%)"></span>${c.n}`]), o.color, k => s('color', k))}
    <h3>Tablero</h3>${chips(Object.entries(TABLEROS).map(([k, t]) => [k, `<span class="mu" style="background:linear-gradient(90deg,${t.c} 50%,${t.o} 50%)"></span><span>${t.n}${en({ nogal: 'Mahogany', torneo: 'Tournament', marmol: 'Marble', mar: 'Sea', chicle: 'Bubblegum' }[k])}</span>`]), o.tablero, k => s('tablero', k))}
    <h3>Combinaciones listas</h3>${chips([['a', 'Club de ajedrez'], ['b', 'Diagrama 2D'], ['c', 'Palacio'], ['d', 'Fiordo vikingo']], '', k => { Object.assign(o, { fichas2: '', pintadas: true }, { a: { tablero: 'nogal', fichas: 'staunton', color: 'madera', vista: 'jugador' }, b: { tablero: 'torneo', fichas: 'planas', color: 'madera', vista: 'arriba' }, c: { tablero: 'marmol', fichas: 'staunton', color: 'metal', vista: 'cine' }, d: { tablero: 'mar', fichas: 'vikingos', color: 'madera', vista: 'jugador' } }[k]); E.ponTablero(o.tablero); s('fichas', o.fichas); E.vista(o.vista); })}
    <h3>Calidad de imagen</h3><p class="sub" style="margin-bottom:6px">Si el juego va lento en este aparato, elegí Liviana.</p>${chips([['auto', 'Automática'], ['alta', 'Alta'], ['liviana', 'Liviana']], calG, k => { calG = k; try { localStorage.setItem('jaque-calidad', k); } catch {} E.calidad(k); dibujar(); })}
    <h3>Ayudas y sonido</h3>${ayudas()}`];
  },
  reloj() { return panelReloj(); }, comoReloj() { return panelComoReloj(); },
};
// ---------- Aventura ----------
function menuNino() {
  const g = REINOS.filter((_, i) => D.av.j[i]).length, p = D.per || PERSONAJE, P = D.partida, n = U.L.find(x => x.id === U.act)?.n, t = (c, ti, d, dib, f) => `<button class="loza" style="background:${c}" ${on(f)}><span class="dib">${dib}</span><b>${ti}</b><small>${d}</small></button>`;
  return [`<button class="hola" ${on(() => ir('jugadores'))}>${avatar(p, 58)}<span><b>¡Hola${n ? ', ' + estrella(n) : ''}!</b><small>${n ? 'Cambiar jugador' : 'Decime tu nombre'}</small></span></button>${P ? `<button class="b f" style="width:100%;margin-bottom:12px" ${on(retomar)}>Seguir ${P.modo === 'bot' ? 'contra ' + rival(P).n : 'la partida de a dos'}</button>` : ''}
  <div class="lozas">${t('#1f7fa8', 'Aventura', g ? `${g} de ${REINOS.length} reinos` : `Conquistá ${REINOS.length} reinos`, ficha('vikingos', 4, 92), abrirMapa)}${t('#c93a17', 'Jugar', 'Una partida', ficha('medievales', 2, 92), () => ir('jugarN'))}${t('#a8660a', 'Minijuegos', 'Rapiditos', ficha('incas', 2, 92), () => ir('minis'))}${t('#2a7d45', 'Mi personaje', 'Y mi bandera', avatar(p, 70), () => ir('personaje'))}</div>
  <div class="fila" style="margin-top:14px"><button class="ch" ${on(() => { antes = 'menu'; ir('ver'); })}>Mis ejércitos</button>${WEB ? `<button class="ch" ${on(() => ir('linea'))}>Jugar en línea</button>` : ''}<button class="ch" ${on(() => modoNino(false))}>Juego completo</button></div>`];
}
function abrirMapa() {
  ir('menu'); const M = $('mapa'), v = innerWidth < 760; M.hidden = false; M.innerHTML = `<div class="mcab"><button class="b" ${on(() => ir('menu'))}>← Menú</button><h2>Mapa de la aventura</h2>${REINOS.every((_, i) => D.av.j[i]) ? `<button class="b f" style="margin-left:auto" ${on(ceremonia)}>Mi diploma</button>` : ''}</div><div class="mdes">${mapa(v, D, on, i => { if (i < 0) return habla('Ese reino está tapado por las nubes. Primero ganale al jefe del reino anterior.'); av = i; ir('reino'); habla(REINOS[i].h); })}</div>`;
  const y = M.querySelector('.yo'); if (v) { const d = M.querySelector('.mdes'); d.scrollTop = d.scrollHeight; y?.scrollIntoView({ block: 'center' }); }
  if (!Object.keys(D.av.j).length) habla('¡Bienvenido a la aventura! Tocá la aldea vikinga para empezar.'); else if (!y) habla('¡Conquistaste todos los reinos! Sos leyenda.', 'feliz');
}
$('mapa').addEventListener('keydown', e => { const g = e.target.closest('.rei[data-a]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); acc[g.dataset.a]?.(); } });
const lecDe = x => typeof x === 'number' ? x : LECCIONES.findIndex(l => l.n === x);
function pasosReino(i) {
  const r = REINOS[i], P = r.lec.map(lecDe).map(l => ({ n: LECCIONES[l].n, d: 'Aprender', ok: !!D.lec[l], f: () => leccion(l) }));
  if (r.des) { const [k, n] = r.des; P.push({ n: `${n} acertijos`, d: NOMD[k], ok: !!D.av.p[i], f: () => desafio({ av: i, cola: Array.from({ length: n }, (_, j) => [k, (i * 3 + j) % DESAFIOS[k].length]), c: 0 }) }); }
  P.push({ n: MINIS[r.mini].n, d: 'Minijuego', ok: !!D.av.m[i], f: () => mini(r.mini) }, { n: r.jefe.n, d: D.av.j[i] ? 'Jefe vencido. ¿Revancha?' : `Jefe final: ganale y te llevás ${r.da.length > 1 ? 'dos ejércitos' : 'su ejército'}`, jefe: 1, ok: !!D.av.j[i], f: () => retar(i) }); return P;
}
function retar(i) { const r = REINOS[i], j = r.jefe, M = $('modal'); M.innerHTML = `<div class="duelo">${ficha(j.con || r.id, 6, 150, '-n')}<h3 style="margin:0">${j.n}</h3><p style="margin:8px 0 14px">“${j.dice}”</p>${animoJefe(i) ? `<p class="sub" style="margin:0 0 14px">${animoJefe(i)}</p>` : ''}<div class="fila" style="justify-content:center"><button class="b f" style="padding:10px 22px" ${on(b => { b.textContent = 'Formando los ejércitos…'; setTimeout(() => { M.hidden = true; pelear(i); }, 60); })}>¡A jugar!</button><button class="b" style="padding:10px 16px" ${on(() => { M.hidden = true; })}>Todavía no</button></div></div>`; M.hidden = false; M.querySelector('button').focus(); habla(j.dice, '', '', i); }
function vestirJefe(i) { const r = REINOS[i], j = r.jefe; disfraz = true; E.ponTablero(r.tab); vestir(D.op.fichas === 'planas' ? 'staunton' : D.op.fichas, j.con || r.id); }
// La fuerza del jefe se acomoda sola: afloja desde la segunda derrota seguida y exige más a quien viene ganando fácil
const fuerzaJefe = i => { const n = D.aj.j[i] || 0; return Math.max(100, Math.min(1000, REINOS[i].jefe.elo + (i ? D.aj.m : 0) - (n > 1 ? 70 * (n - 1) : 0))); };
const animoJefe = i => { const d = fuerzaJefe(i) - REINOS[i].jefe.elo; return d <= -30 ? 'Hoy juega más tranquilo.' : d >= 50 ? 'Vio cómo jugás: hoy viene más fuerte.' : ''; };
const ventajaFichas = () => lista(J.pos).reduce((a, s) => a + ((J.pos.t[s] & 8) === J.yo ? 1 : -1) * [0, 1, 3, 3, 5, 9, 0][J.pos.t[s] & 7], 0);
function ajustar(ganeYo, g) {
  if (J.contado || J.mini || J.jefe == null && !J.medida || J.fin.tipo === 'rendir' && J.js.length < 8) return; J.contado = J.fin.contado = true; const facil = ganeYo && !J.ayuda && J.js.length <= 90 && ventajaFichas() >= 5, a = D.aj;
  if (J.medida) { if (g !== undefined) a.l = Math.max(100, Math.min(1800, a.l + (ganeYo ? facil ? 90 : 50 : -60))); return; }
  const n = a.j[J.jefe] || 0; if (ganeYo) { if (facil && !n && !J.facil) a.m = Math.min(200, a.m + 60); a.j[J.jefe] = 0; } else if (g !== undefined) { a.j[J.jefe] = n + 1; if (n === 1) a.m = Math.max(-150, a.m - 40); }
}
function pelear(i, facil) { const j = REINOS[i].jefe; av = i; nueva({ modo: 'bot', jefe: i, facil: !!facil, elo: facil ? Math.min(200, fuerzaJefe(i)) : fuerzaJefe(i), variante: facil && j.v === 'clasico' ? 'ventaja' : j.v, yo: 0, reloj: 'no' }); }
function premio(i) {
  const r = REINOS[i], M = $('modal'), a = r.da[0]; M.innerHTML = `<div class="duelo"><h3 style="margin:0;font-size:28px">¡Victoria! ${r.jefe.n} se rinde</h3><p style="margin:8px 0">Se ${r.da.length > 1 ? 'suman' : 'suma'} a tu colección: <b>${r.da.map(x => EJERCITOS[x].n).join(' y ')}</b></p>${r.da.map(x => `<div class="tropa">${[1, 2, 3, 4, 5, 6].map(k => ficha(x, k, 54)).join('')}</div>`).join('')}<div class="fila" style="justify-content:center;margin-top:12px"><button class="b f" style="padding:10px 18px" ${on(() => { M.hidden = true; D.op.fichas = a; D.op.fichas2 = ''; guardar(); abrirMapa(); })}>Usar ${EJERCITOS[a].n.toLowerCase()}</button><button class="b" style="padding:10px 18px" ${on(() => { M.hidden = true; abrirMapa(); })}>Al mapa</button></div></div>`; if (i === REINOS.length - 1) M.querySelector('.fila').innerHTML = `<button class="b f" style="padding:10px 22px" ${on(() => { D.op.fichas = a; D.op.fichas2 = ''; guardar(); abrirMapa(); ceremonia(); })}>Ir a la ceremonia</button>`; M.hidden = false; M.querySelector('button').focus();
  habla(i === REINOS.length - 1 ? '¡Increíble! Conquistaste el último reino. ¡Sos leyenda!' : `¡Ganaste! Ahora ${r.da.map(x => EJERCITOS[x].n.toLowerCase()).join(' y ')} juegan para vos. Y se abrió un reino nuevo.`, 'feliz');
}
// ---------- Ceremonia y diploma ----------
const dibujo = async (svg, w, h) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" ${/width=/.test(svg.split('>')[0]) ? '' : `width="${w}" height="${h}" `}`)); await i.decode(); return i; };
const tiraFichas = async a => createImageBitmap(await (await fetch(`img/${a}.webp`)).blob());
async function diploma(nom) {
  const p = D.per || PERSONAJE, c = document.createElement('canvas'), W = c.width = 1754, H = c.height = 1240, x = c.getContext('2d'), ser = 'Newsreader, Georgia, serif', pal = 'Figtree, Arial, sans-serif'; try { await Promise.all([document.fonts.load('italic 500 90px Newsreader'), document.fonts.load('600 30px Figtree')]); } catch {}
  const t = (s, y, f, col = '#2a1a12', X = W / 2) => { x.font = f; x.fillStyle = col; x.textAlign = 'center'; x.fillText(s, X, y); };
  x.fillStyle = p.color; x.fillRect(0, 0, W, H); x.fillStyle = '#f2c14a'; x.fillRect(38, 38, W - 76, H - 76); x.fillStyle = '#fffaf0'; x.fillRect(50, 50, W - 100, H - 100);
  for (let i = 0; i < 26; i++) for (const [y, o] of [[50, 0], [H - 82, 1]]) if ((i + o) % 2) { x.fillStyle = p.color; x.globalAlpha = .16; x.fillRect(50 + i * 63.6, y, 63.6, 32); x.globalAlpha = 1; }
  t('Diploma de ajedrez', 205, `italic 500 96px ${ser}`, p.color); t('para', 272, `600 32px ${pal}`, '#6b5442');
  let q = 132; do x.font = `italic 500 ${q}px ${ser}`; while (x.measureText(nom).width > 1000 && (q -= 6)); t(nom, 400, `italic 500 ${q}px ${ser}`);
  x.fillStyle = '#f2c14a'; x.fillRect(W / 2 - 330, 432, 660, 6); t('Conquistó los ocho reinos y les ganó a todos sus jefes.', 505, `600 38px ${pal}`);
  x.drawImage(await dibujo(avatar(p, 230), 230, 308), 130, 130, 230, 308); x.drawImage(await dibujo(escudo(p, 230), 230, 258), W - 370, 160, 230, 258);
  const T = await Promise.all(REINOS.map(r => tiraFichas(r.id).catch(() => null))); REINOS.forEach((r, i) => { const X = 190 + i * 196.3; x.fillStyle = r.c; x.beginPath(); x.arc(X, 680, 84, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#f2c14a'; x.stroke(); if (T[i]) x.drawImage(T[i], 840, 0, 168, 168, X - 76, 598, 152, 152); const [a, ...b] = r.n.split(' '); const R = b.length > 1 ? [a, b.join(' ')] : [a, b[0]]; t(R[0], 808, `600 25px ${pal}`, '#2a1a12', X); t(R[1], 838, `600 25px ${pal}`, '#2a1a12', X); });
  const rey = await createImageBitmap(await (await fetch('img/rey-consejero.webp')).blob()); x.drawImage(rey, 0, 0, 420, 490, W / 2 - 111, 880, 222, 259); const raya = (X, a, b) => { x.fillStyle = '#6b5442'; x.fillRect(X - 200, 1062, 400, 3); t(a, 1045, `italic 500 40px ${ser}`, '#2a1a12', X); t(b, 1102, `600 26px ${pal}`, '#6b5442', X); };
  raya(420, elRey(), 'Consejero de la aventura'); raya(W - 420, new Date(D.av.f ||= Date.now()).toLocaleDateString('es-UY', { day: 'numeric', month: 'long', year: 'numeric' }), 'Fecha'); guardar(); return c;
}
async function ceremonia() {
  const M = $('modal'), yo = U.L.find(x => x.id === U.act);
  if (!yo.n) { M.innerHTML = `<div class="duelo"><h3 style="margin:0 0 10px;font-size:28px">¿Qué nombre va en el diploma?</h3><input id="dnom" maxlength="18" autocomplete="off" aria-label="Nombre para el diploma" style="width:100%;font-size:20px;padding:10px 12px;border:1px solid #b9a77f;border-radius:10px;background:#fffaf0;color:inherit"><div class="fila" style="justify-content:center;margin-top:12px"><button class="b f" style="padding:10px 22px" ${on(() => { const n = $('dnom').value.trim(); if (!n) return $('dnom').focus(); yo.n = n; guardarU(); ceremonia(); })}>Listo</button></div></div>`; M.hidden = false; $('dnom').focus(); return; }
  M.innerHTML = `<div class="gala"><h3>¡Conquistaste los ocho reinos!</h3><div class="desfile">${REINOS.map((r, i) => `<span style="animation-delay:${i * .16}s">${ficha(r.id, 6, 64)}</span>`).join('')}</div><div id="dip"><p class="sub">Escribiendo tu diploma…</p></div><div class="fila" style="justify-content:center;margin-top:12px"><button class="b f" id="dgua" hidden style="padding:10px 20px">Guardar el diploma</button><button class="b" style="padding:10px 20px" ${on(() => { M.hidden = true; })}>Cerrar</button></div><p class="chico" id="dmsg" role="status"></p></div>`; M.hidden = false;
  for (const ms of [100, 1700, 3300]) setTimeout(() => { if (!M.hidden) { E.festejar(); ms < 200 && ganaS(); } }, ms); habla('¡Conquistaste los ocho reinos! Este diploma es para vos. Estoy muy orgulloso.', 'feliz');
  const c = await diploma(yo.n), d = $('dip'); if (!d) return; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Diploma de ajedrez para ${yo.n}`); d.replaceChildren(c); const b = $('dgua'), m = $('dmsg'); let foto; try { foto = await new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(0), 'image/png')); const i = new Image(); i.alt = c.getAttribute('aria-label'); i.src = URL.createObjectURL(foto); await i.decode(); d.replaceChildren(i); m.textContent = 'Para imprimirlo, guardá la imagen y abrila desde tus fotos o archivos.'; } catch { return; }
  const des = await Promise.race([window.claude?.use?.('downloads')?.catch(() => null), espera(6000)]); if (!b.isConnected) return; if (!des) { m.textContent = 'Para guardarlo, mantené apretada la imagen (o clic derecho) y elegí guardar.'; return; }
  b.hidden = false; b.onclick = async () => { try { await des.save({ filename: 'Diploma de ajedrez.png', data: foto }); m.textContent = 'Listo. Ahora podés imprimirlo.'; } catch { m.textContent = 'No se guardó. Probá de nuevo, o mantené apretada la imagen.'; } };
}
function finBot(ganeYo, g) { // premios y palabras del rey al terminar contra el bot
  ajustar(ganeYo, g);
  if (ganeYo && J.mini && av !== null) D.av.m[av] = 1;
  if (ganeYo && J.jefe != null) { const i = J.jefe, id = turnoId; D.av.j[i] = 1; setTimeout(() => { if (id === turnoId) premio(i); }, 2600); }
  else if (conDia()) ; // habla el rival
  else if (ganeYo) habla(unaDe(['¡Ganaste! ¡Qué partidaza!', '¡Bravo! Le ganaste.']), 'feliz');
  else habla(g === undefined ? '¡Empate! Estuvo peleadísimo.' : unaDe(['Esta vez no se dio. ¿Vemos dónde estuvo el error?', '¡Casi! Cada partida te hace más fuerte. ¿Probamos otra vez?']), 'triste');
  guardar();
}

// ---------- Minijuegos ----------
const CAS = Array.from({ length: 64 }, (_, i) => (i >> 3) * 16 + (i & 7));
function mini(k) {
  const x = MINIS[k]; if (k === 'peones') { habla(x.t); return nueva({ modo: 'bot', mini: 'peones', elo: av === null ? 350 : 200, variante: 'peones', yo: 0, reloj: 'no' }); }
  if (disfraz) ir(av === null ? 'minis' : 'reino');
  J = { modo: 'mini', mini: k, fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', js: [], yo: 0, fin: null, ver: null, pts: 0, msg: '', est: [], int: [] }; if (k === 'rey') { J.fen = '8/8/8/8/8/8/8/8 w - - 0 1'; J.sec = CAS[azar(64)]; } if (k === 'torre') laberinto(); if (k === 'alfil') J.fen = '8/2p2p2/8/8/8/8/3B4/8 w - - 0 1'; if (k === 'ataque') ponerAtaque(); if (k === 'armar') { J.fen = '8/8/8/8/8/8/8/8 w - - 0 1'; J.cola = [0, 8].flatMap(c => [...mezcla([4, 2, 3, 5, 6, 4, 2, 3]).map(x => x | c), 1 | c]); J.castigo = 0; }
  empezarMesa(); E.numeros([]); if (k === 'caballo') monedas(); if (k === 'torre') E.estrellas(J.est); if (x.s) J.hasta = performance.now() + x.s * 1000; if (k === 'armar') J.desde = performance.now(); pant = 'juego'; dibujar(); habla(x.t);
}
function monedas() { while (J.est.length < 3) { const s = CAS[azar(64)]; if (!J.pos.t[s] && !J.est.includes(s)) J.est.push(s); } E.estrellas(J.est, true); }
function laberinto() { // paredes al azar; la estrella va lejos, contando movimientos de torre
  for (;;) {
    const t = Array(64).fill(''), n = 15 + Math.min(12, J.pts * 2); for (let i = 0; i < n; i++) t[azar(64)] = 'P'; const r = azar(64); t[r] = 'R'; const dist = Array(64).fill(-1), Q = [r]; dist[r] = 0;
    while (Q.length) { const s = Q.shift(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let x = (s & 7) + a, y = (s >> 3) + b; x >= 0 && x < 8 && y >= 0 && y < 8 && t[y * 8 + x] !== 'P'; x += a, y += b) { const h = y * 8 + x; if (dist[h] < 0) { dist[h] = dist[s] + 1; Q.push(h); } } }
    const L = dist.map((d, i) => d === Math.min(6, 3 + (J.pts >> 1)) ? i : -1).filter(i => i >= 0); if (!L.length) continue;
    J.fen = [7, 6, 5, 4, 3, 2, 1, 0].map(f => { let o = '', v = 0; for (let c = 0; c < 8; c++) { const p = t[f * 8 + c]; if (p) { o += (v || '') + p; v = 0; } else v++; } return o + (v || ''); }).join('/') + ' w - - 0 1'; J.est = [CAS[L[azar(L.length)]]]; return;
  }
}
function moverMini(m) {
  const p = J.pos, h = A.a(m); sel = -1; p.hacer(m); p.pasar(); E.poner(p.t); pintar(); if (J.mini === 'alfil') return avanzan(m); if (!J.est.includes(h)) return; J.pts++; nota(988, .3, .15); nota(1319, .35, .1); J.est = J.est.filter(s => s !== h); E.nube(h, '#ffe08a');
  if (J.mini === 'caballo') { monedas(); return dibujar(); }
  const id = turnoId; ocupado = true; E.estrellas([]); dibujar(); setTimeout(() => { if (id !== turnoId || J.fin) return; laberinto(); J.js = []; J.pos = ruta(); ocupado = false; E.poner(new Int8Array(128), { rapido: true }); E.poner(J.pos.t, { caen: true }); E.estrellas(J.est); pintar(); dibujar(); }, 450);
}
function buscarRey(s) {
  if (J.fin || s < 0 || J.int.some(x => x[0] === s)) return; const d = Math.max(Math.abs((s & 7) - (J.sec & 7)), Math.abs((s >> 4) - (J.sec >> 4)));
  if (!d) { J.pts = J.int.length + 1; J.pos.t[s] = 6; E.poner(J.pos.t); E.nube(s, '#ffe08a'); return finMini(); }
  J.int.push([s, String(d), ['#d9431f', '#e07a1e', '#c98a10', '#6f9e4a', '#2f8f8a', '#1f7fa8', '#3b5fa0'][d - 1]]); E.numeros(J.int); nota(700 - d * 60, .18, .14); J.msg = d === 1 ? '¡Quema! Está al lado.' : d < 4 ? `Tibio: está a ${d} pasos.` : `Frío: está a ${d} pasos.`; habla(J.msg); dibujar();
}
// El alfil guardián: después de cada jugada baja un peón
function avanzan(m) {
  const t = J.pos.t, id = turnoId, comio = A.comida(m); if (comio) { J.pts++; nota(988, .3, .15); E.nube(A.a(m), '#ffe08a'); } ocupado = true; dibujar();
  setTimeout(() => {
    if (id !== turnoId || J.fin) return; ocupado = false; const P = () => CAS.filter(s => t[s] === 9); let llega = -1;
    for (let n = comio && J.pts < 14 ? 0 : J.pts >= 14 && azar(4) === 0 ? 2 : 1; n-- > 0;) { const L = P().filter(s => !t[s - 16]); if (!L.length) break; const s = azar(3) ? L[0] : L[azar(L.length)]; t[s] = 0; t[s - 16] = 9; if (s - 16 < 16) llega = s - 16; }
    const F = [96, 97, 98, 99, 100, 101, 102, 103].filter(s => !t[s]), hay = P().length; if (llega < 0 && F.length && (hay < 2 || hay < 3 + Math.floor(J.pts / 8) && azar(3) === 0)) t[F[azar(F.length)]] = 9;
    E.poner(t); toc(230, .3); if (llega >= 0) { extra = [[llega, 'mal']]; return finMini(); } pintar(); dibujar();
  }, 420);
}
// ¿Quién ataca al rey?: una sola pieza negra le da jaque
function ponerAtaque() {
  for (;;) {
    const t = Array(64).fill(''), n = Math.min(8, 3 + (J.pts >> 1)), pon = x => { let s; do s = azar(64); while (t[s] || x === 'p' && (s < 8 || s > 55)); t[s] = x; return s; }; pon('K'); for (let i = 0; i < n; i++) pon('nbrqpnbr'[azar(8)]); for (let i = 0; i < Math.min(4, J.pts >> 1); i++) pon('P');
    const fen = [7, 6, 5, 4, 3, 2, 1, 0].map(f => { let o = '', v = 0; for (let c = 0; c < 8; c++) { const p = t[f * 8 + c]; if (p) { o += (v || '') + p; v = 0; } else v++; } return o + (v || ''); }).join('/') + ' w - - 0 1', p = new A.Posicion(fen); if (!p.jaque()) continue;
    const Q = lista(p).filter(s => { if (!(p.t[s] & 8)) return false; const x = p.t[s]; p.t[s] = 0; const r = !p.jaque(); p.t[s] = x; return r; }); if (Q.length !== 1) continue; J.fen = fen; J.sec = Q[0]; return;
  }
}
function tocarAtaque(s) {
  if (J.fin || ocupado || s < 0 || !(J.pos.t[s] & 8)) return; const id = turnoId;
  if (s !== J.sec) { malS(); J.hasta -= 3000; extra = [[s, 'mal']]; J.msg = 'Esa no llega al rey. Perdés 3 segundos.'; habla(J.msg, 'triste', 'Esa no llega al rey.'); pintar(); return dibujar(); }
  J.pts++; ocupado = true; J.msg = ''; nota(988, .3, .15); nota(1319, .35, .1); extra = [[s, 'bien']]; pintar(); E.flechas([[s, J.pos.rey[0], '#d9431f', .9]]); dibujar();
  setTimeout(() => { if (id !== turnoId || J.fin) return; ponerAtaque(); J.pos = ruta(); ocupado = false; limpiarAyuda(); E.poner(new Int8Array(128), { rapido: true }); E.poner(J.pos.t, { caen: true }); pintar(); dibujar(); }, 850);
}
// Armá el tablero: cada pieza a su casilla, primero blancas y después negras
const CASA = { 1: [0, 1, 2, 3, 4, 5, 6, 7], 2: [1, 6], 3: [2, 5], 4: [0, 7], 5: [3], 6: [4] };
const pideArmar = () => { const x = J.cola[0], k = x & 7; return k === 1 ? '¿Y la fila de los peones?' : `¿Dónde va ${PIEZA[k]}?`; };
function colocar(s) {
  if (J.fin || s < 0 || !J.cola.length) return; const x = J.cola[0], k = x & 7, c = x & 8, t = J.pos.t, f = (c ? 7 : 0) + (k === 1 ? c ? -1 : 1 : 0);
  if (s >> 4 !== f || !CASA[k].includes(s & 7) || t[s]) { malS(); J.castigo += 3; extra = [[s, 'mal']]; J.msg = k === 5 ? 'Ahí no. La dama va en el centro, en la casilla de su color.' : k === 6 ? 'Ahí no. El rey va en el centro, al lado de la dama.' : 'Ahí no. Probá otra casilla.'; habla(J.msg, 'triste'); pintar(); return dibujar(); }
  if (k === 1) for (const q of CASA[1]) t[f * 16 + q] = x; else t[s] = x; J.cola.shift(); J.msg = ''; extra = []; E.poner(t, { caen: true }); toc(260, .5); pintar(); if (!J.cola.length) return finMini(); dibujar(); habla(J.cola.length === 9 ? '¡Bien! Ahora las negras. ' + pideArmar() : pideArmar(), '', J.cola.length === 9 ? '¡Bien! Ahora las negras.' : '');
}
const segArmar = () => Math.round((performance.now() - J.desde) / 1000) + J.castigo;
function finMini() { if (J.fin) return; turnoId++; J.fin = {}; ocupado = true; sel = -1; const k = J.mini, r = D.mini[k]; if (k === 'armar') J.pts = segArmar(); J.nuevo = MINIS[k].menor ? !r || J.pts < r : J.pts > (r || 0); if (J.nuevo) D.mini[k] = J.pts; if (av !== null) D.av.m[av] = 1; guardar(); E.festejar(); ganaS(); habla(k === 'rey' ? `¡Lo encontraste en ${J.pts} ${J.pts === 1 ? 'intento' : 'intentos'}!` : k === 'alfil' ? `¡Pasó un peón! Comiste ${J.pts}.` : k === 'armar' ? `¡Tablero armado en ${J.pts} segundos!` : k === 'ataque' ? `¡Tiempo! Descubriste ${J.pts}.` : `¡Tiempo! Hiciste ${J.pts} ${J.pts === 1 ? MINIS[k].u.slice(0, -1) : MINIS[k].u}.`, 'feliz', k === 'armar' ? '¡Armaste todo el tablero!' : ''); pintar(); dibujar(); }
function panelMini() {
  const x = MINIS[J.mini], sal = () => ir(av === null ? 'minis' : 'reino'), rec = D.mini[J.mini];
  return [`${volver(sal, av === null ? 'Minijuegos' : REINOS[av].n)}<h2>${x.n}</h2><p style="font-size:18px;margin:10px 0">${x.t}</p>${J.fin ? `<div class="caja bien"><b class="g">${J.nuevo ? '¡Nuevo récord!' : '¡Muy bien!'}</b>${J.mini === 'rey' ? `Lo encontraste en ${J.pts} ${J.pts === 1 ? 'intento' : 'intentos'}.` : `${J.pts} ${J.pts === 1 ? x.u.slice(0, -1) : x.u}.`}${rec ? ` Tu récord es ${rec}.` : ''}<div class="fila">${av !== null ? `<button class="b f" ${on(sal)}>Seguir la aventura</button>` : ''}<button class="b ${av === null ? 'f' : ''}" ${on(() => mini(J.mini))}>Otra vez</button></div></div>` : J.msg ? `<div class="caja">${J.msg}</div>` : ''}${J.mini === 'armar' && J.cola.length ? `<div style="display:flex;align-items:center;gap:14px"><span style="flex:none;${J.cola[0] & 8 ? 'filter:sepia(1) saturate(1.6) hue-rotate(-18deg) brightness(.42)' : ''}">${ficha('staunton', J.cola[0] & 7, 92)}</span><b style="font-size:22px">${pideArmar()}<small class="en">${J.cola[0] & 8 ? 'Negras' : 'Blancas'}</small></b></div>` : ''}<div class="dato"><div>${J.mini === 'armar' ? 'Faltan<b>' + J.cola.length + '</b></div><div>' : ''}${x.u[0].toUpperCase() + x.u.slice(1)}<b>${J.mini === 'rey' ? J.int.length + (J.fin ? 1 : 0) : J.mini === 'armar' ? `<span id="cronoA">${J.fin ? J.pts : segArmar()}</span>` : J.pts}</b></div>${J.mini === 'armar' ? '' : `<div>${x.s ? `Tiempo<b id="crono">${hora(Math.max(0, J.hasta - performance.now()))}</b>` : `Récord<b>${rec || '–'}</b>`}</div>`}</div>`, `<button class="b" ${on(sal)}>Salir</button>`];
}

let antes = 'menu', secc = 'pasos';
function ponNombre(n) { n = n.trim(); if (!n) return; U.L.find(x => x.id === U.act).n = n; guardarU(); dibujar(); }
function cambiarJugador(id, sinGuardar) { if (!sinGuardar) guardar(); U.act = id; guardarU(); cargar(); guardar(); C = D.cfg ||= cfgBase(); R = D.reloj ? Reloj.de(D.reloj) : null; E.ponTablero(D.op.tablero); vestir(); E.coordenadas(D.op.coord); E.vista(D.op.vista); E.accion(D.op.accion); dicho = ''; izarPropia(); verComp(); }
const eligeRey = () => chips(REYES.map(n => [n, n]), nomRey(), n => { D.op.rey = n; guardar(); verComp(); presenta('. Tocame cuando quieras que repita.', 'feliz'); dibujar(); }) + `<label class="num" style="margin-top:10px">Otro nombre<input id="reyn" maxlength="16" autocomplete="off" value="${REYES.includes(nomRey()) ? '' : estrella(nomRey())}" placeholder="El que quieras" ${cambia(b => { D.op.rey = b.value.trim() || REYES[0]; guardar(); verComp(); presenta('. Tocame cuando quieras que repita.', 'feliz'); dibujar(); })}></label>`;
const inicioElo = () => `<div class="caja">Para empezar, ¿cuánto sabés?<div class="fila">${[[400, 'Recién empiezo'], [700, 'Sé mover y juego a veces'], [1000, 'Juego seguido'], [1400, 'Juego en un club']].map(([v, t]) => `<button class="b" ${on(() => { arrancarElo(v); D.ult.pe = true; guardar(); dibujar(); })}>${t}<small class="en">${v}</small></button>`).join('')}</div></div>`;
function marcaPal(q) {
  const f = { todo: () => true, columna: s => (s & 7) === 4, fila: s => s >> 4 === 3, diagonal: s => (s & 7) === s >> 4, centro: s => [51, 52, 67, 68].includes(s), reyf: s => (s & 7) > 3, damaf: s => (s & 7) < 4 }[q], p = new A.Posicion(), M = [];
  for (let s = 0; s < 128; s++) if (!(s & 0x88) && (typeof q === 'number' ? (p.t[s] & 7) === q : f ? f(s) : q && s === A.casilla(q === 'e4' ? 'e4' : 'a1') && q === 'e4')) M.push([s, 'sel']); E.marcar(M);
}
function preguntar(t, d, si, f) { const M = $('modal'); M.innerHTML = `<div style="max-width:330px"><h3 style="margin:0 0 8px">${t}</h3><p class="sub" style="margin-bottom:14px">${d}</p><div class="fila" style="justify-content:center"><button class="b f" style="padding:8px 14px" ${on(() => { M.hidden = true; f(); })}>${si}</button><button class="b" style="padding:8px 14px" ${on(() => { M.hidden = true; })}>Cancelar</button></div></div>`; M.hidden = false; M.querySelector('button').focus(); }
document.addEventListener('input', e => { if (e.target.id === 'elor') $('elov').textContent = e.target.value; });
const abre = {}, nomFichas = i => FICHAS[i] || EJERCITOS[i]?.n || '';
const resAyudas = () => { const L = [['coach', 'entrenador'], ['sugiere', 'sugerencias'], ['peligro', 'aviso de peligro'], ['comp', 'rey consejero']].filter(([k]) => D.op[k]).map(x => x[1]); if (!D.op.pe && L.length < 3) L.push('pistas'); const t = L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L.at(-1) : L[0]; return t[0].toUpperCase() + t.slice(1); };
function ayudasPartida() { // las mismas opciones, plegadas dentro de la partida
  if (J.guardada || J.rep || J.viva || !['bot', 'dos'].includes(J.modo)) return ''; const a = !!abre.ayp;
  return `<button class="pleg" id="aypj" aria-expanded="${a}" style="margin-top:8px" ${on(() => { abre.ayp = !a; dibujar(); if (!a) $('aypj')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); })}><span><b>Opciones de ayuda</b></span><small>${J.pe ? 'Partida por ELO: sin pistas' : resAyudas()}</small><i></i></button>${a ? ayudas() : ''}`;
}
function ayudas() {
  const pe = J?.pe && pant === 'juego', f = (k, t) => pe && ['coach', 'sugiere', 'peligro'].includes(k) ? '' : `<label class="op">${t}<input type="checkbox" id="o${k}" ${D.op[k] ? 'checked' : ''} ${cambia(b => { D.op[k] = b.checked; guardar(); if (k === 'coord') { E.coordenadas(b.checked); E.camara(); } pintar(); if (k === 'coach' && J && b.checked) seguirAyuda(); if (k === 'sugiere' && J) { if (!b.checked) E.flechas([]); else seguirAyuda(); } if (k === 'accion') E.accion(b.checked); if (k === 'comp') verComp(); if ((k === 'voz' || k === 'vozp') && !b.checked) callar(); if (k === 'dia') verDicho(); if (k === 'ingles' || k === 'comp' || (k === 'coach' && J)) dibujar(); })}></label>`;
  return f('coach', 'Entrenador: avisa si cometés un error') + f('sugiere', 'Sugerir jugadas con flechas') + f('posibles', 'Mostrar adónde puedo mover') + f('peligro', 'Marcar mis piezas en peligro') + `<label class="op">Fijar el tablero, para que no gire al tocarlo<input type="checkbox" id="ofijo" ${D.op.fijo ? 'checked' : ''} ${cambia(b => fijar(b.checked))}></label>` + f('coord', 'Letras y números en el borde') + f('ingles', 'Mostrar en inglés debajo del español') + f('accion', 'Capturas con acción') + f('comp', 'El rey consejero, que explica') + (D.op.comp ? f('voz', 'El rey lee en voz alta') + `<p class="chico" style="margin:12px 0 8px">Nombre del rey</p>${eligeRey()}` : '') + f('dia', 'Los rivales conversan') + f('vozp', 'Los rivales hablan en voz alta') + f('sonido', 'Sonido') + '<p class="chico" style="margin-top:10px">Voces: Piper, modelos Sharvard (Universidad de Edimburgo, CC BY 3.0) y davefx (CC0), con el tono cambiado.</p>';
}

// ---------- Partida ----------
function fila960() { const f = Array(8).fill(''), lib = c => f.map((x, i) => x ? -1 : i).filter(i => i >= 0 && (c === undefined || i % 2 === c)), pon = (p, L) => { f[L[azar(L.length)]] = p; }; pon('b', lib(0)); pon('b', lib(1)); pon('q', lib()); pon('n', lib()); pon('n', lib()); ['r', 'k', 'r'].forEach(p => { f[f.indexOf('')] = p; }); return f.join(''); }
async function nueva(o) {
  if (o.modo === 'bot' && o.gm && !await listoGM(o)) return;
  const V = VARIANTES.find(v => v.id === o.variante) || VARIANTES[0]; let fen = o.fen || V.fen || A.INICIAL;
  if (o.variante === '960' && !o.fen) { const f = fila960(); fen = `${f}/pppppppp/8/8/8/8/PPPPPPPP/${f.toUpperCase()} w - - 0 1`; }
  if (o.modo === 'bot') { o.elo ??= D.ult.elo; o.nivel = nivelDe(o.elo); o.pe = !!(o.pe && D.elo.v && o.variante === 'clasico' && !o.fen && !o.js); }
  if (D.partida?.pe) { contar(D.partida.elo, 0); D.partida = null; }
  J && (J.dice = ''); const T = RELOJES[o.reloj || 'no']; if (o.jefe != null) vestirJefe(o.jefe);
  J = { ...o, fen, js: o.js || [], fin: null, ver: null, msg: '', inicio: Date.now(), rl: T?.[1] ? new Reloj({ t: [T[1] * 1e3, T[1] * 1e3], modo: 'fischer', inc: T[2] }) : null };
  if (J.rl && new A.Posicion(fen).turno) J.rl.turno = 1;
  empezarMesa(); if (J.modo === 'bot') J.msg = J.gm ? `Bot inspirado en el estilo de ${rival(J).n}. ${rival(J).estilo || ''}` : D.op.dia ? '' : rival(J).d; pant = 'juego'; guardarPartida(); dibujar(); if (!J.js.length) dice('saludo', {}, 900); seguir();
}
// Gran maestro: el motor grande se baja recién al elegirlo
async function listoGM(o) {
  const M = $('modal'); let ya = false; const av1 = setTimeout(() => { if (!ya) { M.innerHTML = '<div style="max-width:320px"><h3 style="margin:0 0 8px">Preparando el motor…</h3><p class="sub">Es solo la primera vez.</p></div>'; M.hidden = false; } }, 350);
  try { await cargarGM(); ya = true; clearTimeout(av1); M.hidden = true; return true; } catch (e) { console.warn(e); ya = true; clearTimeout(av1); preguntar('No se pudo cargar el gran maestro', 'Puede ser la conexión. Si querés, jugá contra Rey Magno, que ya está listo.', 'Jugar contra Rey Magno', () => { D.ult.gm = null; D.ult.elo = 2000; nueva({ ...o, gm: null, elo: 2000 }); }); return false; }
}
async function jugadaRival() {
  if (!J.gm) return motor('bot', J.fen, [...J.js], J.elo); const j = J, id = turnoId;
  try { await cargarGM(); const r = await jugarGM({ id: J.gm, elo: J.elo, fen: J.fen, js: [...J.js] }); if (J === j) j.motivo = r.motivo; return r.m; } catch (e) { console.warn(e); if (id !== turnoId) return 0; J.gm = null; J.pe = false; J.elo = 2000; J.nivel = 8; J.msg = 'El motor del gran maestro dejó de responder. Sigue Rey Magno en su lugar, sin puntos de ELO.'; return motor('bot', J.fen, [...J.js], 2000); }
}

// ---------- Charla de los personajes ----------
let demT = 0; const nomYo = () => U.L.find(x => x.id === U.act)?.n || '', idBot = () => J.jefe != null ? JEFES[J.jefe] : RIVALES[J.nivel].id, conDia = () => J?.modo === 'bot' && D.op.dia && !J.gm && !J.guardada;
function nomAp() { if (J.fen !== A.INICIAL) return ''; const p = A.armar(J.fen); let n = ''; for (const m of J.js.slice(0, 12)) { p.hacer(m); n = LIB.get(clave(p))?.n || n; } return J.js.length <= 14 ? n : ''; }
const memDe = id => D.dia[id] ||= {}, momento = () => estado(J.pos, J.yo ^ 8, J.js.length, J.variante === 'peones');
async function dice(sit, x = {}, ms = 420) {
  if (!conDia()) return; const j = J, id = idBot(), y = { nombre: nomYo(), jugadas: Math.floor(J.js.length / 2), apertura: nomAp(), ...historia(memDe(id)), ...momento(), ...x }, c = J.ch ||= { tur: 0, hab: 0, dem: 0 };
  let F; try { F = await traer(id); } catch { return; } await espera(ms); if (J !== j || j.fin && !['gane', 'perdi', 'tablas'].includes(sit)) return; let r = elegir(F, sit, y, memDe(id)); if (!r && y.tu && Math.random() < .5) r = elegir(F, 'charla', y, memDe(id)); if (!r) c.hab--; if (r) { guardar(); decirBot(r.t, VOZ[id]); }
}
function decirBot(t, v) { J.dice = t; verDicho(); $('voz2').textContent = t; if (D.op.vozp && D.op.sonido && !hablando()) decirComo(t, v); }
const ICD = { voz: 'M4 9v6h4l5 4V5L8 9ZM16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12', mudo: 'M4 9v6h4l5 4V5L8 9ZM16.500 9.500l5 5M21.500 9.500l-5 5', dia: 'M4 5h16v11H11l-5 4v-4H4Z', nodia: 'M4 5h16v11H11l-5 4v-4H4ZM3 3l18 18' }, icd = k => `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICD[k]}"/></svg>`;
function bocadillo() {
  if (J.modo !== 'bot' || J.guardada || J.rep) return ''; const b = (k, si, no, t) => `<button class="ib" aria-pressed="${!!D.op[k]}" aria-label="${t}" title="${t}" ${on(() => { D.op[k] = !D.op[k]; guardar(); if (!D.op[k]) callar(); dibujar(); verDicho(); })}>${icd(D.op[k] ? si : no)}</button>`;
  return `<div class="dicen"><p id="dich">${D.op.dia ? estrella(J.dice || '…') : 'Charla apagada'}</p>${D.op.dia ? b('vozp', 'voz', 'mudo', D.op.vozp ? 'Silenciar la voz' : 'Activar la voz') : ''}${b('dia', 'dia', 'nodia', D.op.dia ? 'Apagar los diálogos' : 'Activar los diálogos')}</div>`;
}
function verDicho() { const f = $('flot'), t = J && D.op.dia && J.dice || ''; const e = $('dich'); if (e && J && D.op.dia) { e.textContent = t || '…'; e.classList.remove('nuevo'); void e.offsetWidth; if (t) e.classList.add('nuevo'); } f.hidden = !t; if (t) f.innerHTML = `${cara(rival(J), 40, J.yo ^ 8)}<span><small>${J.gm ? 'Relator' : rival(J).n}</small>${estrella(t)}</span>`; }
function charlar(antes, m) { // después de cada jugada: a lo sumo una frase por vuelta
  if (J.gm) { if (antes.turno !== J.yo && D.op.dia && J.motivo && (J.motivo !== 'solida' || Math.random() < .4) && Math.random() < .5) { const u = memDe('gm-' + J.gm), t = comentarGM({ id: J.gm, motivo: J.motivo, pos: antes, m, lado: antes.turno, usadas: u.u ||= [] }); if (t) { guardar(); const j = J; setTimeout(() => J === j && decirBot(t, VOZ.narrador), 600); } } return; }
  if (!conDia()) return; const c = J.ch ||= { tur: 0, hab: 0, dem: 0 }, q = sucesos(A, antes, m, J.pos), mio = antes.turno === J.yo, x = { casilla: q.casilla, come: q.come, quien: mio ? 'vos' : 'yo', [mio ? 'tu' : 'mi']: q.k, ...momento() };
  if (!mio) { const s = decidir(c, q, false); if (s) dice(s, x); return; }
  c.tur++; const j = J, n = J.js.length, an = !J.pe && J.variante !== 'colina' && J.an?.n === n - 1 && J.an.p, retoma = n > 1 && A.a(j.js[n - 2]) === A.a(m), sigue = R => { if (J !== j || j.fin || j.js.length > n + 1 || c.ya === c.tur) return; const s = decidir(c, q, true, R, m, retoma); if (s) dice(s, x); };
  if (an) Promise.race([an, espera(900)]).then(sigue); else sigue();
}
function empezarMesa() { $('mapa').hidden = true; turnoId++; izarPropia(J.yo >> 3); ocupado = false; sel = -1; J.pos = ruta(); limpiarAyuda(); E.estrellas([]); E.poner(new Int8Array(128), { rapido: true }); E.poner(J.pos.t, { caen: true }); E.lado(J.yo ? 1 : 0); medir(); pintar(); }
function guardarPartida() { if (J?.guardada) return; D.partida = J && !J.fin && ['bot', 'dos'].includes(J.modo) && J.js.length ? { modo: J.modo, nivel: J.nivel, jefe: J.jefe, facil: J.facil, medida: J.medida, gm: J.gm, ayuda: J.ayuda, contado: J.contado, mini: J.mini, elo: J.elo, pe: J.pe, variante: J.variante, yo: J.yo, gira: J.gira, reloj: J.reloj, fen: J.fen, js: J.js, rl: J.rl && { ...J.rl, usado: J.rl.gasto(), desde: 0 } } : D.partida && J?.fin ? null : D.partida; guardar(); }
function retomar() { const P = D.partida; if (P.jefe != null) { av = P.jefe; vestirJefe(P.jefe); } J = { ...P, fin: null, ver: null, msg: 'Seguimos donde quedamos.', rl: P.rl ? Reloj.de(P.rl) : null }; empezarMesa(); pant = 'juego'; if (J.gira) E.lado(J.pos.turno ? 1 : 0); J.fin = final(); dibujar(); seguir(); }
function cerrarJuego() { clearTimeout(demT); $('flot').hidden = true; if (L.c) { L.c.cerrar(); L.c = null; } E.numeros([]); if (disfraz) { disfraz = false; E.ponTablero(D.op.tablero); setTimeout(() => { if (!disfraz) { vestir(); if (!J) dibujar(); } }, 30); } if (J) { J.rl?.parar(); guardarPartida(); } turnoId++; J = null; sel = -1; ocupado = false; limpiarAyuda(); E.estrellas([]); E.poner(new A.Posicion().t); E.lado(0); medir(); pintar(); }
function jaquesDados(lado, js = J.js) { const p = A.armar(J.fen); let n = 0; for (const m of js) { const q = p.turno; p.hacer(m); if (q === lado && p.jaque()) n++; } return n; }
const enCentro = s => [51, 52, 67, 68].includes(s);
function final() {
  const p = J.pos, otro = p.turno ^ 8;
  if (J.mini === 'peones' || (J.jefe != null && J.variante === 'peones')) { const s = lista(p).find(s => (p.t[s] & 7) > 1 && (p.t[s] & 7) < 6); if (s !== undefined) return { tipo: 'corona', gana: p.t[s] & 8 }; }
  if (J.variante === 'colina' && enCentro(p.rey[otro >> 3])) return { tipo: 'colina', gana: otro };
  if (J.variante === 'jaques' && jaquesDados(otro) >= 3) return { tipo: 'jaques', gana: otro };
  return p.final();
}
const TXT = { mate: 'Jaque mate', ahogado: 'Tablas por ahogado', material: 'Tablas: no quedan piezas para dar mate', cincuenta: 'Tablas: 50 jugadas sin comer ni mover peones', repeticion: 'Tablas por repetición', tiempo: 'Se acabó el tiempo', rendir: 'Abandono', colina: 'El rey llegó a la colina', jaques: 'Tercer jaque', corona: 'Un peón llegó al otro lado' };
async function seguir() {
  pintar(); if (!J || J.fin) return; const id = turnoId;
  if (J.rl && J.js.length > 0) J.rl.andar();
  if (J.modo !== 'bot') { if (D.op.sugiere) pedirAnalisis(); return; }
  clearTimeout(demT); if (J.pos.turno === J.yo) { if (D.op.coach || D.op.sugiere || conDia()) pedirAnalisis(); const n = J.js.length; if (n > 1 && conDia()) demT = setTimeout(() => { if (id === turnoId && J?.js.length === n && !J.fin && !J.pausa && J.ver === null && !document.hidden && (J.ch?.dem || 0) < 3) { J.ch.dem++; dice('demora', {}, 0); } }, 55e3); return; }
  ocupado = true; dibujar(); const t0 = performance.now(); let m = await jugadaRival();
  if (id !== turnoId) return; m = ajusteVariante(m);
  await espera(Math.max(0, (J.js.length && A.comida(J.js.at(-1)) && D.op.accion ? 1350 : 450) - (performance.now() - t0))); if (id !== turnoId || J?.fin) return; ocupado = false; aplicar(m);
}
function pedirAnalisis() { // puntaje de todas las jugadas: lo usan el entrenador y las sugerencias
  if (J.pe || J.fin || J.an?.n === J.js.length && J.an.id === turnoId) return; const id = turnoId, n = J.js.length, j = J; J.an = { n, id, p: motor('analizar', J.fen, [...J.js], 3) };
  J.an.p.then(R => { if (J !== j || id !== turnoId || J.js.length !== n || J.fin) return; J.sug = { n, L: R.filter((x, i) => i < 3 && x.v > R[0].v - 90) }; if (D.op.sugiere) dibujar(); });
}
const seguirAyuda = () => { if (['bot', 'dos'].includes(J.modo) && (J.modo === 'dos' || J.pos.turno === J.yo)) pedirAnalisis(); };
const haySug = () => J && !J.viva && D.op.sugiere && !J.pe && !J.fin && !J.pausa && J.ver === null && !ocupado && J.sug?.n === J.js.length && (J.modo === 'dos' || J.pos.turno === J.yo);
const flechasSug = () => { if (haySug()) E.flechas(J.sug.L.map((x, i) => [A.de(x.m), A.a(x.m), i ? '#f2b63c' : '#3f9a58', i ? .7 : .95])); };
function cajaSug() {
  if (J.pe || J.fin || J.viva || !['bot', 'dos'].includes(J.modo)) return ''; if (abre.ayp && !D.op.sugiere) return ''; const sw = abre.ayp ? '' : `<label class="op">Sugerir jugadas<input type="checkbox" id="osugp" ${D.op.sugiere ? 'checked' : ''} ${cambia(b => { D.op.sugiere = b.checked; guardar(); if (!b.checked) E.flechas([]); else if (J.modo === 'dos' || J.pos.turno === J.yo) pedirAnalisis(); dibujar(); })}></label>`;
  if (!D.op.sugiere) return sw; if (!haySug()) return sw + (J.modo === 'dos' || J.pos.turno === J.yo ? '<p class="chico">Buscando buenas jugadas…</p>' : '');
  return sw + J.sug.L.map((x, i) => { const [a, b] = frase(J.pos, x.m); return `<button class="ap" ${on(() => { if (haySug()) mover(x.m); })}><b style="color:${i ? '#8a5a00' : 'var(--verde)'}">${J.pos.escribir(x.m)}${enSan(J.pos.escribir(x.m))}</b><span>${a}${en(b)}</span></button>`; }).join('') + '<p class="chico">La flecha verde es la mejor. Tocá una para jugarla.</p>';
}
function ajusteVariante(m) { // el rival también conoce las reglas especiales
  const p = J.pos, L = p.legales(), yo = p.turno;
  if (J.variante === 'colina') {
    const g = L.find(x => (p.t[A.de(x)] & 7) === 6 && enCentro(A.a(x))); if (g) return g;
    const malo = x => { p.hacer(x); const r = p.legales().some(y => (p.t[A.de(y)] & 7) === 6 && enCentro(A.a(y))); p.deshacer(); return r; };
    if (J.nivel > 1 && malo(m)) { const B = L.filter(x => !malo(x)); if (B.length) return B.map(x => { p.hacer(x); const v = -A.evaluar(p); p.deshacer(); return [v, x]; }).sort((a, b) => b[0] - a[0])[0][1]; }
  }
  if (J.variante === 'jaques' && jaquesDados(yo) === 2) { const g = L.find(x => { p.hacer(x); const r = p.jaque(); p.deshacer(); return r; }); if (g) return g; }
  return m;
}
function aplicar(m) {
  const san = J.pos.escribir(m); if (J.rl) { if (J.js.length > 0 || J.rl.anda) { if (!J.rl.pasar()) return caida(); } else { J.rl.turno ^= 1; J.rl.jug[J.pos.turno >> 3]++; } }
  const antes = J.modo === 'bot' && D.op.dia ? A.armar(J.fen, J.js) : null; J.pos.hacer(m); J.js.push(m); sel = -1; J.ver = null; limpiarAyuda(); E.poner(J.pos.t); if (A.comida(m) && !D.op.accion) setTimeout(() => toc(120, .7), 230); di(san);
  if (J.pos.jaque()) nota(880, .25, .08); J.fin = final(); guardarPartida();
  if (J.fin) return terminar(); if (J.gira && J.modo === 'dos') { const id = turnoId; setTimeout(() => id === turnoId && E.lado(J.pos.turno ? 1 : 0, 900), 520); }
  if (antes) charlar(antes, m); dibujar(); seguir();
}
function caida() { J.fin = { tipo: 'tiempo', gana: (1 - J.rl.cae) * 8 }; terminar(); }
function terminar() {
  J.rl?.parar(); turnoId++; ocupado = false; sel = -1; D.partida = null; const g = J.fin.gana;
  const ganeYo = J.modo === 'dos' ? g !== undefined : g === J.yo; if (J.modo === 'bot' && ganeYo) if (J.jefe == null) { const q = rival(J).n; D.gan[q] = (D.gan[q] || 0) + 1; } if (J.pe && J.dElo === undefined) J.dElo = contar(J.elo, g === undefined ? .5 : ganeYo ? 1 : 0); guardar();
  if (J.js.length > 3) { D.hist.unshift({ f: Date.now(), jefe: J.jefe, gm: J.gm, modo: J.modo, nivel: J.nivel, elo: J.elo, pe: J.pe, dElo: J.dElo, variante: J.variante, yo: J.yo, fen: J.fen, js: [...J.js], fin: J.fin }); D.hist = D.hist.slice(0, 25); J.h = D.hist[0]; guardar(); }
  if (J.modo === 'bot') { finBot(ganeYo, g); if (conDia() && J.js.length > 3 && !J.dicho) { J.dicho = 1; const q = g === undefined ? 'tablas' : ganeYo ? 'perdi' : 'gane'; dice(q, { logro: logro(A, J.fen, J.js, J.yo, J.fin.tipo) }, 700).then(() => 0); anotarFin(memDe(idBot()), g === undefined ? .5 : ganeYo ? 1 : 0); guardar(); } }
  setTimeout(() => ganeYo ? (E.festejar(), ganaS()) : g !== undefined && malS(), 450); di(textoFinal().join('. ')); pintar(); dibujar();
}
function textoFinal() { const g = J.fin.gana; return [g === undefined ? 'Empate' : J.modo === 'dos' ? `Ganan las ${g ? 'negras' : 'blancas'}` : g === J.yo ? (U.act || U.L[0].n ? `¡Ganaste, ${estrella(yoSoy())}!` : '¡Ganaste!') : `Ganó ${rival(J).n}`, TXT[J.fin.tipo] || '']; }

// El jugador mueve
function puede(s) { if (!J || ocupado || J.fin || J.viva || J.ver !== null || s < 0) return false; const p = J.pos.t[s]; if (!p || (p & 8) !== J.pos.turno || J.mini === 'torre' && p !== 4 || ['rey', 'ataque', 'armar'].includes(J.mini)) return false; if (['coord', 'epica', 'como'].includes(J.modo) || J.modo === 'leccion' && !J.linea && LECCIONES[J.i].pasos[J.paso].m === 'sino' || J.pausa) return false; return ['dos', 'apertura'].includes(J.modo) || J.pos.turno === J.yo; }
// Si una ficha tapa a otra: primero lo que se puede comer, después la que tiene jugadas; tocar otra vez pasa a la de atrás
E.elegir = (L, toque) => {
  if (!J || !J.pos) return L[0]; const M = J.pos.legales(); if (sel >= 0) { const c = L.find(s => M.some(m => A.de(m) === sel && A.a(m) === s)); if (c !== undefined) return c; }
  const B = L.filter(s => puede(s) && M.some(m => A.de(m) === s)); if (!B.length) return L[0]; const i = B.indexOf(sel); return toque && i >= 0 && B.length > 1 ? B[(i + 1) % B.length] : i >= 0 ? sel : B[0];
};
E.puedeArrastrar = puede; E.alTomar = s => { sel = s; pintar(); }; E.alSoltar = (d, h) => intentar(d, h);
E.alTocar = (ficha, piso) => {
  if (!J || J.modo === 'epica') return; if (J.modo === 'coord') return coordToca(piso); if (J.mini === 'rey') return buscarRey(piso); if (J.mini === 'ataque') return tocarAtaque(ficha >= 0 ? ficha : piso); if (J.mini === 'armar') return colocar(piso);
  if (J.ver !== null) { J.ver = null; E.poner(J.pos.t); pintar(); dibujar(); return; }
  if (sel >= 0) { const L = J.pos.legales().filter(m => A.de(m) === sel); if (ficha >= 0 && L.some(m => A.a(m) === ficha)) return intentar(sel, ficha); if (!puede(ficha) && L.some(m => A.a(m) === piso)) return intentar(sel, piso); }
  const s = puede(ficha) ? ficha : puede(piso) ? piso : -1; sel = s === sel ? -1 : s; if (sel >= 0) toc(320, .15); pintar();
};
function intentar(d, h) {
  if (!puede(d)) return false; const L = J.pos.legales().filter(m => A.de(m) === d && A.a(m) === h); if (!L.length) { if (d !== h) { sel = -1; pintar(); } return false; }
  if (L.length > 1) { elegirCorona(L); return false; } mover(L[0]); return true;
}
function elegirCorona(L) { const M = $('modal'), id = turnoId; M.innerHTML = `<div><h3 style="margin:0 0 12px">¿En qué se convierte?</h3><div class="fila">${L.map(m => `<button class="b" aria-label="${PIEZA[A.corona(m)]}" ${on(() => { M.hidden = true; if (id === turnoId) mover(m); })}>${img(A.corona(m) | J.pos.turno)}${NES[A.corona(m)]}${en(NEN[A.corona(m)])}</button>`).join('')}</div></div>`; M.hidden = false; M.querySelector('button').focus(); }
$('modal').addEventListener('click', e => { if (e.target === $('modal')) $('modal').hidden = true; });
function mover(m) {
  if (J.modo === 'linea') return moverLinea2(m);
  if (J.modo === 'mini') return moverMini(m); if (J.modo === 'corrige') return moverCorrige(m); if (J.modo === 'clave') return moverClave(m); if (J.modo === 'epijug') return moverEpica(m); if (J.modo === 'leccion') return moverLeccion(m); if (J.modo === 'desafio') return moverDesafio(m); if (J.modo === 'apertura') { J.pos.hacer(m); J.js.push(m); sel = -1; E.poner(J.pos.t); verApertura(); return; }
  if (J.modo === 'bot' && D.op.coach && !J.pe && J.an?.n === J.js.length && J.variante !== 'colina') return conEntrenador(m);
  J.msg = ''; aplicar(m);
}
async function conEntrenador(m) {
  const id = turnoId, an = J.an; ocupado = true; sel = -1; const p = A.armar(J.fen, J.js); p.hacer(m); E.poner(p.t); pintar();
  J.rl?.parar(); const R = await Promise.race([an.p, espera(1600)]); if (id !== turnoId) return; J.rl?.andar(); ocupado = false; J.msg = '';
  const mio = R?.find(x => x.m === m), top = R?.[0];
  if (mio && top && top.v - mio.v >= 190 && mio.v < 500 && top.v > -700) {
    J.pausa = { m, t: explicar(m, mio, top) }; malS(); J.rl?.parar(); if (mio.r) E.flechas([[A.de(mio.r), A.a(mio.r)]]); di(J.pausa.t); habla(J.pausa.t); dibujar(); return;
  }
  if (mio && top && mio.v >= top.v - 15 && R.length > 4 && R[1].v < top.v - 150 && !(J.js.length && A.a(J.js.at(-1)) === A.a(m))) { J.msg = '¡Muy buena! Encontraste la mejor jugada.'; if (!conDia()) habla(J.msg, 'feliz'); }
  aplicar(m);
}
function explicar(m, mio, top) {
  const p = A.armar(J.fen, J.js), art = k => PIEZA[k]; p.hacer(m); const r = mio.r;
  if (mio.v < -A.MATE + 200) return 'Cuidado: después de eso te pueden dar jaque mate.';
  if (r && A.comida(r)) return `Ojo: te pueden comer ${art(A.comida(r) & 7)} en ${A.nombre(A.a(r))}.`;
  if (top.v > A.MATE - 200) return 'Había una jugada que lleva al jaque mate. ¿La buscás?';
  if (A.comida(top.m)) return `Se podía comer ${art(A.comida(top.m) & 7)} en ${A.nombre(A.a(top.m))} y quedar mejor.`;
  return r ? `Ojo con la respuesta ${par(p.escribir(r))}: te complica bastante.` : 'Había algo bastante mejor.';
}
async function pista() {
  if (J.pe || ocupado || J.fin || J.pos.turno !== J.yo && J.modo === 'bot') return; const id = turnoId, n = J.js.length; J.pistas = (J.pistas || 0);
  const m = await motor('pista', J.fen, [...J.js]); if (id !== turnoId || n !== J.js.length || !m) return;
  const nivel = J.pn === n ? 1 : 0; J.pn = n; extra = [[A.de(m), 'suger']]; if (nivel) E.flechas([[A.de(m), A.a(m)]]);
  J.msg = nivel ? `Probá ${par(J.pos.escribir(m))}.` : `Mirá bien ${PIEZA[J.pos.t[A.de(m)] & 7]} de ${A.nombre(A.de(m))}. Tocá Pista otra vez para ver la jugada.`; habla(J.msg, '', nivel ? 'Probá la jugada de la flecha.' : ''); J.ayuda = true; pintar(); dibujar();
}
function deshacer() {
  if (J.pausa) return atras(); if (J.fin?.contado) J.contado = true; J.ayuda = true; if (J.pe || !J.js.length || (J.fin && J.modo === 'bot' && J.fin.tipo === 'tiempo')) return; turnoId++; ocupado = false; let n = 1; if (J.modo === 'bot') n = J.pos.turno === J.yo ? 2 : 1; if (J.fin && J.modo === 'bot' && J.pos.turno !== J.yo) n = 1;
  n = Math.min(n, J.js.length); while (n--) { J.js.pop(); J.pos.deshacer(); if (J.rl) J.rl.turno ^= 1; } J.fin = null; J.rep = null; J.ver = null; sel = -1; J.msg = ''; limpiarAyuda(); E.poner(J.pos.t); guardarPartida(); dibujar(); seguir();
}
function atras() { J.pausa = null; J.msg = 'Dale, pensala de nuevo.'; limpiarAyuda(); E.poner(J.pos.t); J.rl?.andar(); pintar(); dibujar(); }
function verEn(n) { n = Math.max(0, Math.min(J.js.length, n)); if (J.pausa) return; J.ver = n === J.js.length ? null : n; sel = -1; limpiarAyuda(); const p = A.armar(J.fen, J.js.slice(0, n)); if (J.rep && n > 0) { const q = J.rep[n - 1]; if (q?.mejor && q.c >= 2 && q.c < 5) E.flechas([[A.de(q.mejor), A.a(q.mejor), '#3f9a58', .9]]); } E.poner(p.t); pintar(); dibujar(); }

function comidas(lado) { // qué comió "lado" y ventaja
  const p = J.pos, v = J.ver, js = v === null ? J.js : J.js.slice(0, v), q = v === null ? p : A.armar(J.fen, js), L = []; let d = 0; const t = A.armar(J.fen); for (const m of js) { if (A.comida(m) && t.turno === lado) L.push(A.comida(m)); t.hacer(m); }
  for (const s of lista(q)) d += ((q.t[s] & 8) === lado ? 1 : -1) * [0, 1, 3, 3, 5, 9, 0][q.t[s] & 7]; return L.sort((a, b) => (b & 7) - (a & 7)).map(x => img(x)).join('') + (d > 0 ? `<span>+${d}</span>` : '');
}
function jugador(l, arriba) {
  const n = J.modo === 'dos' ? estrella(J.guardada ? (l ? 'Negras' : 'Blancas') : (l ? U.negras : '') || (l ? 'Negras' : U.L.find(x => x.id === U.act)?.n || 'Blancas')) : l === J.yo ? estrella(yoSoy()) : rival(J).n, riv = J.modo === 'bot' && l !== J.yo;
  return `<div class="jug">${riv ? cara(rival(J), 44, l) : img(6 | l)}<div><b>${n}</b>${J.modo === 'bot' ? `<span class="chico"> ${l !== J.yo ? J.elo : J.pe ? D.elo.v : ''}</span>` : en(l ? 'Black' : 'White')}${!J.fin && J.pos.turno === l ? `<span class="chico"> · ${J.modo === 'bot' && l !== J.yo ? 'pensando…' : 'juega'}</span>` : ''}${J.variante === 'jaques' ? `<span class="chico"> · jaques: ${jaquesDados(l)}</span>` : ''}<div class="caps">${comidas(l)}</div></div>${J.rl ? `<div class="rj" data-rl="${l >> 3}"></div>` : ''}${arriba && !J.guardada && !J.viva && !J.rep ? `<button class="bay" aria-label="Opciones de ayuda" ${on(() => { abre.ayp = true; dibujar(); $('aypj')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); })}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M8.500 14.500A6 6 0 1 1 15.500 14.500C14.700 15.200 14.500 16 14.500 16h-5s-.200-.800-1-1.500Z"/></svg>${J.rl ? '' : 'Ayudas'}</button>` : ''}</div>${riv ? bocadillo() : ''}`;
}
function anotacion() {
  const p = A.armar(J.fen), T = []; J.san ||= []; if (J.san.length !== J.js.length || J.sanF !== J.js.at(-1)) { J.san = J.js.map(m => { const s = p.escribir(m); p.hacer(m); return s; }); J.sanF = J.js.at(-1); }
  const v = J.ver ?? J.js.length, neg = new A.Posicion(J.fen).turno ? 1 : 0; let h = ''; if (neg && J.js.length) h += '<span>1.</span><span>…</span>';
  J.san.forEach((s, i) => { const k = i + neg; if (k % 2 === 0) h += `<span>${k / 2 + 1}.</span>`; const r = J.rep?.[i]; h += `<button class="${v === i + 1 ? 'aca' : ''}" ${on(() => verEn(i + 1))}><span>${s}${enSan(s)}</span>${r ? `<em class="c${r.c}" title="${CLAS[r.c]}">${MARCA[r.c]}</em>` : ''}</button>`; }); return h ? `<div class="jugadas ${['bot', 'linea', 'dos'].includes(J.modo) && !J.rep && !J.guardada ? 'corta' : ''}">${h}</div>` : '';
}
const CLASE = ['Best move', 'Good', 'Inaccuracy', 'Mistake', 'Blunder', 'Book move'], TXTE = { mate: 'Checkmate', ahogado: 'Draw by stalemate', material: 'Draw by insufficient material', cincuenta: 'Draw by the 50-move rule', repeticion: 'Draw by repetition', tiempo: 'Out of time', rendir: 'Resignation', colina: 'The king reached the hill', jaques: 'Third check', corona: 'A pawn was promoted' };
const CLAS = ['Mejor jugada', 'Buena', 'Imprecisa', 'Error', 'Error grave', 'De apertura'];
function panelJuego() {
  if (J.modo === 'linea') return panelPartidaL();
  if (J.modo === 'mini') return panelMini(); if (J.modo === 'corrige') return panelCorrige(); if (J.modo === 'clave') return panelClave(); if (J.modo === 'como') return panelComo(); if (J.modo === 'epica') return panelEpica(); if (J.modo === 'epijug') return panelEpijug(); if (J.modo === 'leccion') return panelLeccion(); if (J.modo === 'desafio') return panelDesafio(); if (J.modo === 'coord') return panelCoord();
  const ab = J.modo === 'dos' ? 0 : J.yo; let c = '';
  if (J.fin) { const [a, b] = J.fin.tipo === 'pegada' ? ['Partida pegada', `${Math.ceil(J.js.length / 2)} jugadas`] : textoFinal(); c = J.guardada && J.rep ? '' : `<div class="caja ${J.fin.gana === undefined ? '' : J.modo === 'dos' || J.fin.gana === J.yo ? 'bien' : 'ojo'}"><b class="g">${a}</b>${b}${en(TXTE[J.fin.tipo])}${J.pe ? `<div class="delo">Tu ELO: <b>${D.elo.v}</b> <span>${J.dElo >= 0 ? '+' : ''}${J.dElo}</span></div>` : ''}<div class="fila">${J.guardada ? '' : `<button class="b ${puedeClave() ? '' : 'f'}" ${on(() => J.jefe != null ? pelear(J.jefe, J.facil) : nueva({ modo: J.modo, medida: J.medida, gm: J.gm, jefe: J.jefe, mini: J.mini, elo: J.medida ? D.aj.l : J.elo, pe: J.pe, variante: J.variante, yo: J.modo === 'bot' && J.jefe == null && !J.mini && !D.op.nino ? J.yo ^ 8 : 0, reloj: J.reloj, gira: J.gira }))}>${J.jefe != null || J.mini ? 'Otra vez' : 'Revancha'}</button>${puedeClave() ? `<button class="b f" ${on(jugadaClave)} ${J.busca ? 'disabled' : ''}>${J.busca ? 'Buscando…' : 'Ver la jugada clave'}</button>` : ''}${J.jefe != null && J.fin.gana !== J.yo ? `<button class="b" ${on(() => pelear(J.jefe, true))}>Pedir una ventaja</button>` : ''}${av !== null ? `<button class="b" ${on(() => ir('reino'))}>Volver al reino</button>` : ''}`}${J.js.length > 1 && !J.rep ? `<button class="b" ${on(repasar)}>${J.repN ? `Analizando ${J.repN} de ${J.js.length}…` : 'Analizar la partida'}</button>` : ''}</div></div>`; if (J.rep) c += resumen(); }
  else if (J.viva) c = `<div class="caja"><b class="g">${J.rep ? 'La partida te espera' : 'Analizando…'}</b>${J.rep ? 'Mirá lo que quieras y después seguí desde donde estabas.' : `Jugada ${J.repN || 1} de ${J.js.length}`}<div class="fila"><button class="b f" ${on(reanudar)}>Seguir jugando</button></div></div>` + (J.rep ? resumen() : '');
  else if (J.pausa) c = `<div class="caja ojo"><b class="g">Un momento</b>${estrella(J.pausa.t)}<div class="fila"><button class="b f" ${on(atras)}>Volver atrás</button><button class="b" ${on(() => { const m = J.pausa.m; J.pausa = null; J.rl?.andar(); aplicar(m); })}>Dejarla igual</button></div></div>`;
  else if (J.msg) c = `<div class="caja">${estrella(J.msg)}</div>`;
  const v = J.ver ?? J.js.length; if (v && !J.pausa && !J.rep) { const [a, b] = frase(A.armar(J.fen, J.js.slice(0, v - 1)), J.js[v - 1]); c += `<div class="ultj"><b>${a}</b>${en(b)}</div>`; }
  return [`${J.guardada ? volver(() => ir('partidas'), 'Mis partidas') : ''}${J.rep ? `<h2 style="margin-bottom:8px">Análisis${en('Game analysis')}</h2>` : ''}${J.rep ? '' : jugador(ab ^ 8, ['bot', 'dos'].includes(J.modo))}${c}${anotacion()}${J.rep ? '' : jugador(ab)}${cajaSug()}${ayudasPartida()}`,
    `<button class="b" ${on(() => verEn(v - 1))} ${v ? '' : 'disabled'} aria-label="Jugada anterior">◀</button><button class="b" ${on(() => verEn(v + 1))} ${v < J.js.length ? '' : 'disabled'} aria-label="Jugada siguiente">▶</button>${J.pe || J.fin || J.viva || J.pausa ? '' : `<button class="b" ${on(analizarAhora)} ${J.js.length > 1 ? '' : 'disabled'}>Analizar</button>`}${J.pe || J.guardada || J.viva ? '' : `<button class="b" ${on(deshacer)} ${J.js.length ? '' : 'disabled'}>Deshacer</button>`}${J.viva || J.fin || J.pe ? '' : `<button class="b" ${on(pista)}>Pista</button>`}<button class="b" ${on(() => { if (J.fin || !J.js.length) ir(av !== null ? 'reino' : 'menu'); else salir(); })}>Salir</button>`];
}
function salir() { const M = $('modal'); M.innerHTML = `<div style="max-width:330px"><h3 style="margin:0 0 8px">¿Dejamos acá?</h3><p class="sub" style="margin-bottom:14px">La partida queda guardada para seguirla después.${J.pe ? ' Es por ELO: abandonar cuenta como perdida.' : ''}</p><div class="fila" style="justify-content:center"><button class="b f" ${on(() => { M.hidden = true; ir('menu'); })}>Guardar y salir</button><button class="b" style="padding:8px 14px" ${on(() => { M.hidden = true; J.fin = { tipo: 'rendir', gana: J.modo === 'bot' ? J.yo ^ 8 : J.pos.turno ^ 8 }; J.pausa = null; E.poner(J.pos.t); limpiarAyuda(); terminar(); })}>Abandonar</button><button class="b" style="padding:8px 14px" ${on(() => { M.hidden = true; })}>Seguir jugando</button></div></div>`; M.hidden = false; M.querySelector('button').focus(); }
// Análisis: el motor revisa cada jugada, la clasifica y dice por qué
const prob = v => 1 / (1 + 10 ** (-Math.max(-1500, Math.min(1500, v)) / 400));
const FALLA = { matePerm: ['Dejaste que te den mate', 'm1', 'Practicá mates'], matePerd: ['Se te pasó un mate', 'm1', 'Practicá mates'], regala: ['Dejaste piezas para que las coman', 'tac', 'Practicá tácticas'], noCome: ['No viste algo para comer', 'tac', 'Practicá tácticas'], pos: ['Jugadas que empeoran la posición', '', ''] };
function porQue(p, mio, top) { // p: posición antes de la jugada
  const co = m => `${PIEZA[A.comida(m) & 7]} en ${A.nombre(A.a(m))}`;
  if (mio.v < -A.MATE + 200 && top.v > -A.MATE + 200) return ['matePerm', 'Permite jaque mate.']; if (top.v > A.MATE - 200 && mio.v < A.MATE - 200) return ['matePerd', 'Se perdió un jaque mate.'];
  if (mio.r && A.comida(mio.r)) return ['regala', `Deja que coman ${co(mio.r)}.`]; if (A.comida(top.m)) return ['noCome', `Se perdió comer ${co(top.m)}.`]; return ['pos', 'Empeora la posición.'];
}
function analizarAhora() { // en medio de la partida: pausa, analiza y se puede seguir
  J.viva = true; J.pausaR = J.rl?.anda; J.rl?.parar(); turnoId++; ocupado = false; J.ocupBot = J.modo === 'bot' && J.pos.turno !== J.yo; sel = -1; limpiarAyuda(); $('cuerpo').scrollTop = 0; repasar();
}
function reanudar() { J.viva = false; J.rep = null; J.repN = 0; J.ver = null; limpiarAyuda(); E.poner(J.pos.t); guardarPartida(); $('cuerpo').scrollTop = 0; dibujar(); seguir(); }
async function repasar() {
  if (J.repN) return; const j = J, R = [], p = A.armar(j.fen);
  for (let i = 0; i < j.js.length; i++) {
    j.repN = i + 1; if (J === j) dibujar(); const L = await motor('analizar', j.fen, j.js.slice(0, i), 3); if (J !== j || !(j.fin || j.viva)) { j.repN = 0; return; }
    let y = L.find(x => x.m === j.js[i]), t = L[0], d = y && t ? Math.max(0, prob(t.v) - prob(y.v)) : 0, lib = j.fen === A.INICIAL && SIG.get(clave(p))?.has(j.js[i]);
    if (d >= .06 && !(lib && d < .12)) { const q = await motor('verificar', j.fen, j.js.slice(0, i), j.js[i]); if (J !== j) { j.repN = 0; return; } y = { m: j.js[i], v: q.v, r: q.r }; t = { m: q.mejor, v: q.top }; d = Math.max(0, prob(q.top) - prob(q.v)); }
    const c = lib && d < .12 ? 5 : t?.m === j.js[i] || d < .005 ? 0 : d < .06 ? 1 : d < .12 ? 2 : d < .24 ? 3 : 4, w = c > 1 && c < 5 && y && t ? porQue(p, y, t) : 0;
    R.push({ p: +d.toFixed(3), mejor: t?.m, c, v: y ? y.v * (p.turno ? -1 : 1) : 0, ...(w ? { k: w[0], t: w[1] } : {}) }); p.hacer(j.js[i]);
  }
  j.repN = 0; j.rep = R; if (j.h) { j.h.rep = R; guardar(); } dibujar();
}
const deLado = (h, l) => { const l0 = new A.Posicion(h.fen).turno >> 3; return h.rep.map((x, i) => ({ ...x, i })).filter(x => (x.i + l0) % 2 === l); };
const precision = (h, l) => { const L = deLado(h, l); return L.length ? Math.round(100 * L.reduce((s, x) => s + Math.exp(-3.2 * x.p), 0) / L.length) : 0; };
function abrirPartida(h) { J = { ...h, h, js: [...h.js], ver: null, msg: '', guardada: true }; empezarMesa(); pant = 'juego'; $('cuerpo').scrollTop = 0; dibujar(); if (!h.rep) repasar(); }
function resumen() {
  const mio = J.yo >> 3, dos = J.modo === 'dos', nom = l => dos ? (l ? 'Negras' : 'Blancas') : l === mio ? estrella(yoSoy()) : rival(J).n, n = J.js.length, i = (J.ver ?? n) - 1, q = J.rep[i], lados = [mio, 1 - mio], L = lados.map(l => deLado(J, l));
  // ventaja de blancas a lo largo de la partida
  const W = 326, H = 96, X = k => k * W / n, Y = v => H - H * prob(v), P = [0, ...J.rep.map(x => x.v)], linea = P.map((v, k) => `${X(k).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const g = `<h3>Quién iba ganando</h3><svg id="graf" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Ventaja a lo largo de la partida. Arriba van ganando las blancas, abajo las negras." style="display:block;border-radius:10px;background:#3b2a22;cursor:pointer" ${on((b, e) => { const c = b.getBoundingClientRect(); verEn(Math.round((e.clientX - c.left) / c.width * n)); })}><polygon points="0,${H} ${linea} ${W},${H}" fill="#fffaf0"/><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#a08c74" stroke-width="1" stroke-dasharray="3 4"/>${J.rep.map((x, k) => x.c === 4 || x.c === 3 ? `<circle cx="${X(k + 1)}" cy="${Y(x.v)}" r="4.5" fill="${x.c === 4 ? '#d9431f' : '#e09a1a'}" stroke="#fffaf0" stroke-width="1.5"/>` : '').join('')}<line x1="${X(i + 1)}" x2="${X(i + 1)}" y1="0" y2="${H}" stroke="#d9431f" stroke-width="2"/></svg><p class="chico" style="margin-top:5px">Más claro, mejor para blancas. Los puntos son errores. Tocá el gráfico para ir a ese momento.</p>`;
  const tabla = `<table class="an"><thead><tr><th></th>${lados.map(l => `<th>${nom(l)}</th>`).join('')}</tr></thead><tbody><tr><td>Precisión${en('Accuracy')}</td>${lados.map(l => `<td><b>${precision(J, l)}%</b></td>`).join('')}</tr>${[5, 0, 1, 2, 3, 4].map(c => `<tr><td><em class="c${c}">${MARCA[c] || '·'}</em> ${CLAS[c]}${en(CLASE[c])}</td>${L.map(x => `<td>${x.filter(y => y.c === c).length}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  let det = '';
  if (q) { const p = A.armar(J.fen, J.js.slice(0, i)); det = `<div class="caja det ${q.c > 2 && q.c < 5 ? 'ojo' : q.c === 0 ? 'bien' : ''}"><b class="g">${J.san?.[i] || p.escribir(J.js[i])}: ${CLAS[q.c].toLowerCase()}</b>${q.t || ''}${q.c >= 2 && q.c < 5 ? ` Mejor era <b>${par(p.escribir(q.mejor))}</b>, la flecha verde.` : ''}</div>`; }
  const clavesM = J.rep.map((x, k) => ({ ...x, k })).filter(x => x.c === 3 || x.c === 4).sort((a, b) => b.p - a.p).slice(0, 6).sort((a, b) => a.k - b.k), l0 = new A.Posicion(J.fen).turno >> 3;
  const claves = clavesM.length ? `<h3>Momentos clave</h3>${clavesM.map(x => `<button class="ap" ${on(() => { verEn(x.k + 1); $('cuerpo').scrollTop = 0; })}><b>${numero(x.k + l0)} ${J.san[x.k]}</b><span>${nom((x.k + l0) % 2)}: ${x.t || CLAS[x.c]}</span></button>`).join('')}` : '<div class="caja bien">No hubo errores importantes. ¡Partidaza!</div>';
  const mal = (dos ? [] : L[0]).filter(x => x.c > 1 && x.c < 5), cta = {}; mal.forEach(x => cta[x.k] = (cta[x.k] || 0) + 1); const pe = Object.entries(cta).sort((a, b) => b[1] - a[1])[0], F2 = pe && FALLA[pe[0]], graves = L[0].filter(x => x.c === 3 || x.c === 4);
  const cons = pe && !J.viva ? `<h3>Para mejorar</h3><p>${F2[0]}: ${pe[1]} ${pe[1] > 1 ? 'veces' : 'vez'} en esta partida.</p><div class="fila" style="margin-top:10px">${graves.length ? `<button class="b f" ${on(() => corregir(J.h || J, graves.map(x => x.i)))}>Corregir mis errores (${graves.length})</button>` : ''}${F2[1] ? `<button class="b" ${on(() => { const k = F2[1]; cerrarJuego(); serie(k); })}>${F2[2]}</button>` : ''}</div>` : '';
  return `${det}${g}${tabla}${claves}${cons}<h3>Todas las jugadas</h3>`;
}
const MARCA = ['★', '', '?!', '?', '??', '◆'];
// Volver a las posiciones donde te equivocaste y encontrar algo mejor
function corregir(h, L, c = 0) { const i = L[c]; J = { modo: 'corrige', h, L, c, i, fen: h.fen, js: h.js.slice(0, i), yo: h.yo, fin: null, ver: null, msg: '' }; empezarMesa(); extra = [[A.de(h.js[i]), 'mal'], [A.a(h.js[i]), 'mal']]; pintar(); J.an = motor('analizar', J.fen, [...J.js], 3); pant = 'juego'; $('cuerpo').scrollTop = 0; dibujar(); }
function panelCorrige() {
  const q = J.h.rep[J.i], p = A.armar(J.h.fen, J.h.js.slice(0, J.i)), sig = J.c + 1 < J.L.length, fuera = () => { const h = J.h; abrirPartida(h); };
  return [`${volver(fuera, 'Análisis')}<h2>Corregí tu error</h2><p class="chico" style="margin-top:4px">${J.c + 1} de ${J.L.length}</p><p style="font-size:18px;margin:12px 0">Acá jugaste <b>${par(p.escribir(J.h.js[J.i]))}</b>, marcada en rojo. ${q.t || ''} Encontrá algo mejor.</p>${J.listo ? `<div class="caja bien"><b class="g">¡Mucho mejor!</b>${J.msg}<div class="fila"><button class="b f" ${on(() => sig ? corregir(J.h, J.L, J.c + 1) : fuera())}>${sig ? 'Siguiente' : 'Volver al análisis'}</button></div></div>` : J.msg ? `<div class="caja ojo">${J.msg}</div>` : ''}`,
    `<button class="b" ${on(() => { if (!J.listo && !ocupado) { extra = [[A.de(q.mejor), 'suger']]; J.msg = 'Es con la pieza marcada.'; pintar(); dibujar(); } })}>Pista</button><button class="b" ${on(() => { if (!J.listo && !ocupado) E.flechas([[A.de(q.mejor), A.a(q.mejor), '#3f9a58', .95]]); })}>Ver la mejor</button>${sig ? `<button class="b" ${on(() => corregir(J.h, J.L, J.c + 1))}>Saltar</button>` : ''}`];
}
async function moverCorrige(m) {
  const id = turnoId, p = J.pos, s = p.escribir(m); sel = -1; limpiarAyuda(); p.hacer(m); J.js.push(m); E.poner(p.t); ocupado = true; pintar(); const R = await J.an; if (id !== turnoId) return;
  const y = R.find(x => x.m === m), t = R[0], ok = m === J.h.rep[J.i].mejor || y && prob(t.v) - prob(y.v) < .07;
  if (ok) { J.listo = true; J.msg = m === J.h.rep[J.i].mejor ? `${par(s)} es la mejor jugada.` : `${par(s)} también es buena.`; extra = [[A.a(m), 'bien']]; bienS(); pintar(); return dibujar(); }
  malS(); extra = [[A.a(m), 'mal']]; J.msg = 'Todavía hay algo mejor. Probá otra.'; pintar(); dibujar(); setTimeout(() => { if (id !== turnoId) return; p.deshacer(); J.js.pop(); ocupado = false; extra = []; E.poner(p.t); pintar(); }, 950);
}
// Repaso con el rey: después de perder, una sola jugada para pensar de nuevo y seguir desde ahí
const puedeClave = () => D.op.comp && J.modo === 'bot' && !J.guardada && !J.rep && !J.pe && J.fin && J.fin.gana === (J.yo ^ 8) && J.js.length > 5;
async function jugadaClave() {
  if (J.busca) return; const j = J; j.busca = true; habla('Dejame pensar. Voy a buscar la jugada más importante.'); dibujar(); let b = null;
  for (let i = j.yo === (new A.Posicion(j.fen).turno) ? 0 : 1; i < j.js.length; i += 2) {
    const L = await motor('analizar', j.fen, j.js.slice(0, i), 3); if (J !== j) return; const y = L.find(x => x.m === j.js[i]), t = L[0]; if (!y || !t) continue;
    const d = (prob(t.v) - prob(y.v)) * (prob(t.v) < .12 ? .4 : 1); if (d > .07 && (!b || d > b.d)) b = { d, i, L, y, t };
  }
  j.busca = false; if (!b) { habla('Jugaste muy parejo: no hubo ningún error grande. ¿Probamos otra vez?', 'feliz'); return dibujar(); }
  const p = A.armar(j.fen, j.js.slice(0, b.i)), k = porQue(p, b.y, b.t)[0], x = k === 'regala' ? PIEZA[A.comida(b.y.r) & 7] : k === 'noCome' ? PIEZA[A.comida(b.t.m) & 7] : '';
  const t = { matePerm: 'Acá el rival preparaba un jaque mate. ¿Cómo te defendés?', matePerd: '¡Acá tenías un jaque mate! ¿Lo encontrás?', regala: `Después de esto perdiste ${x}. ¿Qué jugarías ahora?`, noCome: `Acá podías comer ${x}. ¿Cómo?`, pos: 'Acá había una jugada mucho mejor. ¿La encontrás?' }[k];
  J = { modo: 'clave', h: j, t, b, fen: j.fen, js: j.js.slice(0, b.i), yo: j.yo, variante: j.variante, jefe: j.jefe, elo: j.elo, fin: null, ver: null, msg: '', mal: 0 }; empezarMesa(); extra = [[A.de(j.js[b.i]), 'mal'], [A.a(j.js[b.i]), 'mal']]; pintar(); $('cuerpo').scrollTop = 0; dibujar(); habla(t);
}
function panelClave() {
  const h = J.h, p = A.armar(J.fen, h.js.slice(0, J.b.i)), sal = () => ir(av !== null ? 'reino' : 'menu');
  const seguirAca = () => nueva({ modo: 'bot', gm: h.gm, jefe: h.jefe, facil: h.facil, medida: h.medida, mini: h.mini, ayuda: true, contado: h.contado && h.jefe == null, elo: h.elo, variante: h.variante, yo: h.yo, fen: h.fen, js: [...J.js], reloj: 'no' });
  return [`${volver(sal, av !== null ? REINOS[av].n : 'Menú')}<h2>La jugada clave</h2><p style="font-size:18px;margin:12px 0">${J.t}</p><p class="chico">En rojo, lo que jugaste: ${par(p.escribir(h.js[J.b.i]))}.</p>${J.listo ? `<div class="caja bien"><b class="g">¡Eso es!</b>Ahora la partida puede ser otra.<div class="fila"><button class="b f" ${on(seguirAca)}>Seguir desde acá</button><button class="b" ${on(() => h.jefe != null ? pelear(h.jefe, h.facil) : sal())}>${h.jefe != null ? 'Empezar de nuevo' : 'Terminar'}</button></div></div>` : J.msg ? `<div class="caja ojo">${J.msg}</div>` : ''}`,
    `<button class="b" ${on(() => { if (!J.listo && !ocupado) { extra = [[A.de(J.b.t.m), 'suger']]; J.msg = 'Es con la pieza marcada.'; habla(J.msg); pintar(); dibujar(); } })}>Pista</button><button class="b" ${on(sal)}>Salir</button>`];
}
function moverClave(m) {
  const p = J.pos, id = turnoId, y = J.b.L.find(x => x.m === m), t = J.b.t; sel = -1; limpiarAyuda(); p.hacer(m); J.js.push(m); E.poner(p.t); ocupado = true;
  if (m === t.m || y && prob(t.v) - prob(y.v) < .06) { J.listo = true; J.msg = ''; extra = [[A.a(m), 'bien']]; bienS(); habla('¡Esa era! ¿Seguimos la partida desde acá?', 'feliz'); pintar(); return dibujar(); }
  J.mal++; malS(); extra = [[A.a(m), 'mal']]; J.msg = J.mal > 1 ? 'Mirá la flecha y probá esa jugada.' : 'Todavía hay algo mejor. Probá otra.'; habla(J.msg, 'triste'); pintar(); dibujar();
  setTimeout(() => { if (id !== turnoId) return; p.deshacer(); J.js.pop(); ocupado = false; extra = []; E.poner(p.t); pintar(); if (J.mal > 1) E.flechas([[A.de(t.m), A.a(t.m), '#3f9a58', .95]]); }, 950);
}
function leerTexto(t) { // PGN o lista de jugadas, en español o inglés
  t = t.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' '); while (/\([^()]*\)/.test(t)) t = t.replace(/\([^()]*\)/g, ' ');
  const X = t.replace(/\d+\.+/g, ' ').replace(/\$\d+/g, ' ').split(/\s+/).filter(x => x && !/^(1-0|0-1|1\/2-1\/2|\*|…|\.+)$/.test(x)).map(x => x.replace(/[+#!?]/g, '').replace(/^0-0-0$/, 'O-O-O').replace(/^0-0$/, 'O-O').replace(/=?([CATDNBRQ])$/, '=$1')); if (!X.length) return { error: 'Pegá primero las jugadas.' };
  // R es torre en inglés y rey en español: si aparece C, A, T o D, es español
  const esp = X.some(x => /^[CATD]/.test(x) || /=[CATD]$/.test(x)), p = new A.Posicion(), js = [];
  for (const x of X) { const m = p.legales().find(m => { const s = p.escribir(m).replace(/[+#]/g, ''), z = esp ? s : ing(s), k = z.replace('x', ''); return z === x || k === x.replace('x', ''); }); if (!m) return { error: `No entendí la jugada ${Math.floor(js.length / 2) + 1}${js.length % 2 ? '…' : '.'} ${x}. Revisala y probá de nuevo.` }; p.hacer(m); js.push(m); }
  return { js };
}

// ---------- Cómo se juega cada tipo de partida ----------
function comoSe(v, paso, de) {
  const q = COMO[v][paso]; J = { modo: 'como', v, paso, de, yo: 0, fen: q.f + ' 0 1', js: [], fin: null, ver: null, msg: '', variante: v === 'colina' ? v : 'clasico' }; empezarMesa(); if (q.c) extra = q.c.map(s => [A.casilla(s), 'suger']); pintar(); if (q.fl) E.flechas(q.fl.map(([a, b, c]) => [A.casilla(a), A.casilla(b), c || '#3f9a58', .9])); pant = 'juego'; $('cuerpo').scrollTop = 0; dibujar(); habla(q.t);
  const id = turnoId; (q.j || []).forEach((x, i) => setTimeout(() => { if (id !== turnoId) return; const m = J.pos.legales().find(m => A.nombre(A.de(m)) + A.nombre(A.a(m)) === x); if (!m) return; extra = q.c ? extra : []; J.pos.hacer(m); J.js.push(m); E.poner(J.pos.t); toc(230, .4); pintar(); }, 1500 + i * 1500));
}
function panelComo() {
  const L = COMO[J.v], V = VARIANTES.find(x => x.id === J.v), ult = J.paso === L.length - 1, de = J.de, sal = () => { cerrarJuego(); ir(de); };
  return [`${volver(sal, de === 'seccion' ? 'Tipos de partida' : 'Volver')}<h2>${V.n}${en(V.en)}</h2><p class="chico" style="margin-top:4px">Paso ${J.paso + 1} de ${L.length}</p><p style="font-size:19px;margin:12px 0">${L[J.paso].t}</p>${L[J.paso].j ? `<button class="b" ${on(() => comoSe(J.v, J.paso, de))}>Ver de nuevo</button>` : ''}${ult ? `<div class="caja bien"><b class="g">Ya sabés jugarla</b><div class="fila"><button class="b f" ${on(() => { const v = J.v; cerrarJuego(); nueva({ modo: 'bot', elo: D.ult.elo, variante: v, yo: 0, reloj: 'no' }); })}>Probarla ahora</button></div></div>` : ''}`,
    `<button class="b" ${J.paso ? '' : 'disabled'} ${on(() => comoSe(J.v, J.paso - 1, de))}>Atrás</button><button class="b ${ult ? '' : 'f'}" ${on(() => ult ? sal() : comoSe(J.v, J.paso + 1, de))}>${ult ? 'Terminar' : 'Siguiente'}</button>`];
}

// ---------- Lecciones ----------
function leccion(i, paso = 0) { const L = LECCIONES[i], q = L.pasos[paso]; J = { modo: 'leccion', i, paso, yo: q.f.includes(' b ') ? 8 : 0, cuenta: 0, falta: 2, fen: q.f.includes(' ') ? q.f + ' 0 1' : q.f + ' w - - 0 1', js: [], fin: null, ver: null, est: (q.e || []).map(A.casilla), msg: '' }; empezarMesa(); E.estrellas(J.est); if (Array.isArray(q.m) === false && q.m === 'coronar') extra = []; if (q.c) { extra = q.c.map(s => [A.casilla(s), 'suger']); pintar(); } pant = 'juego'; dibujar(); habla(q.t); }
// Preguntas de sí o no sobre una posición
function contesta(b) { const q = LECCIONES[J.i].pasos[J.paso], bien = !!q.si === b; if (J.listo) return; if (q.fl?.length) E.flechas(q.fl.map(([a, c]) => [A.casilla(a), A.casilla(c), '#d9431f', .9])); if (bien) { ganoPaso(); J.porque = q.x; } else { malS(); J.msg = 'Pensalo de nuevo. ' + q.x; } habla(q.x, bien ? 'feliz' : 'triste'); dibujar(); }
let sigL = -1;
function panelLeccion() {
  if (J.linea) return panelMemoria();
  const L = LECCIONES[J.i], q = L.pasos[J.paso], ult = J.paso === L.pasos.length - 1;
  return [`${volver(() => { if (av !== null) return ir('reino'); secc = SECCIONES.find(x => x[5].includes(L.g))?.[0] || 'pasos'; ir('seccion'); }, av !== null ? REINOS[av].n : 'Lecciones')}<h2>${L.n}${en(L.en)}</h2>${L.pasos.length > 1 ? `<p class="chico" style="margin-top:4px">Paso ${J.paso + 1} de ${L.pasos.length}</p>` : ''}<p style="font-size:18px;margin:12px 0">${q.t}</p>${q.m === 'sino' && !J.listo ? `<div class="sino"><button class="b" ${on(() => contesta(true))}>Sí</button><button class="b" ${on(() => contesta(false))}>No</button></div>` : ''}${q.r ? `<div class="regla"><b>${q.r[0]}</b><ul>${q.r[1].map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}${q.max && !J.listo ? `<p class="chico">Jugada ${J.cuenta} de ${q.max}</p>` : ''}${J.listo ? `<div class="caja bien"><b class="g">${ult ? '¡Lección aprendida!' : '¡Muy bien!'}</b>${J.porque || ''}<div class="fila">${ult ? av !== null ? `<button class="b f" ${on(() => ir('reino'))}>Seguir la aventura</button>` : (LECCIONES[sigL = LECCIONES.findIndex((l, i) => i > J.i && SECCIONES.find(x => x[5].includes(L.g))?.[5].includes(l.g))] ? `<button class="b f" ${on(() => leccion(sigL))}>Sigue: ${LECCIONES[sigL].n}</button>` : `<button class="b f" ${on(() => ir('elegir'))}>Jugar una partida</button>`) : `<button class="b f" ${on(() => leccion(J.i, J.paso + 1))}>Siguiente</button>`}</div></div>` : J.msg ? `<div class="caja ojo">${J.msg}</div>` : ''}`,
    `<button class="b" ${on(() => leccion(J.i, J.paso))}>Empezar de nuevo</button><button class="b" ${on(() => ir(av !== null ? 'reino' : 'menu'))}>${av !== null ? 'Salir' : 'Menú'}</button>`];
}
// Lecciones contra el bot: dar mate, coronar o resistir
async function finalBot(m, q) {
  const p = J.pos, id = turnoId; sel = -1; p.hacer(m); J.js.push(m); J.cuenta++; E.poner(p.t); ocupado = true; J.msg = ''; pintar(); dibujar();
  const mal = t => { malS(); J.msg = t; habla(t, 'triste'); J.perdio = true; dibujar(); }; let f = p.final();
  if (f) return q.m === 'tablas' ? (f.tipo === 'mate' ? 0 : ganoPaso()) : f.tipo === 'mate' ? ganoPaso() : mal(f.tipo === 'ahogado' ? 'Quedó ahogado: es empate. Dejale siempre una casilla o dale jaque.' : 'Quedó en tablas. Probá de nuevo.');
  const r = await motor('bot', J.fen, [...J.js], 1700); await espera(350); if (id !== turnoId) return; p.hacer(r); J.js.push(r); E.poner(p.t); f = p.final(); pintar();
  const d = lista(p).some(s => (p.t[s] & 15) === (5 | J.yo));
  if (q.m === 'coronarbot' && d) return ganoPaso(); if (f?.tipo === 'mate') return mal('Te dieron mate. Probá de nuevo.'); if (q.m === 'tablas') { if (f || J.cuenta >= q.max) return ganoPaso(); if (lista(p).some(s => (p.t[s] & 15) === (5 | (J.yo ^ 8)))) return mal('El peón coronó. Quedate siempre delante de él.'); }
  else if (f) return mal('Quedó en tablas: perdiste la pieza que daba el mate. Probá de nuevo.'); else if (q.m === 'coronarbot' && !lista(p).some(s => (p.t[s] & 15) === (1 | J.yo))) return mal('Se comieron tu peón. Probá de nuevo.');
  if (J.cuenta >= q.max) return mal(`Pasaron ${q.max} jugadas. Probá de nuevo con un plan más corto.`); ocupado = false; dibujar();
}
function ganoPaso() { habla(unaDe(BIEN), 'feliz'); J.listo = true; ocupado = true; setTimeout(bienS, 250); if (J.paso === LECCIONES[J.i].pasos.length - 1) { D.lec[J.i] = 1; guardar(); setTimeout(E.festejar, 350); } di('Muy bien'); pintar(); dibujar(); }
// Repetir una apertura de memoria
function memoria(i) { const [n, s] = APERTURAS[i], L = [...LIB.values()].find(x => x.n === n && x.L.length === s.split(' ').length).L; J = { modo: 'leccion', linea: L, ap: i, yo: L.length % 2 ? 0 : 8, fen: A.INICIAL, js: [], fin: null, ver: null, est: [], msg: '', fallos: 0 }; empezarMesa(); pant = 'juego'; dibujar(); if (J.yo) respLinea(); }
async function respLinea() { const id = turnoId; ocupado = true; await espera(650); if (id !== turnoId) return; const m = J.linea[J.js.length]; J.pos.hacer(m); J.js.push(m); E.poner(J.pos.t); ocupado = false; pintar(); dibujar(); }
function moverLinea(m) {
  const p = J.pos, id = turnoId; sel = -1; limpiarAyuda(); const ok = m === J.linea[J.js.length]; p.hacer(m); J.js.push(m); E.poner(p.t); J.msg = ''; pintar();
  if (!ok) { J.fallos++; ocupado = true; malS(); J.msg = 'En esta apertura se juega otra cosa.'; dibujar(); return setTimeout(() => { if (id !== turnoId) return; p.deshacer(); J.js.pop(); ocupado = false; E.poner(p.t); const s = J.linea[J.js.length]; if (J.fallos > 1) E.flechas([[A.de(s), A.a(s)]]); pintar(); }, 850); }
  if (J.js.length === J.linea.length) { J.listo = true; ocupado = true; bienS(); if (!J.fallos) { D.lin[APERTURAS[J.ap][0]] = 1; guardar(); E.festejar(); } return dibujar(); } dibujar(); respLinea();
}
function panelMemoria() { const a = APERTURAS[J.ap]; return [`${volver(() => { secc = 'aperturas'; ir('seccion'); }, 'Aperturas')}<h2>${a[0]}${en(AP_EN[a[0]])}</h2><p class="sub" style="margin:8px 0">${a[2]}</p><p style="font-size:18px">Jugás con ${J.yo ? 'negras' : 'blancas'}. Hacé la línea de memoria.</p>${J.listo ? `<div class="caja bien"><b class="g">${J.fallos ? 'Línea completa' : '¡De memoria!'}</b>${J.fallos ? 'Repetila sin errores para marcarla.' : 'Quedó marcada como aprendida.'}<div class="fila"><button class="b f" ${on(() => { const js = [...J.js], yo = J.yo; nueva({ modo: 'bot', elo: D.ult.elo, variante: 'clasico', yo, js, reloj: 'no' }); })}>Seguir contra ${RIVALES[nivelDe(D.ult.elo)].n}</button></div></div>` : J.msg ? `<div class="caja ojo">${J.msg}</div>` : ''}${anotacion().replaceAll('data-a', 'disabled data-a')}`, `<button class="b" ${on(() => { if (ocupado || J.listo) return; J.fallos++; const s = J.linea[J.js.length]; E.flechas([[A.de(s), A.a(s)]]); })}>Mostrar jugada</button><button class="b" ${on(() => memoria(J.ap))}>De nuevo</button>`]; }
function moverLeccion(m) {
  if (J.linea) return moverLinea(m);
  const q = LECCIONES[J.i].pasos[J.paso], p = J.pos; if (['ganar', 'coronarbot', 'tablas'].includes(q.m)) return finalBot(m, q);
  if (q.m === 'mate2' && J.falta === 2 && p.hacer(m)) { const si = A.defensaCae(p, 1) && p.legales().length; p.deshacer(); if (si) { const id = turnoId; J.falta = 1; sel = -1; p.hacer(m); E.poner(p.t); ocupado = true; J.msg = ''; pintar(); dibujar(); return setTimeout(() => { if (id !== turnoId) return; p.hacer(p.legales()[0]); E.poner(p.t); ocupado = false; pintar(); dibujar(); }, 700); } }
 sel = -1; p.hacer(m); let ok = false, libre = false; const h = A.a(m), mk = A.marcas(m);
  if (q.m === 'estrellas') { if (J.est.includes(h)) { J.est = J.est.filter(s => s !== h); E.estrellas(J.est); nota(988, .3, .14); } ok = !J.est.length; libre = true; }
  else if (q.m === 'comer') { ok = !lista(p).some(s => p.t[s] & 8); libre = true; } else if (q.m === 'coronar') { ok = !!A.corona(m); libre = true; }
  else if (q.m === 'jaque') ok = p.jaque(); else if (q.m === 'mate') ok = p.jaque() && !p.legales().length; else if (q.m === 'legal') ok = true; else if (q.m === 'salvar') ok = !A.mateEn(p, 1); else if (q.m === 'mate2') ok = p.jaque() && !p.legales().length; else if (q.m === 'enroque') ok = !!(mk & A.ENROQUE); else if (q.m === 'paso') ok = !!(mk & A.PASO); else ok = q.m.includes(A.nombre(h)) || q.m.includes(A.nombre(A.de(m)) + A.nombre(h));
  E.poner(p.t); if (libre) p.pasar(); pintar();
  if (ok) { habla(unaDe(BIEN), 'feliz'); J.listo = true; ocupado = true; setTimeout(bienS, 300); if (J.paso === LECCIONES[J.i].pasos.length - 1) { D.lec[J.i] = 1; guardar(); setTimeout(E.festejar, 350); } di('Muy bien'); dibujar(); }
  else if (libre) { if (!p.legales().length) { J.msg = 'Te quedaste sin jugadas. Empezá de nuevo.'; dibujar(); } }
  else { const ah = !p.jaque() && !p.legales().length && String(q.m).startsWith('mate'); ocupado = true; const id = turnoId; malS(); J.msg = ah ? 'Eso es ahogado: no está en jaque y no puede mover. Sería empate. Probá otra.' : 'Esa no es. Mirá bien y probá otra.'; habla(J.msg, 'triste'); dibujar(); setTimeout(() => { if (id !== turnoId) return; p.deshacer(); ocupado = false; E.poner(p.t); pintar(); }, 900); }
}

// ---------- Desafíos ----------
const mezcla = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
function serie(k) { let i = DESAFIOS[k].findIndex((_, j) => !D.des[k + j]); if (i < 0) i = 0; desafio({ serie: k, cola: DESAFIOS[k].map((d, j) => [k, j]), c: i }); }
function carrera(seg) { const q = k => mezcla(DESAFIOS[k].map((_, j) => [k, j])), a = q('m1'), b = q('tac'), c = q('m2'), d = q('m3'); const cola = [...a.slice(0, 8), ...mezcla([...a.slice(8, 16), ...b.slice(0, 8), ...c.slice(0, 5)]), ...mezcla([...a.slice(16), ...b.slice(8), ...c.slice(5)]), ...d]; desafio({ carrera: seg, cola, c: 0, bien: 0, mal: 0, hasta: seg ? performance.now() + seg * 1000 : 0, clave: 'r' + seg }); }
function desafio(o) { const [k, j] = o.cola[o.c], [fen] = DESAFIOS[k][j], yo = fen.includes(' b ') ? 8 : 0; J = { modo: 'desafio', o, k, j, fen, js: [], yo, fin: null, ver: null, falta: k === 'tac' ? 1 : +k[1], msg: '' }; empezarMesa(); pant = 'juego'; dibujar(); }
function panelDesafio() {
  const o = J.o, vol = o.av !== undefined ? volver(() => ir('reino'), REINOS[o.av].n) : volver(() => ir('desafios'), 'Desafíos'), q = J.yo ? 'negras' : 'blancas', sig = o.c + 1 < o.cola.length;
  if (o.fin) return [`${volver(() => ir('desafios'), 'Desafíos')}<h2>${o.bien} resuelto${o.bien === 1 ? '' : 's'}</h2><div class="caja ${o.nuevo ? 'bien' : ''}"><b class="g">${o.nuevo ? '¡Nuevo récord!' : 'Buen intento'}</b>${o.nuevo ? 'Superaste tu mejor marca.' : `Tu récord es ${D.rec[o.clave] || 0}.`}<div class="fila"><button class="b f" ${on(() => carrera(o.carrera))}>Otra vez</button></div></div>`, `<button class="b" ${on(() => ir('menu'))}>Menú</button>`];
  const cab = o.carrera !== undefined ? `<div class="dato"><div>Resueltos<b>${o.bien}</b></div><div>${o.hasta ? `Tiempo<b id="crono">${hora(Math.max(0, o.hasta - performance.now()))}</b>` : `Récord<b>${D.rec[o.clave] || 0}</b>`}Errores: ${o.mal} de 3</div></div>` : `<p class="chico" style="margin-top:4px">${o.c + 1} de ${o.cola.length}${D.des[J.k + J.j] ? ' · ya resuelto' : ''}</p>`;
  return [`${vol}<h2>${NOMD[J.k]}${en(NOMDE[J.k])}</h2>${cab}<p style="font-size:18px;margin:12px 0">Juegan las <b>${q}</b>. ${J.k === 'tac' ? 'Encontrá la jugada que gana material.' : J.falta === 1 ? 'Hay jaque mate en esta jugada.' : `Hay mate en ${J.falta} jugadas.`}</p>${J.listo ? `<div class="caja bien"><b class="g">¡Correcto!</b>${J.msg}${o.carrera === undefined ? `<div class="fila"><button class="b f" ${on(() => { if (sig) return desafio({ ...o, c: o.c + 1 }); if (o.av !== undefined) { D.av.p[o.av] = 1; guardar(); ir('reino'); } else ir('desafios'); })}>${sig ? 'Siguiente' : o.av !== undefined ? 'Seguir la aventura' : 'Terminar'}</button></div>` : ''}</div>` : J.msg ? `<div class="caja ojo">${J.msg}</div>` : ''}`,
    o.carrera === undefined ? `<button class="b" ${on(() => { const s = solucion(); if (s && !ocupado && !J.listo) { extra = [[A.de(s), 'suger']]; J.msg = 'Es con la pieza marcada.'; pintar(); dibujar(); } })}>Pista</button><button class="b" ${on(() => { const s = solucion(); if (s && !ocupado && !J.listo) E.flechas([[A.de(s), A.a(s)]]); })}>Ver jugada</button><button class="b" ${on(() => desafio({ ...o, c: (o.c + 1) % o.cola.length }))} ${o.av !== undefined ? 'hidden' : ''}>Saltar</button>` : `<button class="b" ${on(() => finCarrera())}>Terminar</button>`];
}
const solucion = () => J.k === 'tac' ? DESAFIOS.tac[J.j][1] : !J.js.length ? DESAFIOS[J.k][J.j][1] : A.mateEn(J.pos, J.falta);
function moverDesafio(m) {
  const p = J.pos, o = J.o, id = turnoId; sel = -1; limpiarAyuda(); const tac = J.k === 'tac', sol = DESAFIOS[J.k][J.j][1]; p.hacer(m); J.js.push(m); E.poner(p.t); pintar();
  const ok = tac ? m === sol : J.falta === 1 ? p.jaque() && !p.legales().length : A.defensaCae(p, J.falta - 1);
  if (!ok) {
    ocupado = true; malS(); extra = [[A.a(m), 'mal']]; pintar(); J.msg = 'No es esa. Probá otra.'; habla(J.msg, 'triste'); if (o.carrera !== undefined) { o.mal++; J.msg = 'No era. Vamos con otro.'; if (o.mal >= 3) return setTimeout(() => id === turnoId && finCarrera(), 900); } dibujar();
    return setTimeout(() => { if (id !== turnoId) return; if (o.carrera !== undefined) return proximo(); p.deshacer(); J.js.pop(); ocupado = false; extra = []; E.poner(p.t); pintar(); }, 850);
  }
  if (tac || !p.legales().length) {
    J.listo = true; ocupado = true; habla(unaDe(BIEN), 'feliz'); setTimeout(bienS, 250); if (o.carrera !== undefined) o.bien++; else { D.des[J.k + J.j] = 1; guardar(); }
    J.msg = tac ? 'Después de esa jugada quedás con ventaja decisiva.' : 'Jaque mate.'; extra = [[A.a(m), 'bien']]; pintar(); di('Correcto'); dibujar(); if (o.carrera !== undefined) setTimeout(() => id === turnoId && proximo(), 850); return;
  }
  J.falta--; ocupado = true; J.msg = ''; dibujar(); setTimeout(() => { if (id !== turnoId) return; const L = p.legales().map(x => { p.hacer(x); let d = 0; for (let n = 1; n <= J.falta && !d; n++) if (A.mateEn(p, n)) d = n; p.deshacer(); return [d + Math.random() * .5 + (A.comida(x) ? .2 : 0), x]; }).sort((a, b) => b[0] - a[0]); p.hacer(L[0][1]); J.js.push(L[0][1]); E.poner(p.t); ocupado = false; pintar(); dibujar(); }, 650);
}
function proximo() { const o = J.o; if (o.c + 1 >= o.cola.length) return finCarrera(); desafio({ ...o, c: o.c + 1 }); }
function finCarrera() { const o = J.o; if (o.fin) return; turnoId++; o.fin = true; ocupado = true; o.nuevo = o.bien > (D.rec[o.clave] || 0); if (o.nuevo) { D.rec[o.clave] = o.bien; guardar(); E.festejar(); ganaS(); } limpiarAyuda(); pintar(); dibujar(); }

// ---------- Partidas épicas ----------
const media = k => (parseInt(k) - 1) * 2 + (k.endsWith('n') ? 1 : 0), numero = i => `${(i >> 1) + 1}${i % 2 ? '…' : '.'}`;
function leerPGN(js) { // jugadas en notación inglesa -> jugadas del motor
  const p = new A.Posicion(), L = [];
  for (let x of js.split(' ')) {
    x = x.replace(/[+#]/, ''); const S = p.legales(); let m;
    if (x[0] === 'O') m = S.find(q => A.marcas(q) & A.ENROQUE && (x.length > 3) === (A.a(q) < A.de(q)));
    else { const r = /^([NBRQK]?)([a-h]?)([1-8]?)x?([a-h][1-8])/.exec(x), k = r[1] ? ' PNBRQK'.indexOf(r[1]) : 1, h = A.casilla(r[4]); m = S.find(q => A.a(q) === h && (p.t[A.de(q)] & 7) === k && (!r[2] || (A.de(q) & 7) === r[2].charCodeAt(0) - 97) && (!r[3] || (A.de(q) >> 4) === +r[3] - 1)); }
    p.hacer(m); L.push(m);
  }
  return L;
}
const cacheE = {}, jugadasE = i => cacheE[i] ||= leerPGN(EPICAS[i].js);
function epica(i, n = 0, anda = false) { const js = jugadasE(i), k = media(EPICAS[i].k); J = { modo: 'epica', i, fen: A.INICIAL, js: [...js], yo: 0, fin: {}, ver: null, com: Object.fromEntries(Object.entries(EPICAS[i].c).map(([q, t]) => [media(q) + 1, t])) }; empezarMesa(); E.lado(k % 2); pant = 'juego'; J.ver = n; E.poner(A.armar(J.fen, js.slice(0, n)).t, { rapido: true }); pintar(); if (anda) andarE(); else dibujar(); }
async function andarE() { const j = J; if (j.anda) { j.anda = false; return dibujar(); } if (j.ver === null) verE(0); const id = j.anda = Math.random(); dibujar(); while (J === j && j.anda === id && j.ver !== null) { const n = j.ver, t = j.com[n]; await espera(t ? 2200 + t.length * 48 : n ? 950 : 500); if (J !== j || j.anda !== id || j.ver !== n) continue; verE(n + 1); } if (J === j && j.anda === id) { j.anda = false; dibujar(); } }
function verE(n) { verEn(n); const k = media(EPICAS[J.i].k) + 1; if ((J.ver ?? J.js.length) === k) { extra = [[A.a(J.js[k - 1]), 'suger']]; pintar(); nota(988, .5, .12); } if (J.ver === null) { E.festejar(); ganaS(); dibujar(); } }
function panelEpica() {
  const g = EPICAS[J.i], v = J.ver ?? J.js.length, t = J.com[v], k = media(g.k) + 1; const p = v ? A.armar(J.fen, J.js.slice(0, v - 1)) : null, fin = J.ver === null, manual = n => { J.anda = false; verE(Math.max(0, Math.min(J.js.length, n))); };
  return [`${volver(() => ir('epicas'), 'Partidas épicas')}<h2>${g.n}${en(g.en)}</h2><p class="chico" style="margin-top:4px">${g.l}</p><div class="vs"><span>${g.b}</span><i>contra</i><span>${g.q}</span></div>
  ${v ? `<div class="caja ${v === k ? 'ojo' : ''}"><b class="g">${numero(v - 1)} ${p.escribir(J.js[v - 1])}${v === k ? ', la jugada épica' : ''}${en(frase(p, J.js[v - 1])[1])}</b>${t || (v % 2 ? 'Juegan las blancas.' : 'Juegan las negras.')}</div>` : `<p class="rel">${g.h}</p>`}${fin ? `<div class="caja bien">${g.f}</div>` : ''}
  <div class="fila" style="margin-top:14px"><button class="b" ${on(() => jugadaEpica(J.i))}>Encontrar la jugada épica</button>${v !== k ? `<button class="b" ${on(() => manual(k))}>Ir a la jugada épica</button>` : ''}</div>
  ${v ? `<h3>La historia</h3><p class="sub">${g.h}</p>` : ''}`,
    `<button class="b" ${on(() => manual(0))} ${v ? '' : 'disabled'} aria-label="Al principio">⏮</button><button class="b" ${on(() => manual(v - 1))} ${v ? '' : 'disabled'} aria-label="Jugada anterior">◀</button><button class="b f" ${on(andarE)}>${J.anda ? 'Pausa' : fin ? 'Ver de nuevo' : v ? 'Seguir' : 'Ver la partida'}</button><button class="b" ${on(() => manual(v + 1))} ${fin ? 'disabled' : ''} aria-label="Jugada siguiente">▶</button>`];
}
function jugadaEpica(i) { const k = media(EPICAS[i].k), js = jugadasE(i); J = { modo: 'epijug', i, k, sol: js[k], fen: A.INICIAL, js: js.slice(0, k), yo: (k % 2) * 8, fin: null, ver: null, msg: '', int: 0 }; empezarMesa(); pant = 'juego'; dibujar(); }
function panelEpijug() {
  const g = EPICAS[J.i], quien = J.yo ? g.q : g.b;
  return [`${volver(() => ir('epicas'), 'Partidas épicas')}<h2>${g.n}${en(g.en)}</h2><p class="chico" style="margin-top:4px">${g.l}</p><p style="font-size:18px;margin:12px 0">Sos <b>${quien}</b> y jugás con las ${J.yo ? 'negras' : 'blancas'}. Hay una jugada que quedó en la historia. ¿La ves?</p>${J.listo ? `<div class="caja bien"><b class="g">¡Esa es!</b>${EPICAS[J.i].c[g.k]}<div class="fila"><button class="b f" ${on(() => epica(J.i, J.k + 1, true))}>Ver cómo sigue</button><button class="b" ${on(() => epica(J.i))}>La historia completa</button></div></div>` : J.msg ? `<div class="caja ojo">${J.msg}</div>` : ''}`,
    `<button class="b" ${on(() => { if (J.listo || ocupado) return; extra = [[A.de(J.sol), 'suger']]; J.msg = `Es con ${PIEZA[J.pos.t[A.de(J.sol)] & 7]} marcad${[4, 5].includes(J.pos.t[A.de(J.sol)] & 7) ? 'a' : 'o'}. Animate a algo loco.`; pintar(); dibujar(); })}>Pista</button><button class="b" ${on(() => { if (!J.listo && !ocupado) E.flechas([[A.de(J.sol), A.a(J.sol)]]); })}>Ver jugada</button><button class="b" ${on(() => jugadaEpica((J.i + 1) % EPICAS.length))}>Otra</button>`];
}
function moverEpica(m) {
  const id = turnoId, p = J.pos; sel = -1; limpiarAyuda(); p.hacer(m); J.js.push(m); E.poner(p.t); ocupado = true;
  if (m === J.sol) { J.listo = true; D.epi[J.i] = 1; guardar(); extra = [[A.a(m), 'bien']]; pintar(); setTimeout(() => { E.festejar(); ganaS(); }, 350); di('Encontraste la jugada épica'); return dibujar(); }
  J.int++; malS(); extra = [[A.a(m), 'mal']]; J.msg = J.int > 2 ? 'Todavía no. Pedí una pista si querés.' : 'Se puede jugar, pero no es la que quedó en la historia.'; pintar(); dibujar();
  setTimeout(() => { if (id !== turnoId) return; p.deshacer(); J.js.pop(); ocupado = false; extra = []; E.poner(p.t); pintar(); }, 950);
}

// ---------- Encontrá la casilla ----------
const nuevaCas = () => azar(8) * 16 + azar(8);
function coordIni() { J = { modo: 'coord', fen: '8/8/8/8/8/8/8/8 w - - 0 1', js: [], yo: 0, fin: null, ver: null, pts: 0, bus: nuevaCas(), hasta: performance.now() + 30e3 }; empezarMesa(); pant = 'juego'; dibujar(); }
function coordToca(s) { if (J.fin || s < 0) return; const ok = s === J.bus; extra = [[s, ok ? 'bien' : 'mal']]; if (ok) { J.pts++; nota(880, .2, .14); let n; do n = nuevaCas(); while (n === J.bus); J.bus = n; di('Buscá ' + A.nombre(n)); } else nota(170, .25, .16); pintar(); dibujar(); }
function panelCoord() {
  return [`${volver(() => { secc = 'lenguaje'; ir('seccion'); }, 'Casillas y palabras')}<h2>${J.fin ? `${J.pts} casillas` : 'Encontrá'}</h2>${J.fin ? `<div class="caja ${J.nuevo ? 'bien' : ''}"><b class="g">${J.nuevo ? '¡Nuevo récord!' : '¡Tiempo!'}</b>Tu récord es ${D.rec.coord || 0}.<div class="fila"><button class="b f" ${on(coordIni)}>Otra vez</button></div></div>` : `<div style="font:600 96px/1 Figtree,system-ui,sans-serif;color:var(--coral);margin:8px 0">${A.nombre(J.bus)}</div>`}<div class="dato"><div>Aciertos<b>${J.pts}</b></div><div>Tiempo<b id="crono">${hora(Math.max(0, J.hasta - performance.now()))}</b></div></div><p class="sub">La letra es la columna y el número, la fila. Cuando te sientas seguro, apagá las letras del borde en Tablero y fichas.</p>`, `<button class="b" ${on(() => ir('menu'))}>Menú</button>`];
}

// ---------- Aperturas ----------
const LIB = new Map(), SIG = new Map(); const clave = p => p.h1 + '_' + p.h2;
for (const [n, s, d, fam] of APERTURAS) { const p = new A.Posicion(); let L = []; for (const x of s.split(' ')) { const m = p.legales().find(m => p.escribir(m).replace(/[+#]/, '') === x); const k = clave(p); if (!SIG.has(k)) SIG.set(k, new Map()); const q = SIG.get(k); q.set(m, (q.get(m) || 0) + 1); p.hacer(m); L.push(m); } LIB.set(clave(p), { n, d, L, fam }); }
function abrirAperturas(L = []) { J = { modo: 'apertura', fen: A.INICIAL, js: [...L], yo: E.frente * 8, fin: null, ver: null, msg: '' }; empezarMesa(); pant = 'aperturas'; verApertura(); }
function verApertura() { const p = A.armar(J.fen), S = SIG.get(clave(J.pos)); J.lib = null; for (const m of J.js) { p.hacer(m); const x = LIB.get(clave(p)); if (x) J.lib = x; } J.sigs = S ? [...S].sort((a, b) => b[1] - a[1]) : []; sel = -1; pintar(); E.flechas(J.sigs.slice(0, 6).map(([m], i) => [A.de(m), A.a(m), i ? '#fff1d0' : '#ff6a3d', i ? .5 : .9])); dibujar(); }
function panelAperturas() {
  const x = J.lib, p = J.pos, nom = m => { p.hacer(m); const q = LIB.get(clave(p)); p.deshacer(); return q ? q.n + en(AP_EN[q.n]) : 'Sigue la línea'; };
  let poner = async L => { abrirAperturas([]); $('cuerpo').scrollTop = 0; const id = turnoId; for (const m of L) { await espera(420); if (id !== turnoId) return; J.pos.hacer(m); J.js.push(m); E.poner(J.pos.t); verApertura(); } };
  return [`${volver(() => { cerrarJuego(); secc = 'aperturas'; ir('seccion'); }, 'Aperturas')}<h2>${x ? x.n + en(AP_EN[x.n]) : 'Aperturas' + en('Openings')}</h2><p class="sub" style="margin-top:8px">${x ? x.d : 'Mové una ficha y mirá qué caminos conocidos se abren. Las flechas muestran las jugadas más usadas.'}</p>${J.js.length ? anotacion().replaceAll('data-a', 'disabled data-a') : ''}
  ${J.sigs.length ? `<h3>Caminos desde acá</h3>${J.sigs.map(([m]) => `<button class="ap" ${on(() => { p.hacer(m); J.js.push(m); E.poner(p.t); verApertura(); })}><b>${p.escribir(m)}${enSan(p.escribir(m))}</b><span class="ser" style="font-size:18px">${nom(m)}</span></button>`).join('')}` : `<div class="caja">Hasta acá llega este mapa. Seguí jugando contra un rival para practicarla.</div>`}
  <h3>Famosas, de un toque</h3><div class="fila">${APERTURAS.filter(a => a[3]).map(a => { const q = [...LIB.values()].find(v => v.n === a[0]); return `<button class="ch" ${on(() => poner(q.L))}>${a[0]}${en(AP_EN[a[0]])}</button>`; }).join('')}</div>
  <h3>Tres ideas que siempre sirven</h3><p class="sub">Poné un peón en el centro. Sacá caballos y alfiles antes que la dama. Enrocá temprano para cuidar al rey.</p>`,
  `<button class="b" ${on(() => { if (J.js.length) { J.js.pop(); J.pos.deshacer(); E.poner(J.pos.t); verApertura(); } })} ${J.js.length ? '' : 'disabled'}>Deshacer</button><button class="b" ${on(() => abrirAperturas())}>De cero</button><button class="b f" ${on(() => { const js = [...J.js]; nueva({ modo: 'bot', gm: D.ult.gm, elo: D.ult.elo, variante: 'clasico', yo: J.pos.turno, js, reloj: 'no' }); })}>Practicarla con ${D.ult.gm ? 'el bot de ' + maestro(D.ult.gm).corto : RIVALES[nivelDe(D.ult.elo)].n}</button>`];
}

// ---------- Jugar en línea ----------
const L = { c: null, e: null, s: null, inv: null, m: '', color: 'azar', reloj: 'no', ocupada: false }, RELL = [['no', 'Sin reloj'], ['5+3', '5 min + 3 s'], ['10', '10 min'], ['15+10', '15 min + 10 s']];
const apodoL = () => (U.apodo || nomYo()).slice(0, 14), enlaceL = c => `${location.origin}${location.pathname}#jugar=${c}`;
const conL = async f => { if (L.ocupada) return; L.ocupada = true; L.m = ''; dibujar(); try { await f(); } catch (e) { L.m = e.mensaje || e.message || 'No salió. Probá de nuevo.'; } L.ocupada = false; if (['linea', 'juego'].includes(pant)) dibujar(); };
const campoApodo = () => `<label class="num" style="margin:12px 0">Tu apodo<input id="apo" maxlength="14" autocomplete="off" value="${estrella(apodoL())}" placeholder="Un apodo, no tu nombre completo"></label>`, tomaApodo = () => { const a = $('apo').value.trim(); if (!a) throw Error('Escribí un apodo para entrar.'); U.apodo = a; guardarU(); return a; };
function panelLinea() {
  const s = Red.sesionGuardada(), msg = `<p role="alert" style="color:var(--coral);font-weight:600;min-height:1.4em;margin-top:8px">${L.m}</p>`, dis = L.ocupada ? 'disabled' : '';
  if (L.inv) { const v = L.inv; return [`${volver(() => { L.inv = null; L.m = ''; ir('menu'); })}<h2>Te invitaron a jugar</h2><div class="caja"><b class="g">${estrella(v.apodo)} te espera</b>Jugás con ${v.yo ? 'negras' : 'blancas'}. ${RELL.find(x => x[0] === v.reloj)?.[1] || ''}.</div>${campoApodo()}${msg}`, `<button class="b f" ${dis} ${on(() => { let a; try { a = tomaApodo(); } catch (e) { L.m = e.message; return dibujar(); } conL(async () => { const q = await Red.unirse(v.codigo, a); L.inv = null; entrarL(q); }); })}>${L.ocupada ? 'Entrando…' : 'Entrar a jugar'}</button>`]; }
  return [`${volver()}<h2>Jugar en línea</h2><p class="sub" style="margin-top:8px">Para jugar con alguien que conocés. No hay chat ni desconocidos, y no pide registrarse.</p>
  ${s ? `<div class="caja"><b class="g">Tenés una partida abierta</b><div class="fila"><button class="b f" ${on(() => entrarL(s))}>Volver a la partida</button></div></div>` : ''}${campoApodo()}
  <h3>Tus fichas</h3>${chips([['blancas', 'Blancas'], ['negras', 'Negras'], ['azar', 'Al azar']], L.color, k => { guardaApo(); L.color = k; dibujar(); })}<h3>Reloj</h3>${chips(RELL, L.reloj, k => { guardaApo(); L.reloj = k; dibujar(); })}
  <h3>¿Te pasaron un código?</h3><div class="dos" style="grid-template-columns:1fr auto"><label class="num"><input id="cod" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Código de invitación" placeholder="Seis letras o números"></label><button class="b" ${dis} ${on(() => { guardaApo(); const c = $('cod').value; if (c.trim()) abrirInv(c); })}>Entrar</button></div>${msg}`,
  `<button class="b f" ${dis} ${on(() => { let a; try { a = tomaApodo(); } catch (e) { L.m = e.message; return dibujar(); } const f = () => conL(async () => entrarL(await Red.crear({ apodo: a, color: L.color, reloj: L.reloj }))); s ? preguntar('¿Crear otra partida?', 'La que tenés abierta se deja de seguir en este aparato.', 'Crear otra', f) : f(); })}>${L.ocupada ? 'Creando…' : 'Crear e invitar'}</button>`];
}
const guardaApo = () => { const a = $('apo')?.value.trim(); if (a) { U.apodo = a; guardarU(); } };
function abrirInv(c) { ir('linea'); return conL(async () => { const g = Red.sesionGuardada(); if (g && g.codigo === c.toUpperCase().replace(/[\s-]/g, '')) return entrarL(g); L.inv = await Red.verInvitacion(c); L.inv.codigo ||= c; }); }
function entrarL(s) { cerrarJuego(); L.s = s; L.e = null; L.m = ''; J = { modo: 'linea', fen: A.INICIAL, js: [], yo: 0, fin: null, ver: null, msg: '', variante: 'clasico', num: -1 }; empezarMesa(); ocupado = true; pant = 'juego'; dibujar(); const j = J; L.c = Red.conectar(s, e => { if (J === j) llegaL(e); }); }
const igualJs = (a, b) => a.length <= b.length && a.every((m, i) => m === b[i]);
function llegaL(e) { // el servidor manda; acá solo se copia lo que dice
  const a = L.e; L.e = e; if (!e.js) { J.msg = e.error || ''; ocupado = true; return dibujar(); }
  const empieza = e.estado !== 'espera' && (!a || a.estado === 'espera' || a.numero !== e.numero);
  if (J.num !== e.numero || J.yo !== e.yo) { J.num = e.numero; J.yo = e.yo; J.js = [...e.js]; J.fin = null; J.ver = null; J.aviso = 0; const n = ocupado; empezarMesa(); ocupado = n; }
  else if (!L.envio || e.js.length > J.js.length) { if (igualJs(J.js, e.js)) for (const m of e.js.slice(J.js.length)) { J.ver = null; J.pos.hacer(m); J.js.push(m); sel = -1; limpiarAyuda(); E.poner(J.pos.t); if (J.pos.jaque()) nota(880, .25, .08); if (A.comida(m) && !D.op.accion) toc(120, .7); } else { J.js = [...e.js]; J.pos = ruta(); sel = -1; J.ver = null; E.poner(J.pos.t); } }
  if (empieza && !e.js.length) { bienS(); di(`Empieza la partida. Jugás con ${e.yo ? 'negras' : 'blancas'}.`); }
  J.fin = e.estado === 'fin' ? e.fin : null; ocupado = e.estado !== 'jugando' || !!L.envio;
  if (J.fin && !J.aviso && a) { J.aviso = 1; const g = J.fin.gana; if (g === J.yo) { E.festejar(); ganaS(); } else if (g !== undefined) malS(); di(finL()); if (document.body.classList.contains('plegado')) plegar(false); }
  pintar(); dibujar();
}
async function moverLinea2(m) {
  if (L.envio || L.e?.estado !== 'jugando') return; const j = J, n = J.js.length; L.envio = true; J.pos.hacer(m); J.js.push(m); sel = -1; J.ver = null; limpiarAyuda(); ocupado = true; E.poner(J.pos.t); J.msg = ''; pintar(); dibujar();
  let mal = ''; try { await L.c.mover(m); } catch (e) { mal = e.mensaje || e.message; } L.envio = false; if (J !== j) return; const e = L.c?.estado;
  if (mal && e?.js && e.js.length <= n) { J.js = [...e.js]; J.pos = ruta(); E.poner(J.pos.t); J.msg = mal; malS(); } if (e) llegaL(e); else dibujar();
}
const TXTL = { ...TXT, rendir: 'Abandono', abandono: 'Abandono', acuerdo: 'Tablas de común acuerdo', ausencia: 'El otro jugador no volvió', cancelada: 'La partida se canceló' };
function finL() { const e = L.e, f = e.fin, r = estrella(e.rival?.apodo || 'tu rival'); return `${f.tipo === 'cancelada' ? 'Partida cancelada' : f.gana === undefined ? 'Empate' : f.gana === e.yo ? '¡Ganaste!' : `Ganó ${r}`}. ${TXTL[f.tipo] || ''}`; }
const accL = f => async () => { try { L.m = ''; await f(); } catch (e) { L.m = e.mensaje || e.message; dibujar(); } };
function jugadorL(l) { const e = L.e, mio = l === e.yo, x = mio ? { apodo: e.apodo, conectado: true } : e.rival || { apodo: 'Esperando…' }; return `<div class="jug">${img(6 | l)}<div><b>${estrella(x.apodo)}</b>${!J.fin && e.estado === 'jugando' && J.pos.turno === l ? '<span class="chico"> · juega</span>' : ''}${!mio && e.rival && !x.conectado ? '<span class="chico" style="color:var(--coral)"> · sin conexión</span>' : ''}<div class="caps">${comidas(l)}</div></div>${e.relojes ? `<div class="rj" data-rll="${l}"></div>` : ''}</div>`; }
function panelPartidaL() {
  const e = L.e, sal = `<button class="b" ${on(() => { if (e?.estado === 'jugando') preguntar('¿Salís de la partida?', 'Podés volver desde “Jugar en línea”. Si hay reloj, tu tiempo sigue corriendo.', 'Salir', () => ir('linea')); else { if (e && ['fin', 'vencida', 'borrada'].includes(e.estado)) Red.olvidar(); ir('linea'); } })}>Salir</button>`, msg = L.m || J.msg ? `<div class="caja ojo">${estrella(L.m || J.msg)}</div>` : '';
  if (!e) return ['<h2>Conectando…</h2><p class="sub" style="margin-top:8px">Buscando la partida.</p>', sal]; if (!e.js) return [`<h2>No se pudo seguir</h2><p style="margin-top:10px">${estrella(e.error || 'La partida ya no está.')}</p>`, sal];
  const red = e.conexion === 'reconectando' ? '<div class="caja ojo"><b class="g">Se cortó la conexión</b>Estamos probando de nuevo. La partida no se pierde.</div>' : '';
  if (e.estado === 'vencida') return ['<h2>La invitación venció</h2><p style="margin-top:10px">Pasaron 30 minutos y nadie entró. Creá otra cuando quieran jugar.</p>', sal];
  if (e.estado === 'espera') { const u = enlaceL(e.codigo); return [`<h2>Invitá a tu rival</h2><p class="sub" style="margin-top:8px">Sirve para una sola persona y vence en 30 minutos. Mandásela a alguien que conozcas.</p>${red}<button class="b f" style="width:100%;margin:14px 0 6px;min-height:52px;font-size:18px" ${on(async b => { try { if (navigator.share) { await navigator.share({ title: 'Jaque al Rey', text: 'Te invito a una partida de ajedrez', url: u }); return; } } catch (x) { if (x.name === 'AbortError') return; } try { await navigator.clipboard.writeText(u); b.textContent = 'Enlace copiado'; } catch { b.textContent = 'Copiá el enlace de abajo'; } })}>Invitar</button><div class="qr">${qrSVG(u)}</div><p style="text-align:center">O que escriba este código:<b class="codg">${e.codigo}</b></p><p class="chico" style="overflow-wrap:anywhere;user-select:all;text-align:center">${u}</p><p style="text-align:center;margin-top:10px;font-weight:600">Esperando que entre…</p>`, sal]; }
  let c = red + msg; if (J.fin) { const [a, ...b] = finL().split('. '), rv = e.revancha; c += `<div class="caja ${J.fin.gana === e.yo ? 'bien' : J.fin.gana === undefined ? '' : 'ojo'}"><b class="g">${a}</b>${b.join('. ')}${J.fin.tipo === 'cancelada' ? '' : `<div class="fila">${rv.yo ? '<span>Revancha pedida. Esperando…</span>' : `<button class="b f" ${on(accL(() => L.c.revancha()))}>${rv.rival ? 'Aceptar la revancha' : 'Pedir revancha'}</button>`}</div>`}</div>`; }
  else if (e.oferta === 'rival') c += `<div class="caja"><b class="g">Te ofrecen tablas</b>Si aceptás, la partida termina empatada.<div class="fila"><button class="b f" ${on(accL(() => L.c.responderTablas(true)))}>Aceptar</button><button class="b" ${on(accL(() => L.c.responderTablas(false)))}>Seguir jugando</button></div></div>`;
  else if (e.oferta === 'yo') c += '<div class="caja">Ofreciste tablas. Esperando respuesta.</div>';
  else if (e.rival && !e.rival.conectado && e.reclamarEn !== null) c += `<div class="caja"><b class="g">${estrella(e.rival.apodo)} se desconectó</b>${e.reclamarEn - (Red.ahoraServidor() - e.al) <= 0 ? `Podés esperar todo lo que quieras o terminar la partida.<div class="fila"><button class="b" ${on(accL(() => L.c.reclamar()))}>Terminar y ganar</button></div>` : 'Puede volver en cualquier momento. Si no vuelve en 3 minutos, vas a poder terminar la partida.'}</div>`;
  const v = J.ver ?? J.js.length;
  return [`${jugadorL(e.yo ^ 8)}${c}${anotacion()}${jugadorL(e.yo)}`, `<button class="b" ${on(() => verEn(v - 1))} ${v ? '' : 'disabled'} aria-label="Jugada anterior">◀</button><button class="b" ${on(() => verEn(v + 1))} ${v < J.js.length ? '' : 'disabled'} aria-label="Jugada siguiente">▶</button>${J.fin ? '' : `${e.puedeOfrecer ? `<button class="b" ${on(accL(() => L.c.ofrecerTablas()))}>Tablas</button>` : ''}<button class="b" ${on(() => preguntar('¿Abandonás la partida?', `Gana ${estrella(e.rival?.apodo || 'tu rival')}.`, 'Abandonar', accL(() => L.c.abandonar())))}>Abandonar</button>`}${sal}`];
}
setInterval(() => { if (J?.modo !== 'linea' || !L.c || !L.e?.js) return; const dib = L.e.relojes && document.querySelectorAll('[data-rll]'); if (dib) dib.forEach(x => { const l = +x.dataset.rll, q = L.c.queda(l); x.textContent = hora(q); x.className = 'rj' + (L.e.relojAnda && L.e.turno === l ? ' on' : '') + (q < 20e3 && L.e.relojAnda ? ' poco' : ''); }); const f = L.e.rival && !L.e.rival.conectado && L.e.reclamarEn !== null && L.e.reclamarEn - (Red.ahoraServidor() - L.e.al) <= 0; if (f && !J.recl) { J.recl = 1; dibujar(); } if (!f) J.recl = 0; }, 200);
const porEnlace = () => { const c = location.hash.match(/^#jugar=([\w-]{4,10})/)?.[1]; if (!c || !WEB) return; history.replaceState(null, '', location.pathname + location.search); abrirInv(c); };
addEventListener('hashchange', porEnlace); setTimeout(porEnlace, 0);

// ---------- Reloj para tablero real ----------
const cfgBase = () => ({ a: 10, b: 10, inc: 5, modo: 'fischer', na: 'Blancas', nb: 'Negras' }); let C = D.cfg ||= cfgBase(); let R = D.reloj ? Reloj.de(D.reloj) : null, tick = -1, vigilia = null;
const PRE = [['Bala 1', 1, 0, 'simple'], ['Relámpago 3+2', 3, 2, 'fischer'], ['Relámpago 5', 5, 0, 'simple'], ['Rápida 10+5', 10, 5, 'fischer'], ['Rápida 15+10', 15, 10, 'fischer'], ['Escolar 25+5', 25, 5, 'espera'], ['Clásica 60+30', 60, 30, 'fischer']];
let modoR = 'fischer', deR = 'reloj', demoT = 0;
function comoReloj(k, de) { modoR = k; if (de) deR = de; demoT = performance.now(); ir('comoReloj'); }
function panelComoReloj() {
  const [pasos, uso, a, inc] = MODOS[modoR][2];
  return [`${volver(() => { if (deR === 'seccion') secc = 'relojes'; ir(deR); }, deR === 'reloj' ? 'Reloj' : 'El reloj')}<h2>Cómo corre cada reloj</h2>
  <div class="demo" aria-hidden="true"><div id="dr0"><span>Blancas</span><b></b></div><div id="dr1"><span>Negras</span><b></b></div><p id="dre"></p></div><div style="margin-top:12px">${chips(Object.entries(MODOS).map(([k, v]) => [k, v[0]]), modoR, k => comoReloj(k))}</div><ol class="pas">${pasos.map(x => `<li>${x}</li>`).join('')}</ol><p class="sub">${uso}</p>`,
    `<button class="b f" ${on(() => { Object.assign(C, { a, b: a, modo: modoR, inc: inc || C.inc }); guardar(); ir('reloj'); })}>Usar este reloj</button>`];
}
// Ejemplo animado: cuatro jugadas, el tiempo corre más rápido que el real
function demoReloj() {
  if (pant !== 'comoReloj' || !$('dr0')) return; const S = [[0, 8], [1, 3], [0, 12], [1, 4]], T = [60, 60], k = modoR, N = ['Blancas', 'Negras']; let x = (performance.now() - demoT) / 1000 % S.reduce((a, [, u]) => a + u / 3 + 1.8, 0), act = 0, txt = '', premio = 0;
  for (const [i, u] of S) {
    const d = u / 3, g = Math.min(u, x * 3), baja = k === 'espera' ? Math.max(0, g - 5) : g; act = i; T[i] -= baja; if (k === 'arena') T[1 - i] += baja; txt = `${N[i]}: ${Math.ceil(g)} s pensando${k === 'espera' && g < 5 ? ', en la espera' : ''}`; premio = 0; if (x < d) break;
    if (k === 'fischer') T[i] += 5; if (k === 'bronstein') T[i] += Math.min(5, u); premio = 1; txt = { fischer: `${N[i]}: jugó y suma 5 s`, bronstein: `${N[i]}: usó ${u} s y recupera ${Math.min(5, u)}`, espera: u <= 5 ? `${N[i]}: movió a tiempo, no perdió nada` : `${N[i]}: usó ${u} s, pierde ${u - 5}`, simple: `${N[i]}: usó ${u} s, no vuelven`, arena: `${N[1 - i]}: se lleva los ${u} s` }[k]; if (x < d + 1.8) break; x -= d + 1.8;
  }
  for (const i of [0, 1]) { const e = $('dr' + i); e.className = act === i ? premio ? 'on pre' : 'on' : ''; e.lastElementChild.textContent = hora(Math.round(T[i]) * 1000 + (T[i] < 20 ? 0 : 0)); } $('dre').textContent = txt;
}
function panelReloj() {
  const num = (id, t, v, f, min, max, paso = 1) => `<label class="num">${t}<input id="${id}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${paso}" value="${v}" ${cambia(b => { f(Math.min(max, Math.max(min, +b.value || min))); guardar(); dibujar(); })}></label>`, txt = (id, t, v, f) => `<label class="num">${t}<input id="${id}" maxlength="18" value="${estrella(v)}" ${cambia(b => { f(b.value.trim() || t); guardar(); })}></label>`;
  return [`${volver()}<h2>Reloj para tablero real</h2><p class="sub" style="margin-top:8px">Pongan la pantalla al lado del tablero. Cuando terminás tu jugada, tocás tu mitad y empieza a correr el tiempo del otro.</p>${R && R.cae < 0 && (R.jug[0] || R.jug[1]) ? `<div class="caja"><b class="g">Hay un reloj en pausa</b>${hora(R.queda(0))} y ${hora(R.queda(1))}<div class="fila"><button class="b f" ${on(abrirReloj)}>Continuar</button></div></div>` : ''}
  <h3>Ritmos listos</h3><div class="fila">${PRE.map(([n, t, i, m]) => `<button class="ch" aria-pressed="${C.a === t && C.b === t && C.modo === m && (m === 'simple' || C.inc === i)}" ${on(() => { Object.assign(C, { a: t, b: t, inc: i, modo: m }); guardar(); dibujar(); })}>${n}</button>`).join('')}</div>
  <h3>A medida</h3><div class="dos">${txt('cna', 'Blancas', C.na, v => C.na = v)}${txt('cnb', 'Negras', C.nb, v => C.nb = v)}${num('ca', 'Minutos de blancas', C.a, v => C.a = v, .5, 300, .5)}${num('cb', 'Minutos de negras', C.b, v => C.b = v, .5, 300, .5)}</div><p class="chico" style="margin-top:8px">Para emparejar, dale menos minutos al que juega mejor.</p>
  <h3>Cómo corre</h3>${chips(Object.entries(MODOS).map(([k, v]) => [k, v[0]]), C.modo, k => { C.modo = k; guardar(); dibujar(); })}<p class="sub" style="margin:9px 0">${MODOS[C.modo][1]}</p><button class="b" style="margin-bottom:12px" ${on(() => comoReloj(C.modo, 'reloj'))}>Cómo se juega con cada reloj</button>${['simple', 'arena'].includes(C.modo) ? '' : num('ci', 'Segundos por jugada', C.inc, v => C.inc = v, 0, 180)}`,
  `<button class="b f" ${on(() => { R = new Reloj({ t: [C.a * 60e3, C.b * 60e3], modo: C.modo, inc: ['simple', 'arena'].includes(C.modo) ? 0 : C.inc }); C.cara = innerHeight > innerWidth; guardarReloj(); abrirReloj(); })}>Poner el reloj en la mesa</button>`];
}
const guardarReloj = () => { D.reloj = R && { ...R, usado: R.gasto(), desde: 0 }; guardar(); };
async function despierto(si) { try { if (si) vigilia ||= await navigator.wakeLock?.request('screen'); else { await vigilia?.release(); vigilia = null; } } catch {} }
function abrirReloj() { $('rl').hidden = false; $('rl').classList.toggle('cara', C.cara ?? innerHeight > innerWidth); barraReloj(); caras(); $('r0').focus({ preventScroll: true }); }
// Mientras corre queda solo la pausa; las demás opciones aparecen con el reloj parado
let masR = false; const ICO = { pausa: 'M8 5v14M16 5v14', seguir: 'M8 5l11 7-11 7z', nuevo: 'M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4', mas: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5', salir: 'M6 6l12 12M18 6L6 18' };
function barraReloj() {
  const listo = !R.jug[0] && !R.jug[1] && !R.anda && !R.usado, b = (t, f, c = '') => `<button class="b ${c}" ${on(f)}>${t}</button>`, ic = (k, t, f, c = '') => `<button class="b ic ${c}" aria-label="${t}" title="${t}" ${on(f)}><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${ICO[k].replace(/\.500/g, '.5')}"/></svg>${c.includes('tx') ? `<span>${t}</span>` : ''}</button>`, refresca = () => { guardarReloj(); barraReloj(); caras(); };
  $('rl').classList.toggle('corre', R.anda); if (R.anda) { masR = false; $('rb').innerHTML = ic('pausa', 'Pausa', () => { R.parar(); despierto(false); refresca(); }); return; }
  $('rb').innerHTML = `<div class="fil">${R.cae >= 0 ? '' : ic('seguir', listo ? 'Empezar' : 'Seguir', () => { R.andar(); despierto(true); refresca(); }, 'f tx')}${listo ? '' : ic('nuevo', 'De nuevo', () => { R = new Reloj({ t: R.ini, modo: R.modo, inc: R.inc / 1000 }); refresca(); }, R.cae >= 0 ? 'f tx' : '')}${ic('mas', 'Opciones', () => { masR = !masR; barraReloj(); }, masR ? 'act' : '')}${ic('salir', 'Salir del reloj', () => { $('rl').hidden = true; masR = false; despierto(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); dibujar(); })}</div>${!masR ? '' : `<div class="fil">${R.cae < 0 ? b(`+1 min ${estrella(C.na)}`, () => { R.t[0] += 60e3; guardarReloj(); caras(); }) + b(`+1 min ${estrella(C.nb)}`, () => { R.t[1] += 60e3; guardarReloj(); caras(); }) + b('Corregir turno', () => { R.turno ^= 1; R.usado = 0; guardarReloj(); caras(); }) : ''}${b($('rl').classList.contains('cara') ? 'Uno al lado del otro' : 'Enfrentados', () => { C.cara = !$('rl').classList.contains('cara'); $('rl').classList.toggle('cara', C.cara); guardar(); barraReloj(); })}${b(D.op.sonido ? 'Silenciar' : 'Con sonido', () => { D.op.sonido = !D.op.sonido; guardar(); barraReloj(); })}${document.fullscreenEnabled ? b('Pantalla completa', () => { (document.fullscreenElement ? document.exitFullscreen() : $('rl').requestFullscreen()).catch(() => {}); }) : ''}</div>`}`;
}
function caras() {
  if (!R || $('rl').hidden) return; const an = R.cae; R.revisar(); if (an < 0 && R.cae >= 0) { melodia([392, 330, 262, 196]); guardarReloj(); barraReloj(); despierto(false); }
  for (const i of [0, 1]) { const q = R.queda(i), e = $('r' + i), act = R.turno === i && R.cae < 0, n = i ? C.nb : C.na; e.className = 'mit' + (act ? ' on' : '') + (act && q < 10e3 ? ' poco' : '') + (R.cae === i ? ' cae' : ''); const es = act && R.modo === 'espera' ? R.espera() : 0, nota2 = R.cae === i ? 'Se cayó la bandera' : es > 0 && R.anda ? `espera ${Math.ceil(es / 1000)} s` : !R.anda && !R.usado && !R.jug[0] && !i ? 'Tocá acá para empezar' : !R.anda && R.cae < 0 && R.usado ? 'En pausa' : `${R.jug[i]} jugada${R.jug[i] === 1 ? '' : 's'}`; const h = `<span>${estrella(n)}</span><b>${hora(q)}</b><span>${nota2}</span>`; if (e._h !== h) e.innerHTML = e._h = h; }
  if (R.anda) { const s = Math.ceil(R.queda(R.turno) / 1000); if (s <= 10 && s !== tick) { tick = s; nota(1250, .06, .12, 'square'); } }
}
function golpe(i) { if (!R || R.cae >= 0 || R.turno !== i) return; if (!R.anda) { if (R.jug[0] || R.jug[1] || R.usado) return; if (i === 0) { R.andar(); despierto(true); barraReloj(); caras(); toc(260, .5); } return; } if (R.pasar()) toc(i ? 230 : 280, .7); guardarReloj(); caras(); }
for (const i of [0, 1]) $('r' + i).addEventListener('pointerdown', e => { e.preventDefault(); golpe(i); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && R?.anda && !$('rl').hidden) { vigilia = null; despierto(true); } });

// ---------- Tiempo que corre ----------
function relojes() { if (!J?.rl) return; document.querySelectorAll('[data-rl]').forEach(e => { const i = +e.dataset.rl, q = J.rl.queda(i); e.textContent = hora(q); e.className = 'rj' + (J.rl.turno === i && !J.fin ? ' on' : '') + (q < 10e3 && J.rl.turno === i ? ' poco' : ''); }); }
setInterval(() => {
  caras(); demoReloj(); if (!J) return; if (J.mini === 'armar' && !J.fin) { const c = $('cronoA'); if (c) c.textContent = segArmar(); } if (J.rl && !J.fin) { if (J.rl.revisar() >= 0) return caida(); relojes(); }
  const h = J.hasta || J.o?.hasta; if (h && !J.fin && !J.o?.fin) { const q = Math.max(0, h - performance.now()); const c = $('crono'); if (c) c.textContent = hora(q); if (!q) { if (J.o) finCarrera(); else if (J.modo === 'mini') finMini(); else { J.fin = {}; J.nuevo = J.pts > (D.rec.coord || 0); if (J.nuevo) { D.rec.coord = J.pts; guardar(); } ganaS(); extra = []; pintar(); dibujar(); } } }
}, 80);

// ---------- Teclado ----------
addEventListener('keydown', e => {
  if (!$('rl').hidden) { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); if (R.anda) golpe(R.turno); else if (R.cae < 0) $('rb').querySelector('button')?.click(); } return; }
  if (e.key === 'Escape') { if (!$('modal').hidden) $('modal').hidden = true; else if (sel >= 0) { sel = -1; pintar(); } return; }
  if (document.activeElement !== $('mesa') || !J) return; const g = E.frente ? -1 : 1, d = { ArrowUp: 16 * g, ArrowDown: -16 * g, ArrowLeft: -g, ArrowRight: g }[e.key];
  if (d) { e.preventDefault(); const n = (cursor < 0 ? 0x14 : cursor) + (cursor < 0 ? 0 : d); if (!(n & 0x88) && n >= 0) cursor = n; const p = J.pos.t[cursor]; di(A.nombre(cursor) + (p ? `, ${PIEZA[p & 7]} ${p >> 3 ? 'negro' : 'blanco'}` : '')); pintar(); }
  if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0) { e.preventDefault(); E.alTocar(J.pos.t[cursor] ? cursor : -1, cursor); }
});
$('mesa').addEventListener('blur', () => { cursor = -1; pintar(); }); $('mesa').addEventListener('pointerdown', () => { cursor = -1; });
$('hver').onclick = () => { if (document.body.classList.contains('plegado')) { plegar(false); if (pant === 'ver') return; } if (pant === 'ver') { pant = antes; } else { antes = pant; pant = 'ver'; $('cuerpo').scrollTop = 0; } dibujar(); };
function fijar(v) { D.op.fijo = v; guardar(); E.fijar(v); verFijo(); if (['juego', 'ver', 'elegir'].includes(pant)) dibujar(); di(v ? 'Tablero fijo' : 'Tablero libre'); }
function verFijo() { const b = $('hfijo'), v = !!D.op.fijo; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Soltar el tablero' : 'Fijar el tablero'); b.title = b.getAttribute('aria-label'); b.innerHTML = `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="${v ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V7a4 4 0 0 1 7.700-1.500'}"/></svg><span>${v ? 'Fijo' : 'Fijar'}</span>`; }
$('hfijo').onclick = () => fijar(!D.op.fijo); verFijo();
$('hgirar').onclick = () => E.lado(1 - E.frente, 800);
addEventListener('resize', medir); addEventListener('pagehide', () => { if (saliendo) return; if (J) guardarPartida(); if (R) guardarReloj(); });

// ---------- Arranque ----------
F = E.retratos(); E.vista(D.op.vista); medir(); E.poner(new A.Posicion().t, { caen: true }); dibujar(); $('espera').hidden = true; izarPropia(); verComp(); if (D.op.nino) habla(`¡Hola${yoSoy() !== 'Vos' ? ', ' + yoSoy() : ''}! ¿Qué hacemos hoy?`);
setTimeout(() => { if (D.op.nino) habla('Llevamos un buen rato jugando. ¿Descansamos los ojos un ratito? La partida te espera.'); }, 35 * 60e3);
const hot = window.claude?.hot; hot?.snapshot?.(() => { if (J) guardarPartida(); return { vivo: !!(J && ['bot', 'dos'].includes(J.modo) && !J.fin && J.js.length) }; }); hot?.ready?.(d => { if (d?.vivo && D.partida && !J) retomar(); });
window.__sala = { L, Red, dice, charlar, MAESTROS, verDicho, comoSe, comoReloj, ceremonia, jugadaClave, fuerzaJefe, premio, tocarAtaque, colocar, decir, oral, get turno() { return ocupado; }, vestir, E, get J() { return J; }, get D() { return D; }, A, toca: (a, b) => intentar(A.casilla(a), A.casilla(b)), ir, leerTexto, contar, pintar, sel: s => { sel = s; pintar(); }, mini, retar, pelear, pasosReino, abrirMapa, modoNino, habla, set av(v) { av = v; }, get av() { return av; }, epica, jugadaEpica, leccion, serie, carrera, nueva, reloj: () => R };
