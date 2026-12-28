// La charla de los personajes: elige qué decir según lo que pasa de verdad en el tablero y no repite.
// Voz de cada uno: g género buscado, t tono, v velocidad, i qué voz del aparato probar primero, r velocidad de las frases grabadas
export const VOZ = {
  pepe: { g: 'm', t: 1.75, v: 1.12, i: 0 }, lola: { g: 'f', t: 1.45, v: 1.16, i: 0 }, olaf: { g: 'm', t: .55, v: .98, i: 1 }, martina: { g: 'f', t: 1, v: .9, i: 1 }, bruno: { g: 'm', t: .95, v: 1.08, i: 2 },
  cleo: { g: 'f', t: .82, v: .84, i: 2 }, kenji: { g: 'm', t: .8, v: .76, i: 0 }, aurora: { g: 'f', t: 1.18, v: .96, i: 0 }, magno: { g: 'm', t: .62, v: .82, i: 2 },
  jarl: { g: 'm', t: .4, v: 1.06, i: 1, r: .9 }, capitan: { g: 'm', t: 1.12, v: 1.18, i: 0, r: 1.16 }, reynegro: { g: 'm', t: .3, v: .74, i: 2, r: .8 }, faraon: { g: 'm', t: 1.35, v: .92, i: 1, r: 1.27 },
  reydereyes: { g: 'm', t: .72, v: .9, i: 0, r: .96 }, baqueano: { g: 'm', t: .5, v: .8, i: 0, r: .85 }, shogun: { g: 'm', t: .9, v: 1.24, i: 1, r: 1.09 }, general: { g: 'm', t: 1.2, v: 1.04, i: 2, r: 1.04 },
  narrador: { g: 'f', t: 1, v: 1, i: 0 },
};
export const JEFES = ['jarl', 'capitan', 'reynegro', 'faraon', 'reydereyes', 'baqueano', 'shogun', 'general'];
const TUYA = ['', 'tu peón', 'tu caballo', 'tu alfil', 'tu torre', 'tu dama', 'tu rey'], MIA = TUYA.map(t => t.replace('tu ', 'mi ')), may = t => t && t[0].toUpperCase() + t.slice(1);
const cargados = new Map(), FIJAS = ['saludo', 'gane', 'perdi', 'tablas', 'corona'];
export const traer = id => { if (!cargados.has(id)) { const p = import(`./dialogos/${id}.js`).then(m => m.default.frases); cargados.set(id, p); p.catch(() => cargados.delete(id)); } return cargados.get(id); };
const forma = t => t[0] === '¿' ? '¿' : t[0] === '¡' ? '¡' : t[0] === '{' ? '{' : /\.\.\.|…/.test(t.slice(0, 14)) ? '…' : 'a', inicio = t => t.toLowerCase().match(/[a-záéíóúñü]+/)?.[0] || '';
// mem: lo que se guarda por jugador. x: datos del momento. Devuelve { t, s } o null
export function elegir(F, sit, x, mem, rnd = Math.random) {
  const L = (F[sit] || []).map((f, i) => { const [t, c = {}] = Array.isArray(f) ? f : [f]; return { t, c, i }; }), us = (mem.us ||= {})[sit] ||= [], cu = mem.cu ||= {};
  const val = { nombre: x.nombre, veces: x.veces >= 2 ? x.veces : 0, casilla: x.casilla, jugadas: x.jugadas >= 2 ? x.jugadas : 0, apertura: x.apertura, logro: x.logro, tupieza: TUYA[x.tu || 0], mipieza: MIA[x.mi || 0], comida: x.come ? (sit === 'comi' ? TUYA : MIA)[x.come] : '' };
  for (const k of ['tupieza', 'mipieza', 'comida']) val[may(k)] = may(val[k]);
  const pz = sit === 'comi' || sit === 'jaque' ? x.mi : x.tu;
  const vale = f => { const c = f.c; if (c.va && c.va !== x.va || c.fase && c.fase !== x.fase || c.pieza && c.pieza !== pz || c.come && c.come !== x.come || c.quien && c.quien !== x.quien) return false;
    if (c.hist && !(c.hist === 'mejora' ? x.mejora : c.hist === x.hist)) return false; if (c.cuento && (cu[c.cuento] || 0) + 1 !== c.parte) return false; return [...f.t.matchAll(/\{(\w+)\}/g)].every(m => val[m[1]]); };
  let C = L.filter(vale); if (!C.length) return null;
  const nuevas = C.filter(f => !us.includes(f.i)); // primero las que nunca dijo; recién después, la que hace más tiempo que no dice
  // Si en esta situación ya dijo todo, se calla hasta haber usado casi todo su repertorio (saludos y finales no pueden quedar mudos)
  if (!nuevas.length && !FIJAS.includes(sit)) { let hay = 0, van = 0; for (const q in F) { hay += F[q].length; van += (mem.us[q] || []).length; } if (van < hay * .5) return null; }
  if (!nuevas.length) { const H = C.filter(f => !(mem.hoy || []).includes(sit + f.i)); if (H.length) C = H; else if (!FIJAS.includes(sit)) return null; } // y nunca la misma dos veces en una partida
  if (nuevas.length) C = nuevas; else { C.sort((a, b) => us.indexOf(a.i) - us.indexOf(b.i)); C = C.slice(0, Math.max(1, C.length >> 2)); }
  const ult = mem.ult || ''; let D = C.filter(f => inicio(f.t) !== inicio(ult)); if (D.length) C = D; D = C.filter(f => forma(f.t) !== forma(ult) || forma(ult) === 'a' && Math.abs(f.t.length - ult.length) > 18); if (D.length) C = D;
  const peso = f => f.c.cuento ? (f.c.parte > 1 ? 5 : 2) : 1 + Object.keys(f.c).length * 1.6 + (f.t.includes('{') ? .8 : 0); let r = rnd() * C.reduce((s, f) => s + peso(f), 0), f = C[0]; for (const q of C) if ((r -= peso(q)) <= 0) { f = q; break; }
  if (sit === 'saludo') mem.hoy = []; (mem.hoy ||= []).push(sit + f.i); const k = us.indexOf(f.i); if (k >= 0) us.splice(k, 1); us.push(f.i); mem.ult = f.t; if (f.c.cuento) { cu[f.c.cuento] = f.c.parte; if (!L.some(q => q.c.cuento === f.c.cuento && q.c.parte > f.c.parte)) cu[f.c.cuento] = 99; }
  if (!L.some(q => q.c.cuento && !us.includes(q.i))) for (const q in cu) cu[q] = 0;
  return { t: f.t.replace(/\{(\w+)\}/g, (_, q) => val[q]), i: f.i, nueva: k < 0 };
}
// Qué pasó con la última jugada. antes: posición antes de jugarla
export function sucesos(A, antes, m, despues) {
  const k = antes.t[A.de(m)] & 7, mk = A.marcas(m); return { k, come: A.comida(m) & 7, casilla: A.nombre(A.a(m)), enroque: !!(mk & A.ENROQUE), corona: A.corona(m), jaque: despues.jaque() };
}
const PTS = [0, 1, 3, 3, 5, 9, 0];
export function estado(p, bot, n, soloPeones) { // cómo va el personaje y en qué momento está la partida
  let d = 0, pz = 0; for (let s = 0; s < 128; s++) if (!(s & 0x88) && p.t[s]) { const v = PTS[p.t[s] & 7]; d += (p.t[s] & 8) === bot ? v : -v; if ((p.t[s] & 7) > 1) pz += v; }
  return { va: d >= 2 ? 'gana' : d <= -2 ? 'pierde' : 'parejo', fase: soloPeones ? n < 10 ? 'apertura' : 'medio' : pz <= 26 ? 'final' : n < 20 ? 'apertura' : 'medio' };
}
export function logro(A, fen, js, yo, tipo) { // algo que el jugador hizo bien de verdad en esta partida
  const p = A.armar(fen), L = []; let jq = 0, mejor = 0, cab = new Set();
  js.forEach((m, i) => { const mio = p.turno === yo, k = p.t[A.de(m)] & 7; if (mio) { if (A.marcas(m) & A.ENROQUE) L.push([i < 22 ? 4 : 2, i < 22 ? 'enrocaste temprano' : 'pusiste a salvo a tu rey con el enroque']); if (A.corona(m)) L.push([5, 'llevaste un peón hasta coronar']); const c = A.comida(m) & 7; if (c && PTS[c] > PTS[mejor]) mejor = c; if (k === 2 && i < 16) cab.add(A.de(m)); } p.hacer(m); if (mio && p.jaque()) jq++; });
  if (mejor > 1) L.push([mejor + 1, `me comiste ${['', '', 'un caballo', 'un alfil', 'una torre', 'la dama'][mejor]}`]); if (jq > 1) L.push([4, `me diste ${jq} jaques`]); else if (jq) L.push([2, 'me diste un jaque']);
  if (cab.has(1) && cab.has(6) || cab.has(113) && cab.has(118)) L.push([2, 'sacaste los dos caballos enseguida']); const n = Math.ceil(js.length / 2); if (n >= 30) L.push([4, `peleaste ${n} jugadas`]);
  if (!L.length) return mejor ? 'te animaste a comer un peón' : tipo === 'rendir' ? 'te animaste a jugar' : 'jugaste hasta el final'; const r = L.sort((a, b) => b[0] - a[0]).slice(0, 3); return r[Math.floor(Math.random() * r.length)][1];
}
export function anotarFin(mem, r) { mem.n = (mem.n || 0) + 1; mem.fin = r === 1 ? 'gano' : r ? 'tablas' : 'perdio'; mem.h = [...(mem.h || []), r].slice(-8); }
export const historia = mem => { const h = mem.h || [], s = L => L.reduce((a, b) => a + b, 0) / L.length; return { veces: mem.n || 0, hist: mem.fin || 'primera', mejora: h.length >= 4 && s(h.slice(-2)) > s(h.slice(0, -2)) }; };
const VAL = [0, 1, 3, 3, 5, 9, 0];
// De qué conviene hablar tras una jugada ('' = callarse). c: cuenta de la charla; R: puntajes de las jugadas que había, o null
export function decidir(c, q, mio, R, m, retoma, az = Math.random()) {
  const P = VAL[q.come] || 0, otro = () => (c.jq = (c.jq || 0) + 1) < 3 || az < .3; let s = '';
  if (!mio) { if (c.ya === c.tur && !q.corona) return ''; s = q.corona ? 'corona' : q.enroque ? 'enroque' : q.jaque && otro() ? 'jaque' : P > 1 && az < .7 || P && az < .25 ? 'comi' : ''; }
  else {
    const y = R?.find(x => x.m === m), t = R?.[0];
    if (q.corona) s = 'corona'; else if (q.enroque) s = 'enroque'; else if (y && t.v - y.v >= 150 && t.v > -700 && y.v < 500) s = 'error';
    else if (y && R.length > 4 && !retoma && t.v > -300 && y.v >= t.v - 10 && R[1].v < t.v - 110) s = 'buena'; else if (q.jaque && otro()) s = 'jaqueado'; else if (P > 1 && az < .8 || P && az < .3) s = 'comio'; else if (c.hab / c.tur < .36 && az < .6) s = 'charla';
  }
  if (s) { c.ya = c.tur; c.hab++; } return s;
}
