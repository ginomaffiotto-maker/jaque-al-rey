// Modo Gran Maestro: Stockfish (carpeta sf/, GPL-3.0) piensa y este módulo elige con el estilo de cada maestro.
// Usa el global Ajedrez de engine.js. No depende de nada más. Interfaz:
//   MAESTROS · cargarGM() · jugarGM({id, elo, fen, js}) → {m, motivo} · comentarGM({...}) · cerrarGM()
const A = () => globalThis.Ajedrez;
const RUTA = 'sf/stockfish.js', VAL = [0, 100, 320, 330, 500, 900, 0];

export const MAESTROS = [
  { id: 'spassky', n: 'Borís Spassky', corto: 'Spassky', elo: 2690, viejo: 2200, pico: '1971', p: 2, d: 'Campeón mundial de 1969 a 1972. Jugó el famoso match de Reikiavik contra Fischer.', estilo: 'Equilibrado y activo: sabe jugar de todo.' },
  { id: 'tal', n: 'Mijaíl Tal', corto: 'Tal', elo: 2705, viejo: 2275, pico: 'enero de 1980', p: 3, d: 'Campeón mundial en 1960, con 23 años. Le decían el Mago de Riga.', estilo: 'Sacrificios y ataque al rey.' },
  { id: 'polgar', n: 'Judit Polgár', corto: 'Polgár', elo: 2735, viejo: 2350, pico: 'julio de 2005', p: 5, d: 'Gran maestra a los 15 años. Llegó a estar entre los diez mejores del mundo.', estilo: 'Táctica e iniciativa.' },
  { id: 'karpov', n: 'Anatoli Kárpov', corto: 'Kárpov', elo: 2780, viejo: 2425, pico: 'julio de 1994', p: 4, d: 'Campeón mundial de 1975 a 1985, y campeón de la FIDE de 1993 a 1999.', estilo: 'Le quita casillas al rival y arriesga poco.' },
  { id: 'fischer', n: 'Bobby Fischer', corto: 'Fischer', elo: 2785, viejo: 2500, pico: '1972', p: 3, d: 'Campeón mundial de 1972 a 1975. Ganó el campeonato de Estados Unidos con 14 años.', estilo: 'Claridad, precisión y piezas activas.' },
  { id: 'anand', n: 'Viswanathan Anand', corto: 'Anand', elo: 2817, viejo: 2575, pico: 'marzo de 2011', p: 2, d: 'Primer gran maestro de la India y campeón mundial indiscutido de 2007 a 2013.', estilo: 'Dinámico y muy rápido.' },
  { id: 'caruana', n: 'Fabiano Caruana', corto: 'Caruana', elo: 2844, viejo: 2650, pico: 'octubre de 2014', p: 1, d: 'Desafió a Carlsen por el título mundial en 2018. Las doce partidas clásicas fueron tablas.', estilo: 'Líneas concretas y mucha preparación.' },
  { id: 'kasparov', n: 'Garri Kaspárov', corto: 'Kaspárov', elo: 2851, viejo: 2725, pico: 'julio de 1999', p: 5, d: 'Campeón mundial desde 1985, con 22 años, hasta el 2000.', estilo: 'Iniciativa y presión en el centro.' },
  { id: 'carlsen', n: 'Magnus Carlsen', corto: 'Carlsen', elo: 2882, viejo: 2800, pico: 'mayo de 2014', p: 6, d: 'Campeón mundial de 2013 a 2023. Alcanzó el ELO más alto de la historia.', estilo: 'Posiciones parejas, cambios y finales largos.' },
];

// Pesos en centésimas de peón: cuánto "prefiere" cada rasgo. riesgo: cuánto estira la pérdida permitida.
// orden: qué motivo se cuenta primero cuando hay varios ciertos.
const PERFIL = {
  spassky: { riesgo: 1, ms: 1, w: { actividad: 14, centro: 10, ataque: 8, desarrollo: 8, sacrificio: 8 }, orden: 'actividad centro ataque desarrollo cambio restringe final solida' },
  tal: { riesgo: 1.3, ms: 1, w: { sacrificio: 60, real: 25, ataque: 26, jaque: 20, tactica: 10, cambio: -22, simplifica: -8, solida: -4 }, orden: 'ataque actividad centro desarrollo restringe cambio final solida' },
  polgar: { riesgo: 1.15, ms: 1, w: { tactica: 34, jaque: 16, ataque: 18, sacrificio: 24, gana: 10, actividad: 8, cambio: -10, simplifica: -4 }, orden: 'ataque actividad centro desarrollo cambio restringe final solida' },
  karpov: { riesgo: .75, ms: 1, w: { restringe: 24, apriete: 2.4, solida: 14, sacrificio: -60, real: -25, jaque: -6 }, orden: 'restringe solida cambio centro final desarrollo actividad ataque' },
  fischer: { riesgo: .7, ms: 1, w: { actividad: 20, centro: 6, desarrollo: 10, gana: 8 }, orden: 'actividad centro desarrollo cambio ataque final restringe solida' },
  anand: { riesgo: 1, ms: .6, w: { actividad: 16, tactica: 16, ataque: 12, jaque: 6, desarrollo: 8 }, orden: 'actividad ataque desarrollo centro cambio restringe final solida' },
  caruana: { riesgo: .65, ms: 1.1, w: { centro: 10, tactica: 6, solida: 5 }, orden: 'centro restringe cambio actividad ataque desarrollo final solida' },
  kasparov: { riesgo: 1, ms: 1, w: { centro: 22, ataque: 20, actividad: 10, sacrificio: 18, restringe: 6, cambio: -14, simplifica: -5 }, orden: 'centro ataque restringe actividad desarrollo cambio final solida' },
  carlsen: { riesgo: .9, ms: 1, w: { cambio: 30, simplifica: 14, solida: 6, sacrificio: -25, real: -20 }, orden: 'cambio final solida actividad centro restringe desarrollo ataque' },
};

// ---------- Motor (worker) ----------
let obrero = null, carga = null, tarea = null, libre = Promise.resolve(), turno = 0;
const fallo = (t, cancelada = false) => Object.assign(new Error(t), { cancelada });
const uci = s => obrero && obrero.postMessage(s);

export function cargarGM() {
  return carga ||= new Promise((ok, mal) => {
    let w, reloj;
    const caer = t => {
      clearTimeout(reloj); try { w && w.terminate(); } catch { /* ya estaba cerrado */ }
      if (obrero === w || !obrero) { obrero = null; carga = null; }
      const e = fallo(t); mal(e); if (tarea) { const x = tarea; tarea = null; x.mal(e); }
    };
    reloj = setTimeout(() => caer('El motor de los grandes maestros tardó demasiado en cargar.'), 20000);
    try { w = new Worker(RUTA); } catch (e) { caer('No se pudo abrir el motor de los grandes maestros: ' + e.message); return; }
    obrero = w;
    w.onerror = e => { e.preventDefault?.(); caer('No se pudo cargar el motor de los grandes maestros: ' + (e.message || 'archivo no disponible')); };
    w.onmessageerror = () => caer('El motor de los grandes maestros mandó un mensaje ilegible.');
    w.onmessage = e => {
      for (const l of String(e.data).split('\n')) {
        if (l === 'uciok') { uci('setoption name Hash value 16'); uci('setoption name MultiPV value 6'); uci('isready'); }
        else if (l === 'readyok') { clearTimeout(reloj); ok(); }
        else if (tarea) tarea.linea(l);
      }
    };
    w.postMessage('uci');
  });
}

export function cerrarGM() {
  turno++; const x = tarea, w = obrero; tarea = null; obrero = null; carga = null; libre = Promise.resolve();
  if (w) { try { w.postMessage('quit'); } catch { /* nada */ } w.terminate(); }
  if (x) x.mal(fallo('Se cerró el motor.', true));
}

// Una búsqueda UCI. Devuelve la última vuelta completa: [{u, v, mate, pv}] de mejor a peor.
function buscar(posicion, ir, ms) {
  return new Promise((ok, mal) => {
    const porProf = new Map(); let ultima = null;
    const perro = setTimeout(() => { if (tarea === yo) { tarea = null; mal(fallo('El motor de los grandes maestros no respondió.')); cerrarGM(); } }, ms + 10000);
    const yo = tarea = {
      mal: e => { clearTimeout(perro); mal(e); },
      linea(l) {
        if (l.startsWith('info ') && l.includes(' pv ')) {
          if (/ (upper|lower)bound /.test(l)) return;
          const g = (r, d) => { const x = r.exec(l); return x ? x[1] : d; };
          const prof = +g(/ depth (\d+)/, 0), k = +g(/ multipv (\d+)/, 1), mate = g(/ score mate (-?\d+)/, null), pv = l.split(' pv ')[1].trim().split(' ');
          const x = { u: pv[0], pv, mate: mate === null ? 0 : +mate, v: mate === null ? +g(/ score cp (-?\d+)/, 0) : (+mate > 0 ? 1e5 - mate * 100 : -1e5 - mate * 100) };
          if (!porProf.has(prof)) porProf.set(prof, []);
          porProf.get(prof)[k - 1] = x; if (k === 1) ultima = x;
        } else if (l.startsWith('bestmove')) {
          clearTimeout(perro); tarea = null;
          const n = Math.max(0, ...[...porProf.values()].map(x => x.length)), prof = Math.max(-1, ...[...porProf].filter(([, x]) => x.filter(Boolean).length === n).map(([d]) => d));
          let L = (porProf.get(prof) || []).slice().sort((a, b) => b.v - a.v);
          const b = l.split(' ')[1]; // la elegida al final puede venir de una vuelta más profunda
          if (ultima && ultima.u === b && L[0]?.u !== b) L = [{ ...ultima, v: Math.max(ultima.v, L[0]?.v ?? -1e6) }, ...L.filter(x => x.u !== b)];
          else if (ultima && ultima.mate > 0 && L[0]) L[0] = ultima;
          ok(L);
        }
      },
    };
    uci(posicion); uci(ir);
  });
}

// ---------- Lectura del tablero (todo se comprueba con las reglas de engine.js) ----------
const enUci = m => { const { de, a, corona, nombre } = A(); return nombre(de(m)) + nombre(a(m)) + (corona(m) ? 'nbrq'[corona(m) - 2] : ''); };
const deUci = (p, u) => p.legales().find(m => enUci(m) === u);
const jugada = f => f.split(' ').slice(0, 4).join(' ');
const mira = (p, m, f) => { p.hacer(m); const r = f(); p.deshacer(); return r; };
const pasando = (p, f) => { p.pasar(); const r = f(); p.despasar(); return r; };
// Cuánto material gana el que mueve si empieza a comer en esa casilla (cambios completos, con jugadas legales)
function canje(p, s) {
  const { de, a, comida, corona } = A(); let x = 0, val = 1e9;
  for (const m of p.legales()) if (a(m) === s && comida(m) && (!corona(m) || corona(m) === 5)) { const v = VAL[p.t[de(m)] & 7] || 2000; if (v < val) { val = v; x = m; } }
  if (!x) return 0;
  return Math.max(0, VAL[comida(x) & 7] - mira(p, x, () => canje(p, s)));
}
function riesgoDe(p) { // lo máximo que puede ganar comiendo el que mueve
  const { a, comida } = A(); let r = 0;
  for (const s of new Set(p.legales().filter(m => comida(m)).map(a))) r = Math.max(r, canje(p, s));
  return r;
}
const material = p => { let v = 0; for (let s = 0; s < 128; s++) if (!(s & 0x88) && p.t[s]) v += (p.t[s] & 8 ? -1 : 1) * VAL[p.t[s] & 7]; return v; };
const piezas = p => { let n = 0, v = 0; for (let s = 0; s < 128; s++) if (!(s & 0x88) && p.t[s]) { const k = p.t[s] & 7; if (k > 1 && k < 6) { n++; v += VAL[k]; } } return { n, v }; };
const cercoRey = (p, lado) => { const r = p.rey[(lado ^ 8) >> 3]; let n = 0; for (const o of [-17, -16, -15, -1, 1, 15, 16, 17]) if (!(r + o & 0x88) && p.atacada(r + o, lado)) n++; return n; };
const esFinal = p => piezas(p).v <= 2700;
const alcance = (p, s) => p.seudo().filter(m => A().de(m) === s);

// Qué hace de verdad una jugada. pv: línea esperada en UCI (opcional).
function rasgos(p, m, pv = [], previa = 0) {
  const { de, a, comida, corona, marcas, CAPT, ENROQUE } = A(), yo = p.turno, d = de(m), h = a(m), k = p.t[d] & 7, r = {};
  const enJaque = p.jaque(), come = marcas(m) & CAPT ? VAL[comida(m) & 7] : 0;
  const antesRival = enJaque ? 0 : pasando(p, () => p.legales().length), antesCerco = cercoRey(p, yo), antesMov = alcance(p, d).length;
  r.recaptura = !!(come && previa && a(previa) === h && comida(previa));
  r.final = esFinal(p); r.enroque = !!(marcas(m) & ENROQUE); r.corona = !!corona(m);
  p.hacer(m);
  const resp = p.legales(); r.jaque = p.jaque(); r.mate = r.jaque && !resp.length; r.ahogado = !r.jaque && !resp.length;
  const riesgo = riesgoDe(p), vuelta = canje(p, h); r.neto = riesgo - come;
  r.menos = enJaque || r.jaque ? 0 : antesRival - resp.length;
  r.restringe = r.menos >= 3 && !come;
  const mias = pasando(p, () => alcance(p, h)), cerco = cercoRey(p, yo), rr = p.rey[(yo ^ 8) >> 3];
  r.ataque = !r.jaque && !r.enroque && k !== 6 && !r.final && cerco > antesCerco && mias.some(x => Math.max(Math.abs((a(x) & 7) - (rr & 7)), Math.abs((a(x) >> 4) - (rr >> 4))) <= 1);
  r.actividad = k > 1 && k < 6 && !come && mias.length - antesMov >= 3;
  r.centro = [51, 52, 67, 68].includes(h);
  r.desarrollo = (k === 2 || k === 3) && p.num <= 15 && d >> 4 === (yo ? 7 : 0) && (k === 2 ? [1, 6] : [2, 5]).includes(d & 7);
  const blancos = new Set(); // piezas atacadas por la que movió: el rey, una más valiosa o una sin defensa
  if (r.jaque && alcance2(p, h, rr, yo)) blancos.add(rr);
  pasando(p, () => { for (const x of mias) if (comida(x) && a(x) !== rr) { const v = VAL[comida(x) & 7]; if (v > VAL[p.t[h] & 7] + 100 || (v >= 300 && !p.atacada(a(x), yo ^ 8))) blancos.add(a(x)); } });
  r.tactica = blancos.size > 1 && !vuelta && k !== 6;
  r.gana = !!come && !r.recaptura && come - riesgo >= 90;
  r.cambio = come >= 300 && !r.gana && (r.recaptura || (vuelta > 0 && Math.abs(come - VAL[k]) <= 50));
  if (r.cambio) r.ataque = r.centro = false; // la pieza se va del tablero: lo cierto es el cambio
  r.solida = riesgo < 90;
  p.deshacer();
  // Línea esperada: ¿seguimos con menos material? ¿se cambian piezas?
  const m0 = material(p) * (yo ? -1 : 1), p0 = piezas(p).n; const saldo = []; let n = 0;
  for (const u of pv.slice(0, 7)) { const x = deUci(p, u); if (!x) break; p.hacer(x); n++; if (n === 4 || n === 6) saldo.push(material(p) * (yo ? -1 : 1) - m0); }
  r.simplifica = Math.min(4, p0 - piezas(p).n); r.real = saldo.length > 0 && saldo.every(x => x <= -180);
  while (n--) p.deshacer();
  return r;
}
const alcance2 = (p, s, rey, yo) => pasando(p, () => alcance(p, s).some(m => A().a(m) === rey)) && p.atacada(rey, yo);
// Sacrificio: deja material al alcance del rival (2 peones o más, neto) pudiendo no hacerlo, y sin estar perdido.
function esSacrificio(p, r, m, v) {
  if (r.neto < 180 || r.mate || v < -120) return false;
  const { comida } = A();
  return p.legales().some(x => x !== m && mira(p, x, () => riesgoDe(p)) - VAL[comida(x) & 7] < 100);
}
// Para las pruebas: rasgos comprobados de una jugada, sin línea esperada, y ventaja de movilidad después de hacerla
export function _leer(p, m, previa = 0) {
  const r = rasgos(p, m, [], previa); r.sacrificio = esSacrificio(p, r, m, 0);
  r.libre = mira(p, m, () => p.jaque() ? 0 : pasando(p, () => p.legales().length) - p.legales().length); return r;
}
function motivoDe(id, r) {
  for (const k of ['mate', 'corona', 'sacrificio', 'tactica', 'gana', 'jaque', 'enroque', ...PERFIL[id].orden.split(' ')]) if (r[k]) return k;
  return 'normal';
}

// ---------- Elección ----------
// Nivel: UCI_LimitStrength elige bestmove al azar entre sus propias líneas y no respeta la elección por estilo,
// así que se regula acá: nodos, ruido y pérdida máxima dependen del ELO (2200 a 2900).
// La recta de t sale de medir partidas contra Stockfish con UCI_Elo; es una equivalencia aproximada.
// En MAESTROS, elo es el máximo oficial de la FIDE, pico la fecha y viejo el valor que traía el juego antes.
export const _ajustes = { nodos: 1, pausa: 1, azar: Math.random, forzar: null };
function nivel(id, elo) {
  const P = PERFIL[id], t = .19 + Math.max(0, Math.min(700, elo - 2200)) / 830, c = t ** 1.45;
  return { nodos: Math.round(2600 * 7 ** c * P.ms * _ajustes.nodos), ms: Math.round(1000 * P.ms), tope: (72 - 50 * c) * P.riesgo, ruido: Math.max(1, 30 * (1 - c) + 2), gusto: 1.8 - .6 * t, ..._ajustes.forzar };
}
// Una posición de partida libre puede traer derechos de enroque imposibles: se limpian antes de dársela al motor.
function fenLimpia(fen) {
  const p = new (A().Posicion)(fen); if (p.rey[0] < 0 || p.rey[1] < 0) throw fallo('Falta un rey en el tablero.');
  if (p.rey[0] !== 4 || p.t[7] !== 4) p.enr &= ~1; if (p.rey[0] !== 4 || p.t[0] !== 4) p.enr &= ~2;
  if (p.rey[1] !== 116 || p.t[119] !== 12) p.enr &= ~4; if (p.rey[1] !== 116 || p.t[112] !== 12) p.enr &= ~8;
  return p.fen();
}

export function jugarGM({ id, elo, fen, js = [] }) {
  const mio = ++turno, M = MAESTROS.find(x => x.id === id);
  if (!M) return Promise.reject(fallo('No existe el maestro ' + id));
  if (tarea) uci('stop');
  const t0 = performance.now(), antes = libre;
  const r = antes.then(() => { if (mio !== turno) throw fallo('Se pidió otra jugada.', true); return elegir(M, elo || M.elo, fen || A().INICIAL, js, mio); });
  libre = r.catch(() => {});
  // El motor resuelve en décimas de segundo; se espera un poco para que parezca alguien pensando (Anand, menos).
  return r.then(async x => {
    const ms = (x.motivo === 'libro' || x.motivo === 'unica' ? 600 : 1000 + _ajustes.azar() * 350) * (id === 'anand' ? .5 : 1) * _ajustes.pausa - (performance.now() - t0);
    if (ms > 0) await new Promise(ok => setTimeout(ok, ms));
    if (mio !== turno) throw fallo('Se pidió otra jugada.', true);
    return x;
  });
}

async function elegir({ id }, elo, fen0, js, mio) {
  const { armar, mateEn } = A(), fen = fenLimpia(fen0), p = armar(fen, js), L = p.legales(), previa = js[js.length - 1] || 0;
  const vigente = () => { if (mio !== turno) throw fallo('Se pidió otra jugada.', true); };
  if (!L.length) throw fallo('La partida ya terminó.');
  const m1 = mateEn(p, 1); if (m1) return { m: m1, motivo: 'mate' };
  if (L.length === 1) return { m: L[0], motivo: 'unica' };
  const lib = delLibro(id, p); if (lib.length) return { m: lib[Math.floor(_ajustes.azar() * lib.length)].m, motivo: 'libro' };
  await cargarGM(); vigente();
  const c = nivel(id, elo), P = PERFIL[id], pos = `position fen ${fen}${js.length ? ' moves ' + js.map(enUci).join(' ') : ''}`;
  if (js.length < 2) uci('ucinewgame');
  const C = (await buscar(pos, `go nodes ${c.nodos} movetime ${c.ms}`, c.ms)).map(x => ({ ...x, m: deUci(p, x.u) })).filter(x => x.m); vigente();
  if (!C.length) throw fallo('El motor no devolvió jugadas.');
  const top = C[0], fin = x => { const r = rasgos(p, x.m, x.pv, previa); r.sacrificio = esSacrificio(p, r, x.m, x.v); return r; };
  const m2 = mateEn(p, 2); if (m2) return { m: m2, motivo: 'mateforzado' };
  if (top.mate > 0) return { m: top.m, motivo: 'mateforzado' };
  // Pérdida permitida: crece un poco si la partida ya está cargada para un lado. Con ventaja ganadora no se juega
  // con el estilo: va la mejor, así remata como un maestro.
  const holgura = Math.min(1.6, 1 + Math.abs(top.v) / 500), tope = c.tope * holgura, V = C.filter(x => x === top || (top.v < 500 && x.mate >= 0 && top.v - x.v <= tope && (top.v < 150 || x.v >= top.v * .6)));
  for (const x of V) {
    const r = x.r = fin(x); let e = 0;
    for (const k in P.w) e += k === 'apriete' ? P.w[k] * Math.max(-6, Math.min(10, r.menos)) : P.w[k] * (+r[k] || 0);
    const repite = top.v > -30 && mira(p, x.m, () => p.repeticiones() > 1) ? 25 : 0;
    x.nota = x.v - top.v + (e * c.gusto + (_ajustes.azar() + _ajustes.azar() + _ajustes.azar() - 1.5) * 2 * c.ruido) * holgura - repite;
  }
  V.sort((x, y) => y.nota - x.nota);
  // Segunda mirada, sólo a la elegida y a la mejor: si no se sostiene, se descarta.
  let e = V[0];
  if (e !== top && (e.r.sacrificio || top.v - e.v > 12)) {
    const D = await buscar(pos, `go nodes ${Math.round(c.nodos / 2)} movetime ${Math.round(c.ms * .3)} searchmoves ${top.u} ${e.u}`, c.ms); vigente();
    const x = D.find(d => d.u === e.u), y = D.find(d => d.u === top.u);
    if (!x || x.mate < 0 || (y && y.v - x.v > tope)) e = top;
    else if (x) e.v = x.v;
  }
  return { m: e.m, motivo: motivoDe(id, e.r) };
}

// ---------- Libro ----------
// Aperturas de partidas reales (fuentes en gm-fuentes.md). Cada línea: [partida, jugadas]; sólo cuentan las del maestro.
const LIBRO = {
  spassky: {
    b: [
      ['Spassky–Bronstein, Leningrado 1960', 'e2e4 e7e5 f2f4 e5f4 g1f3 d7d5 e4d5 f8d6 b1c3 g8e7 d2d4 e8g8 f1d3 b8d7 e1g1 h7h6 c3e4 e7d5 c2c4'],
      ['Spassky–Fischer, Reikiavik 1972 (partida 1)', 'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 f8b4 e2e3 e8g8 f1d3 c7c5 e1g1 b8c6 a2a3 b4a5 c3e2 d5c4 d3c4 a5b6 d4c5 d8d1 f1d1 b6c5'],
      ['Spassky–Fischer, Reikiavik 1972 (partida 11)', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1g5 e7e6 f2f4 d8b6 d1d2 b6b2 d4b3 b2a3'],
      ['Spassky–Fischer, Reikiavik 1972 (partida 13)', 'e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3 g7g6 f1c4 d5b6 c4b3 f8g7 b1d2 e8g8 h2h3 a7a5 a2a4 d6e5 d4e5 b8a6 e1g1 a6c5'],
      ['Spassky–Geller, Sujumi 1968', 'e2e4 c7c5 b1c3 d7d6 g2g3 b8c6 f1g2 g7g6 d2d3 f8g7 f2f4 g8f6 g1f3 e8g8 e1g1 a8b8 h2h3 b7b5 a2a3'],
      ['Spassky–Korchnói, Kiev 1968', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f3 e8g8 c1e3 b8c6 g1e2 a7a6 e2c1 e7e5 d4d5 c6d4 c1b3'],
    ],
    n: [
      ['Fischer–Spassky, Reikiavik 1972 (partida 6)', 'c2c4 e7e6 g1f3 d7d5 d2d4 g8f6 b1c3 f8e7 c1g5 e8g8 e2e3 h7h6 g5h4 b7b6 c4d5 f6d5 h4e7 d8e7 c3d5 e6d5 a1c1 c8e6'],
      ['Fischer–Spassky, Reikiavik 1972 (partida 8)', 'c2c4 c7c5 b1c3 b8c6 g1f3 g8f6 g2g3 g7g6 f1g2 f8g7 e1g1 e8g8 d2d4 c5d4 f3d4 c6d4 d1d4 d7d6 c1g5 c8e6 d4f4 d8a5'],
      ['Fischer–Spassky, Reikiavik 1972 (partida 10)', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7 b1d2 c8b7'],
    ],
  },
  tal: {
    b: [
      ['Tal–Botvínnik, Moscú 1960 (partida 1)', 'e2e4 e7e6 d2d4 d7d5 b1c3 f8b4 e4e5 c7c5 a2a3 b4c3 b2c3 d8c7 d1g4 f7f5 g4g3 g8e7 g3g7 h8g8 g7h7 c5d4 e1d1'],
      ['Tal–Botvínnik, Moscú 1960 (partida 17)', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 f1c4 e7e6 g1e2 g8f6 e2f4 f8d6 f4g6 h7g6 c1g5 b8d7 e1g1'],
      ['Tal–Smyslov, Bled 1959', 'e2e4 c7c6 d2d3 d7d5 b1d2 e7e5 g1f3 b8d7 d3d4 d5e4 d2e4 e5d4 d1d4 g8f6 c1g5 f8e7 e1c1'],
    ],
    n: [
      ['Botvínnik–Tal, Moscú 1960 (partida 6)', 'c2c4 g8f6 g1f3 g7g6 g2g3 f8g7 f1g2 e8g8 d2d4 d7d6 b1c3 b8d7 e1g1 e7e5 e2e4 c7c6 h2h3 d8b6 d4d5 c6d5 c4d5 d7c5'],
    ],
  },
  polgar: {
    b: [
      ['Polgár–Kaspárov, Moscú 2002', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6 d4e5 d6f5 d1d8 e8d8 b1c3 h7h6 f1d1'],
      ['Polgár–Anand, Wijk aan Zee 1998', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4f3 f8e7 f1c4 e8g8 e1g1 c8e6 d1e2'],
      ['Polgár–Rivas, Dos Hermanas 1993', 'e2e4 d7d6 d2d4 g8f6 b1c3 b8d7 f2f4 e7e5 g1f3 e5d4 d1d4 c7c6 c1e3 d6d5 e4d5 f8c5 d4d3'],
      ['Polgár–Spassky, 1998', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4'],
    ],
    n: [
      ['Shírov–Polgár, Buenos Aires 1994', 'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 b1c3 d7d6 g2g4 a7a6 c1e3 g8e7 d4b3 b7b5 f2f4 c8b7 d1f3 g7g5'],
      ['Jalifman–Polgár, Dos Hermanas 1993', 'd2d4 g8f6 g1f3 g7g6 c2c4 f8g7 b1c3 e8g8 e2e4 d7d6 f1e2 e7e5 e1g1 b8c6 d4d5 c6e7 f3d2 a7a5'],
      ['Ruban–Polgár, Groninga 1993', 'd2d4 g8f6 g1f3 g7g6 c2c4 f8g7 b1c3 e8g8 c1g5 d7d6 e2e3 b8d7 f1e2 e7e5 e1g1 h7h6 g5h4 g6g5 h4g3 f6h5'],
      ['Kaspárov–Polgár, Tilburgo 1997', 'c2c4 e7e6 b1c3 d7d5 d2d4 f8b4 e2e3 c7c5 a2a3 b4c3 b2c3 g8f6 c4d5 e6d5 f2f3 c5c4 g1e2 b8c6 g2g4 h7h6'],
    ],
  },
  karpov: {
    b: [
      ['Kárpov–Korchnói, Moscú 1974 (partida 2)', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7 f2f3 b8c6 d1d2 e8g8 f1c4 c8d7 h2h4'],
      ['Kárpov–Kaspárov, Moscú 1985 (partida 16)', 'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 d4b5 d7d6 c2c4 g8f6 b1c3 a7a6 b5a3 d6d5'],
      ['Kárpov–Kaspárov, Nueva York 1990', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f3 e8g8 c1e3 c7c6 f1d3 a7a6 g1e2 b7b5 e1g1 b8d7'],
      ['Kárpov–Kaspárov, Nueva York 1990', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 c1e3 b8a6 e1g1 f6g4 e3g5 f7f6 g5c1 g8h8'],
      ['Kárpov–Kamsky, Elistá 1996 (partida 1)', 'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5 g1f3 f8g7 d1b3 d5c4 b3c4 e8g8 e2e4 b8c6 f1e2 c8g4 c1e3'],
    ],
    n: [
      ['Kaspárov–Kárpov, Moscú 1985 (partida 1)', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 g1f3 c7c5 g2g3 f6e4'],
      ['Korchnói–Kárpov, Moscú 1974 (partida 21)', 'd2d4 g8f6 g1f3 e7e6 g2g3 b7b6 f1g2 c8b7 c2c4 f8e7 b1c3 e8g8 d1c2 c7c5 d4d5 e6d5'],
      ['Kamsky–Kárpov, Elistá 1996 (partida 2)', 'e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 c2c4 g8f6 b1c3 e7e6 g1f3 f8b4 c4d5 f6d5 c1d2 b8c6 f1d3 b4e7'],
      ['Kamsky–Kárpov, Elistá 1996 (partida 4)', 'e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 c2c4 g8f6 b1c3 e7e6 g1f3 f8b4 c4d5 f6d5 c1d2 b8c6 f1d3 e8g8 e1g1 b4e7'],
    ],
  },
  fischer: {
    b: [
      ['Fischer–Spassky, Reikiavik 1972 (partida 6)', 'c2c4 e7e6 g1f3 d7d5 d2d4 g8f6 b1c3 f8e7 c1g5 e8g8 e2e3 h7h6 g5h4 b7b6 c4d5 f6d5 h4e7 d8e7 c3d5 e6d5 a1c1 c8e6 d1a4'],
      ['Fischer–Spassky, Reikiavik 1972 (partida 8)', 'c2c4 c7c5 b1c3 b8c6 g1f3 g8f6 g2g3 g7g6 f1g2 f8g7 e1g1 e8g8 d2d4 c5d4 f3d4 c6d4 d1d4 d7d6 c1g5 c8e6 d4f4 d8a5 a1c1'],
      ['Fischer–Spassky, Reikiavik 1972 (partida 10)', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7 b1d2 c8b7 b3c2'],
    ],
    n: [
      ['Spassky–Fischer, Reikiavik 1972 (partida 1)', 'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 f8b4 e2e3 e8g8 f1d3 c7c5 e1g1 b8c6 a2a3 b4a5 c3e2 d5c4 d3c4 a5b6 d4c5 d8d1 f1d1 b6c5'],
      ['Spassky–Fischer, Reikiavik 1972 (partida 3)', 'd2d4 g8f6 c2c4 e7e6 g1f3 c7c5 d4d5 e6d5 c4d5 d7d6 b1c3 g7g6 f3d2 b8d7 e2e4 f8g7 f1e2 e8g8 e1g1 f8e8'],
      ['Spassky–Fischer, Reikiavik 1972 (partida 11)', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1g5 e7e6 f2f4 d8b6 d1d2 b6b2 d4b3 b2a3'],
      ['Spassky–Fischer, Reikiavik 1972 (partida 13)', 'e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3 g7g6 f1c4 d5b6 c4b3 f8g7 b1d2 e8g8 h2h3 a7a5 a2a4 d6e5 d4e5 b8a6 e1g1 a6c5'],
      ['Spassky–Fischer, Reikiavik 1972 (partida 21)', 'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 b1c3 b8c6 c1e3 g8f6 f1d3 d7d5 e4d5 e6d5 e1g1 f8d6'],
    ],
  },
  anand: {
    b: [
      ['Anand–Carlsen, Chennai 2013 (partida 4)', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6 d4e5 d6f5 d1d8 e8d8 h2h3 c8d7 f1d1 f8e7'],
      ['Anand–Carlsen, Chennai 2013 (partida 6)', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 d2d3 f8c5 c2c3 e8g8 e1g1 f8e8 f1e1 a7a6 b5a4 b7b5'],
      ['Anand–Kaspárov, Nueva York 1995 (partida 9)', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1e2 e7e6 e1g1 f8e7 a2a4 b8c6 c1e3 e8g8 f2f4'],
      ['Anand–Krámnik, Tilburgo 1998', 'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3 b8c6 e1g1 f8e7 f1e1'],
    ],
    n: [
      ['Carlsen–Anand, Chennai 2013 (partida 5)', 'c2c4 e7e6 d2d4 d7d5 b1c3 c7c6 e2e4 d5e4 c3e4 f8b4 e4c3 c6c5 a2a3 b4a5 g1f3 g8f6'],
      ['Kaspárov–Anand, Nueva York 1995 (partida 10)', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f6e4 d2d4 b7b5 a4b3 d7d5 d4e5 c8e6 b1d2 e4c5 c2c3 d5d4'],
      ['Kaspárov–Anand, Nueva York 1995 (partida 8)', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7 d1e2 f6d5 c2c4 c8a6 b2b3 g7g5'],
    ],
  },
  caruana: {
    b: [
      ['Caruana–Carlsen, Londres 2018 (partida 1)', 'e2e4 c7c5 g1f3 b8c6 f1b5 g7g6 b5c6 d7c6 d2d3 f8g7 h2h3 g8f6 b1c3 f6d7 c1e3 e7e5'],
      ['Caruana–Carlsen, Londres 2018 (partida 10)', 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5 d4b5 d7d6 c3d5 f6d5 e4d5 c6b8'],
    ],
    n: [
      ['Carlsen–Caruana, Londres 2018 (partida 2)', 'd2d4 g8f6 g1f3 d7d5 c2c4 e7e6 b1c3 f8e7 c1f4 e8g8 e2e3 c7c5 d4c5 e7c5 d1c2 b8c6'],
      ['Carlsen–Caruana, Londres 2018 (partida 6)', 'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5d3 f6e4 d1e2 d8e7 d3f4 b8c6 f4d5 c6d4 d5e7 d4e2'],
    ],
  },
  kasparov: {
    b: [
      ['Kaspárov–Anand, Nueva York 1995 (partida 10)', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f6e4 d2d4 b7b5 a4b3 d7d5 d4e5 c8e6 b1d2 e4c5 c2c3 d5d4'],
      ['Kaspárov–Anand, Nueva York 1995 (partida 8)', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7 d1e2 f6d5 c2c4 c8a6 b2b3 g7g5'],
      ['Kaspárov–Kárpov, Moscú 1985 (partida 1)', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 g1f3 c7c5 g2g3 f6e4 d1d3'],
      ['Kaspárov–Polgár, Tilburgo 1997', 'c2c4 e7e6 b1c3 d7d5 d2d4 f8b4 e2e3 c7c5 a2a3 b4c3 b2c3 g8f6 c4d5 e6d5 f2f3 c5c4 g1e2 b8c6 g2g4 h7h6'],
      ['Kaspárov–Nikolić, Linares 1997', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7 d1e2 f6d5 c2c4 c8a6 b2b3 g7g5 g2g3'],
    ],
    n: [
      ['Kárpov–Kaspárov, Moscú 1985 (partida 16)', 'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 d4b5 d7d6 c2c4 g8f6 b1c3 a7a6 b5a3 d6d5'],
      ['Anand–Kaspárov, Nueva York 1995 (partida 9)', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1e2 e7e6 e1g1 f8e7 a2a4 b8c6 c1e3 e8g8 f2f4'],
      ['Kárpov–Kaspárov, Nueva York 1990', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f3 e8g8 c1e3 c7c6 f1d3 a7a6 g1e2 b7b5 e1g1 b8d7'],
      ['Kárpov–Kaspárov, Nueva York 1990', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 c1e3 b8a6 e1g1 f6g4 e3g5 f7f6 g5c1 g8h8'],
      ['Van Wely–Kaspárov, Tilburgo 1997', 'c2c4 e7e5 b1c3 b8c6 e2e3 g8f6 a2a3 g7g6 b2b4 f8g7 c1b2 e8g8 d2d3 f8e8 d1c2 d7d5 c4d5 f6d5 c3d5 d8d5'],
    ],
  },
  carlsen: {
    b: [
      ['Carlsen–Caruana, Londres 2018 (partida 6)', 'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5d3 f6e4 d1e2 d8e7 d3f4 b8c6 f4d5 c6d4 d5e7 d4e2'],
      ['Carlsen–Anand, Chennai 2013 (partida 5)', 'c2c4 e7e6 d2d4 d7d5 b1c3 c7c6 e2e4 d5e4 c3e4 f8b4 e4c3 c6c5 a2a3 b4a5 g1f3 g8f6'],
      ['Carlsen–Nepómniashchi, Dubái 2021 (partida 6)', 'd2d4 g8f6 g1f3 d7d5 g2g3 e7e6 f1g2 f8e7 e1g1 e8g8 b2b3 c7c5 d4c5 e7c5 c2c4 d5c4 d1c2 d8e7 b1d2 b8c6'],
      ['Carlsen–Kariakin, Nueva York 2016 (partida 8)', 'd2d4 g8f6 g1f3 d7d5 e2e3 e7e6 f1d3 c7c5 b2b3 f8e7 e1g1 e8g8 c1b2 b7b6 d4c5 e7c5 b1d2 c8b7 d1e2'],
    ],
    n: [
      ['Caruana–Carlsen, Londres 2018 (partida 1)', 'e2e4 c7c5 g1f3 b8c6 f1b5 g7g6 b5c6 d7c6 d2d3 f8g7 h2h3 g8f6 b1c3 f6d7 c1e3 e7e5'],
      ['Caruana–Carlsen, Londres 2018 (partida 10)', 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5 d4b5 d7d6 c3d5 f6d5 e4d5 c6b8'],
      ['Anand–Carlsen, Chennai 2013 (partida 4)', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6 d4e5 d6f5 d1d8 e8d8 h2h3 c8d7 f1d1 f8e7'],
      ['Anand–Carlsen, Chennai 2013 (partida 6)', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 d2d3 f8c5 c2c3 e8g8 e1g1 f8e8 f1e1 a7a6 b5a4 b7b5'],
    ],
  },
};
let indice = null;
function delLibro(id, p) {
  if (!indice) {
    indice = {};
    for (const q in LIBRO) for (const lado of ['b', 'n']) for (const [partida, linea] of LIBRO[q][lado]) {
      const t = new (A().Posicion)();
      for (const u of linea.split(' ')) { const m = deUci(t, u); if (!m) break; if (t.turno === (lado === 'n' ? 8 : 0)) ((indice[q] ||= {})[jugada(t.fen())] ||= []).push({ m, partida }); t.hacer(m); }
    }
  }
  return indice[id]?.[jugada(p.fen())] || [];
}
// A qué partida real pertenece una jugada de libro (o null)
export function partidaLibro(id, pos, m) { return delLibro(id, pos).find(x => x.m === m)?.partida || null; }

// ---------- Comentarios ----------
const PIEZA = ['', 'el peón', 'el caballo', 'el alfil', 'la torre', 'la dama', 'el rey'];
const mayus = s => s[0].toUpperCase() + s.slice(1);
// pos: la posición ANTES de la jugada (también sirve la de después, si m fue la última). usadas: se actualiza.
export function comentarGM({ id, motivo, pos, m, usadas = [] }) {
  const T = COMENTARIOS[id]; if (!T || !m) return null;
  const { de, a, nombre } = A(); let k = 0, partida = null;
  if (pos) {
    const despues = !pos.t[de(m)] && pos.pila?.length; if (despues) pos.deshacer();
    k = pos.t[de(m)] & 7; if (motivo === 'libro') partida = partidaLibro(id, pos, m);
    if (despues) pos.hacer(m);
  }
  const L = (T[motivo] || T.normal).map((t, i) => [t, `${id}.${T[motivo] ? motivo : 'normal'}.${i}`]).filter(([t]) => (k || !/\{pieza\}/i.test(t)) && (partida || !t.includes('{partida}')));
  if (!L.length) return null;
  let libres = L.filter(([, c]) => !usadas.includes(c));
  if (!libres.length) { for (const [, c] of L) usadas.splice(usadas.indexOf(c), 1); libres = L; }
  const [t, clave] = libres[Math.floor(_ajustes.azar() * libres.length)]; usadas.push(clave);
  return t.replaceAll('{pieza}', PIEZA[k]).replaceAll('{Pieza}', k ? mayus(PIEZA[k]) : '').replaceAll('{casilla}', nombre(a(m))).replaceAll('{partida}', partida || '')
    .replace(/\b([Dd])e el /g, '$1el ').replace(/\b([Aa]) el /g, '$1l ');
}
export const COMENTARIOS = {
  spassky: {
    libro: ['Spassky ya pasó por acá: así jugó en {partida}.', 'Apertura con historia. La misma jugada se vio en {partida}.', 'De memoria: en {partida}, Spassky eligió justo esto.', 'Camino conocido para Spassky. Aparece en {partida}.'],
    sacrificio: ['¡Atención! Spassky deja material al alcance del rival y sigue tan tranquilo.', 'Spassky ofrece material. Cuando ve juego para sus piezas, no cuenta los puntos.', 'Hay material servido en la mesa. ¿Regalo o trampa? Spassky parece muy seguro.'],
    ataque: ['Spassky suma fuerzas cerca del rey rival con {pieza}.', 'Ahora hay más casillas controladas alrededor del rey rival. Spassky cambió de marcha.', '{Pieza} a {casilla}, y el rey rival siente un poco de viento.', 'Spassky pasa de la calma al ataque en una sola jugada. Así era su ajedrez.'],
    jaque: ['¡Jaque! Spassky toca la puerta del rey.', 'Spassky mueve a {casilla} y es jaque. Hay que responder.', 'Jaque con mucha naturalidad, como todo lo que hace Spassky.'],
    cambio: ['Spassky acepta el cambio en {casilla}. Le sirve cualquier tipo de posición.', 'Cambio de piezas. Spassky también sabe jugar con el tablero más vacío.', 'Se cambian piezas en {casilla} y Spassky ni se despeina.'],
    gana: ['Spassky come en {casilla} y la cuenta le da a favor.', 'Material para Spassky. Estaba ahí y no lo dejó pasar.'],
    tactica: ['Doble tarea para {pieza}: desde {casilla} ataca dos blancos a la vez.', 'Spassky encontró un ataque doble. ¡Qué ojo!'],
    restringe: ['El rival ahora tiene menos jugadas para elegir. Spassky le achicó la cancha.', 'Spassky le cierra algunos caminos al otro bando.', 'Jugada completa: Spassky mejora y al rival le quedan menos opciones.'],
    centro: ['{Pieza} se instala en {casilla}, en pleno centro. Un clásico de Spassky.', 'Spassky va al centro, donde las piezas ven todo el tablero.', 'Centro ocupado. Spassky construye su juego desde {casilla}.', 'La casilla {casilla} es una de las cuatro del medio, y Spassky la quería.'],
    actividad: ['{Pieza} respira mejor en {casilla}: ahora tiene más casillas para moverse.', 'Spassky busca que todas sus piezas trabajen. Hoy le tocó a esta.', 'Más movimiento para {pieza}. A Spassky le gustan las piezas despiertas.', 'Una mejora simple: desde {casilla} se llega a más lugares.'],
    desarrollo: ['Spassky saca {pieza} de su casa. Primero, el equipo completo.', '{Pieza} entra en juego. Spassky no deja a nadie dormido.', 'Una pieza más a la cancha para Spassky.'],
    enroque: ['Spassky enroca y pone al rey a resguardo.', 'Rey guardado y torre en camino: enrocó Spassky.'],
    corona: ['¡El peón llegó a {casilla} y corona! Spassky estrena pieza.'],
    solida: ['Spassky no deja nada suelto. Todo está cuidado.', 'Jugada tranquila y bien pensada. Spassky mantiene el equilibrio.', 'Sin apuro: Spassky ordena su posición y espera su momento.'],
    final: ['Quedan pocas piezas, y Spassky también se siente cómodo en los finales.', 'Final de partida. Spassky mueve {pieza} con paciencia.'],
    mate: ['¡Jaque mate! Spassky cierra la partida.', 'Mate en {casilla}. Final redondo de Spassky.'],
    mateforzado: ['Spassky ya ve el mate. Desde acá, todos los caminos llevan al final.', 'Hay mate a la vista, y Spassky va derechito.'],
    unica: ['Spassky tenía una sola jugada legal, y la hizo.'],
    normal: ['Spassky fue campeón del mundo en 1969. Ahora mueve {pieza} a {casilla}.', '{Pieza} a {casilla}. Spassky sabía jugar toda clase de posiciones.', 'Spassky juega en {casilla}. En 1972 llegó a aplaudir una gran partida de Fischer, ¡su rival!'],
  },
  tal: {
    libro: ['El Mago de Riga conoce este truco: lo jugó en {partida}.', 'Tal ya caminó por este bosque. Fue en {partida}.', 'Jugada con historia: Tal la hizo en {partida}.', 'Esto no es magia, es memoria: viene de {partida}.'],
    sacrificio: ['¡Una jugada muy al estilo de Tal! Deja material al alcance del rival y sigue adelante.', '¿Se olvidó de algo? No: Tal ofrece material a propósito.', 'El Mago pone material sobre la mesa. ¿Quién se anima a agarrarlo?', 'Tal ofrece material y el tablero se prende fuego. Bienvenidos a su bosque.', 'Otros cuidan cada peón. Tal cuida la aventura: hay material regalado… o no tanto.'],
    ataque: ['Tal apunta al rey rival. ¡Era su deporte favorito!', '{Pieza} se acerca a la zona del rey. Con Tal, eso nunca es un paseo.', 'Más casillas atacadas junto al rey rival. El Mago prepara la galera.', 'Tal junta fuerzas cerca del rey. Se viene lío del lindo.', 'El rey rival tiene visitas: {pieza} de Tal mira hacia ahí.'],
    jaque: ['¡Jaque! El Mago de Riga no pide permiso.', 'Jaque de Tal. Hay que mirar bien adónde va ese rey.', '¡Abracadabra, jaque!', 'Tal juega en {casilla} y el rey tiene que contestar.'],
    cambio: ['¿Tal cambiando piezas? Raro, pero también sabe hacerlo.', 'Cambio en {casilla}. El Mago guarda un truco para después.', 'Tal cambia piezas. Hasta los magos ordenan la valija.'],
    gana: ['Tal come en {casilla} y se lleva material. ¡Nada por aquí, nada por allá!', 'Desapareció una pieza o un peón rival, y el Mago sale ganando en la cuenta.'],
    tactica: ['¡Dos blancos de un tiro! {Pieza} ataca a la vez en dos direcciones.', 'Tal arma un ataque doble desde {casilla}. Puro truco de mago.', 'Una sola jugada y dos amenazas. Así brillan los ojos de Tal.'],
    restringe: ['El rival tiene menos jugadas que antes. El bosque de Tal se pone espeso.', 'Tal cierra algunas salidas. ¿Preparará una sorpresa?'],
    centro: ['Tal planta {pieza} en el medio del tablero.', 'Desde {casilla}, en el centro, un ataque puede ir para cualquier lado. Tal lo sabe.', 'El Mago ocupa el centro. Buen lugar para el escenario.'],
    actividad: ['{Pieza} despierta: desde {casilla} tiene más caminos.', 'Tal quiere piezas con aire para saltar a la aventura.', 'Más casillas para {pieza}. Tal afina la varita.', 'Tal estira las piernas de sus piezas antes de correr.'],
    desarrollo: ['Tal suma {pieza} al juego. Todo ataque necesita ayudantes.', 'Sale {pieza} de su casa. El Mago llama a su equipo.'],
    enroque: ['Tal enroca. Con su rey guardado, ya puede pensar en el del rival.', 'Hasta el Mago de Riga pone a su rey a salvo.'],
    corona: ['¡Un peón que se transforma! Eso sí que es magia de Tal.'],
    solida: ['Tal juega tranquilo y no deja nada suelto. ¡Hasta los magos descansan!', 'Calma rara en el tablero de Tal. Está todo protegido.', 'Una jugada prudente del Mago. Por ahora.'],
    final: ['Pocas piezas en el tablero, y Tal sigue buscando ideas.', 'Tal en un final. No todo en su ajedrez eran ataques.'],
    mate: ['¡Jaque mate! El truco final del Mago de Riga.', '¡Mate de Tal en {casilla}! Telón.'],
    mateforzado: ['Tal ya vio el mate. El truco está en marcha.', 'No hay escapatoria: el Mago lleva la partida al mate.'],
    unica: ['Una sola jugada legal. Ni un mago puede elegir otra.'],
    normal: ['Tal fue campeón del mundo a los 23 años. Ahora juega en {casilla}.', '{Pieza} a {casilla}. Con Tal, conviene mirar dos veces.', 'Tal mueve {pieza}. Le decían el Mago de Riga por su ciudad.'],
  },
  polgar: {
    libro: ['Judit Polgár conoce este camino: lo recorrió en {partida}.', 'Apertura de verdad: esta jugada está en {partida}.', 'Polgár repite una idea propia, la de {partida}.', 'De los cuadernos de Judit: así jugó en {partida}.'],
    sacrificio: ['¡Qué valiente! Polgár deja material al alcance para no frenar su juego.', 'Judit ofrece material. La iniciativa vale más que unos puntos.', 'Polgár no retrocede: hay material para comer, y ella tiene un plan.'],
    ataque: ['Polgár va de frente: {pieza} mira hacia el rey rival.', 'Más presión alrededor del rey. Judit no espera sentada.', 'Polgár suma control cerca del rey rival. ¡A defender!', 'Con {pieza} en {casilla}, el ataque de Judit gana fuerza.', 'El rey rival tiene menos paz. Típico de Polgár.'],
    jaque: ['¡Jaque! Polgár marca el ritmo.', 'Judit juega en {casilla} y es jaque.', 'Jaque de Polgár: ahora el rival tiene que contestar.', '¡Jaque! Con Judit no hay siesta.'],
    cambio: ['Polgár cambia piezas en {casilla} y sigue buscando pelea.', 'Un cambio en el camino. Judit ya piensa en lo que viene.', 'Se van piezas del tablero, pero las ideas de Polgár quedan.'],
    gana: ['¡Buen botín! Polgár come y sale ganando.', 'Judit vio que se podía comer en {casilla}, y la cuenta cerró.'],
    tactica: ['¡Ataque doble de Polgár! {Pieza} apunta a dos blancos.', 'Judit resolvía problemas de ajedrez desde chiquita. Se nota: dos amenazas juntas.', 'Dos blancos y un solo turno para salvarlos. ¡Táctica pura de Polgár!', 'Desde {casilla} salen dos ataques a la vez. Bravo, Judit.'],
    restringe: ['Polgár le saca opciones al rival. Menos jugadas, más problemas.', 'El otro bando tiene menos para elegir. Judit manda.'],
    centro: ['Polgár toma {casilla}, una de las casillas del centro.', '{Pieza} al centro, lista para saltar a cualquier lado. Muy de Judit.', 'Judit arma su base en el medio del tablero.'],
    actividad: ['{Pieza} tiene más casillas desde {casilla}. Polgár calienta motores.', 'Judit pone a sus piezas en movimiento.', 'Una pieza más activa y una Polgár más peligrosa.', 'Polgár mejora {pieza}. Todo suma para la iniciativa.'],
    desarrollo: ['Polgár saca {pieza} a jugar. ¡Rápido y sin vueltas!', 'Otra pieza lista para la acción en el equipo de Judit.', 'Judit desarrolla {pieza}. Primero el equipo, después la fiesta.'],
    enroque: ['Judit enroca. Rey seguro y a pensar en grande.', 'Polgár guarda a su rey y conecta sus fuerzas.'],
    corona: ['¡Coronó Polgár! Ese peón caminó hasta {casilla}.'],
    solida: ['Polgár revisa que esté todo cuidado antes de avanzar.', 'Judit también sabe esperar: jugada segura.', 'Nada queda colgado en el campo de Polgár.'],
    final: ['Ya quedan pocas piezas, y Polgár sigue luchando.', 'Judit mueve {pieza} en el final. Cada paso cuenta.'],
    mate: ['¡Jaque mate de Judit Polgár!', '¡Mate en {casilla}! Judit lo hizo.'],
    mateforzado: ['Polgár tiene el mate calculado. Sólo falta llegar.', 'Judit encontró un camino al mate.'],
    unica: ['Había una sola jugada posible para Polgár.'],
    normal: ['Judit Polgár le ganó a Kaspárov en 2002. Acá juega en {casilla}.', '{Pieza} a {casilla}. Judit fue gran maestra a los 15 años.', 'Polgár mueve {pieza}. Sus hermanas Susan y Sofía también son ajedrecistas.'],
  },
  karpov: {
    libro: ['Kárpov ya usó esta jugada en {partida}.', 'Terreno conocido para Kárpov: {partida}.', 'Una jugada con archivo: Kárpov la hizo en {partida}.', 'Sin sorpresas: el plan es el de {partida}.'],
    sacrificio: ['¡Kárpov deja material al alcance! No lo hace seguido, así que ojo.', 'Hasta el prudente Kárpov ofrece algo cuando le conviene.', 'Material ofrecido por Kárpov. Si lo hace él, está bien medido.'],
    ataque: ['Despacito, Kárpov se acerca al rey rival.', 'Kárpov controla más casillas cerca del rey. Sin ruido, pero sin pausa.', '{Pieza} vigila la zona del rey rival. Kárpov aprieta de a poco.'],
    jaque: ['Jaque de Kárpov, dicho en voz baja.', 'Kárpov da jaque con esta jugada. Todo muy ordenado.', '¡Jaque! Un empujoncito más de Kárpov.'],
    cambio: ['Kárpov cambia lo justo. En {casilla} le conviene la cuenta chica.', 'Un cambio en {casilla}: menos piezas, menos riesgo.', 'Se cambian piezas y Kárpov sigue con su plan.', 'Kárpov simplifica. Le alcanza con una ventaja pequeñita.'],
    gana: ['Kárpov junta material de a poquito, como quien junta estampillas.', 'Kárpov come en {casilla}. La cuenta es clara y a su favor.'],
    tactica: ['Dos ataques en una jugada. Kárpov también tiene sus golpes.', '{Pieza} de Kárpov toca dos blancos a la vez desde {casilla}.'],
    restringe: ['El rival tiene menos jugadas que antes. ¡Puro Kárpov!', 'Como una boa: Kárpov abraza y el espacio se achica.', 'Kárpov cierra puertas. Al rival le quedan menos caminos.', 'Una casilla menos por acá, otra por allá. Kárpov no tiene apuro.', '¿Adónde ir ahora? Kárpov le sacó opciones al otro bando.', 'Kárpov juega en {casilla} y la posición rival se queda con menos aire.'],
    centro: ['Kárpov pone {pieza} en el centro y desde ahí vigila.', 'El centro, bien controlado. Kárpov construye con ladrillos firmes.', 'Una casilla central más para Kárpov. Desde {casilla} se controla mucho.'],
    actividad: ['{Pieza} mejora su puesto. Kárpov arregla los detalles.', 'Kárpov le encuentra un lugar mejor a {pieza}.', 'En {casilla} hay más caminos. Pasito a pasito.'],
    desarrollo: ['Kárpov desarrolla {pieza} con calma.', 'Una pieza más en su lugar. Kárpov arma la casa desde abajo.', 'Sale {pieza}. Kárpov no se saltea pasos.'],
    enroque: ['Kárpov enroca. La seguridad, siempre primero.', 'Rey bien guardado. Así le gusta a Kárpov.'],
    corona: ['El peón llegó al final del camino. Paciencia premiada para Kárpov.'],
    solida: ['Kárpov no deja ni una pieza suelta.', 'Todo protegido. Jugar contra Kárpov es como empujar una pared.', 'Jugada firme y sin riesgo. Muy de Kárpov.', 'Kárpov espera. Su posición no tiene material colgado.', 'Una jugada modesta que deja todo en orden. Kárpov las colecciona.'],
    final: ['Llegó el final, uno de los lugares preferidos de Kárpov.', 'Pocas piezas y mucha técnica: Kárpov mueve {pieza}.', 'En los finales, Kárpov exprime cada gotita.'],
    mate: ['Jaque mate. Kárpov cerró la última puerta.', 'Mate de Kárpov en {casilla}. Todo en su lugar.'],
    mateforzado: ['Ya no quedan salidas: Kárpov tiene el mate asegurado si juega bien.', 'Kárpov lleva la partida al mate, sin apurarse.'],
    unica: ['Una sola jugada legal. Kárpov la hace sin drama.'],
    normal: ['Kárpov fue campeón del mundo diez años seguidos. Acá juega en {casilla}.', '{Pieza} a {casilla}. Kárpov prefiere las ventajas chiquitas.', 'Kárpov mueve {pieza}. Fuera del tablero, colecciona estampillas.'],
  },
  fischer: {
    libro: ['Fischer estudiaba muchísimo. Esta jugada es de {partida}.', 'Directo de la historia: Fischer jugó así en {partida}.', 'Fischer sabe lo que hace: ya lo mostró en {partida}.', 'Preparación de campeón. Está en {partida}.'],
    sacrificio: ['Fischer deja material al alcance. A los 13 años ya hacía cosas así.', 'Fischer ofrece material con una idea bien clara detrás.', 'Parece un descuido, pero es Fischer: el material está ofrecido.'],
    ataque: ['Fischer apunta cerca del rey rival, sin rodeos.', '{Pieza} toma casillas junto al rey. Fischer va por el camino recto.', 'Fischer suma presión sobre el rey. Clarito como el agua.'],
    jaque: ['Jaque de Fischer. Preciso.', '¡Jaque! Fischer hace la pregunta y el rival tiene que responder.', 'Fischer juega en {casilla} y hay jaque.'],
    cambio: ['Fischer cambia en {casilla} y la posición queda más clara.', 'Menos piezas, más claridad. A Fischer le gusta así.', 'Cambio limpio de Fischer. Sin adornos.', 'Fischer hace cuentas y acepta el cambio.'],
    gana: ['Si se puede comer bien, Fischer come. Material a favor.', 'Fischer toma en {casilla} y gana material.', 'Una cuenta exacta: Fischer sale ganando con esta captura.'],
    tactica: ['Ataque doble. Fischer lo vio enseguida.', '{Pieza} en {casilla} amenaza dos cosas. Exacto, como un reloj.'],
    restringe: ['Fischer reduce las opciones del rival.', 'Al otro bando le quedan menos jugadas. Fischer aprieta con lógica.'],
    centro: ['Fischer ocupa el centro, como dicen los buenos libros.', '{Pieza} a {casilla}: centro y orden. Muy Fischer.', 'Desde el centro se domina mejor. Fischer no lo olvida.'],
    actividad: ['Una jugada clara: {pieza} tiene más casillas desde {casilla}.', 'Fischer no quiere piezas dormidas. Esta ya se despertó.', 'Pieza activa, plan simple. Así jugaba Fischer.', 'Fischer encuentra una casilla mejor para {pieza}.', 'Más alcance para {pieza}. Fischer siempre busca que rindan al máximo.', '¿El secreto de Fischer? Que cada pieza haga algo útil. Mirá esta.'],
    desarrollo: ['Fischer desarrolla sin perder tiempo.', '{Pieza} sale de su casilla inicial. Sencillo y bueno.', 'Fischer trae {pieza} a la partida. Todo con un para qué.'],
    enroque: ['Fischer enroca. Rey a salvo, torre al juego.', 'Un enroque a tiempo. Fischer respeta lo básico.'],
    corona: ['¡Coronación de Fischer en {casilla}! El peón cumplió su misión.'],
    solida: ['Fischer no deja nada suelto. Precisión ante todo.', 'Jugada prolija: el campo de Fischer está en orden.', 'Fischer revisa, ajusta y sigue.'],
    final: ['En los finales, Fischer era finísimo. Mueve {pieza}.', 'Pocas piezas y mucha exactitud: terreno de Fischer.', 'Fischer juega el final paso por paso.'],
    mate: ['Jaque mate. Fischer no falló.', '¡Mate de Fischer en {casilla}! Exacto hasta el final.'],
    mateforzado: ['Fischer ya calculó el mate. Es cuestión de jugadas.', 'El mate está en camino y Fischer conoce la ruta.'],
    unica: ['Una sola opción legal. Fischer no pierde ni un segundo.'],
    normal: ['Fischer juega en {casilla}. Fue campeón del mundo en 1972.', '{Pieza} a {casilla}. Fischer buscaba la mejor jugada, no la más linda.', 'Fischer mueve {pieza}. También inventó un reloj que suma segundos en cada jugada.'],
  },
  anand: {
    libro: ['Anand mueve casi sin pensar: esto lo jugó en {partida}.', 'Memoria veloz. La jugada viene de {partida}.', 'Anand ya estuvo acá, en {partida}.', '¡Zas! Jugada conocida. Anand la hizo en {partida}.'],
    sacrificio: ['¡Rapidísimo! Anand deja material al alcance y acelera.', 'Anand ofrece material a cambio de velocidad.', 'Un regalito de Anand… ¿o una carrera? Hay material al alcance.'],
    ataque: ['Anand llega volando a la zona del rey rival.', '{Pieza} apunta cerca del rey. Anand aceleró.', 'En un parpadeo, Anand suma presión sobre el rey.', 'Anand cambia de carril y va hacia el rey rival.'],
    jaque: ['¡Jaque relámpago de Anand!', 'Jaque. Anand juega y ya está pensando la próxima.', 'Anand mueve a {casilla} y, ¡pum!, jaque.'],
    cambio: ['Cambio rápido en {casilla}. Anand no frena.', 'Anand cambia piezas y la partida corre más ligera.', 'Se cambian piezas y Anand ya tiene lista la siguiente idea.'],
    gana: ['Anand vio material libre y llegó primero.', 'Captura veloz en {casilla}, con ganancia para Anand.', '¡Qué reflejos! Anand se lleva material.'],
    tactica: ['Dos amenazas en un segundo. Anand calcula como un rayo.', '¡Ataque doble de Anand con {pieza}!', 'Anand toca dos blancos a la vez desde {casilla}. ¿Cuál salvar?'],
    restringe: ['El rival tiene menos jugadas. Anand le ganó de mano.', 'Anand tapa caminos sin perder el ritmo.'],
    centro: ['Anand pasa por el centro, la avenida más rápida del tablero.', '{Pieza} a {casilla}. Desde el centro, Anand llega antes a todos lados.', 'Centro para Anand. Ahora tiene vía libre para sus ideas.'],
    actividad: ['{Pieza} gana casillas y Anand gana velocidad.', 'Juego dinámico: Anand pone {pieza} donde se mueve más.', 'Anand no deja piezas estacionadas.', 'Desde {casilla} hay más caminos. Anand mete quinta.', 'Más movilidad para {pieza}. El motor de Anand ronronea.'],
    desarrollo: ['Anand saca {pieza} en un santiamén.', 'Otra pieza a la pista. Anand larga rápido.', 'Desarrollo veloz: {pieza} ya está en juego.'],
    enroque: ['Anand enroca en un periquete.', 'Rey al garaje y torre lista para salir. Enrocó Anand.'],
    corona: ['¡El peón de Anand cruzó la meta en {casilla}!'],
    solida: ['Anand también sabe frenar: jugada segura.', 'Todo cuidado. Anand revisa los frenos antes de la curva.', 'Una pausa de Anand, sin material colgado.'],
    final: ['Anand juega el final con la misma soltura de siempre.', 'Quedan pocas piezas. Anand mueve {pieza} sin titubear.'],
    mate: ['¡Jaque mate! Anand cruzó la meta.', 'Mate de Anand en {casilla}. ¡Qué velocidad!'],
    mateforzado: ['Anand ya vio el mate, y seguro lo vio rapidísimo.', 'Última recta: Anand va hacia el mate.'],
    unica: ['Una sola jugada legal: la más fácil de decidir para Anand.'],
    normal: ['Anand juega en {casilla}. Fue el primer gran maestro de la India.', '{Pieza} a {casilla}. Anand siempre tuvo fama de jugar rápido.', 'Anand mueve {pieza}. Fue campeón del mundo cinco veces.'],
  },
  caruana: {
    libro: ['Caruana hizo la tarea. Esta jugada es de {partida}.', 'Preparación pura: Caruana la jugó en {partida}.', 'De la carpeta de Caruana: {partida}.', 'Todo estudiado. Caruana repite lo de {partida}.', 'Caruana conoce esta línea por dentro. Se vio en {partida}.'],
    sacrificio: ['Caruana deja material al alcance. Seguro que contó cada variante.', 'Material ofrecido, pero con cálculo. Así trabaja Caruana.', 'Caruana no apuesta: calcula. Y acá ofrece material.'],
    ataque: ['Caruana dirige {pieza} hacia la zona del rey rival. Todo con cuentas claras.', 'Presión concreta cerca del rey. Caruana no juega al tanteo.', 'Caruana suma una casilla más de control junto al rey rival.'],
    jaque: ['Jaque de Caruana, bien calculado.', 'Caruana juega en {casilla} con jaque. Obliga a responder.', '¡Jaque! Con jugadas así, calcular se hace más fácil.'],
    cambio: ['Caruana cambia en {casilla}. Las cuentas le cierran.', 'Cambio concreto: Caruana sabe qué posición le queda.', 'Una cuenta de sumar y restar. Caruana acepta el cambio.'],
    gana: ['Caruana calculó bien: gana material en {casilla}.', 'Captura correcta y material a favor. Diez puntos para Caruana.'],
    tactica: ['Caruana encontró un ataque doble. Cálculo del bueno.', '{Pieza} ataca dos blancos. Caruana no se salteó ningún renglón.'],
    restringe: ['Caruana le deja menos jugadas al rival. Así hay menos cosas para calcular.', 'Menos opciones para el otro bando. Caruana ordena el problema.', 'Caruana recorta el árbol de jugadas del rival.'],
    centro: ['Caruana ocupa {casilla}. El centro es la base de su plan.', '{Pieza} al centro: una jugada con fundamento.', 'Caruana arma su posición desde el medio, como un buen arquitecto.', 'Centro firme para Caruana. Ahora puede calcular tranquilo.'],
    actividad: ['Caruana mejora {pieza}: más casillas y más opciones.', 'Dato concreto: en {casilla}, esta pieza se mueve más que antes.', 'Caruana lleva {pieza} a un puesto más útil.'],
    desarrollo: ['Caruana desarrolla {pieza} según el plan.', '{Pieza} a {casilla}. Un paso más de la lista de Caruana.', 'Otra pieza en juego. Caruana avanza renglón por renglón.'],
    enroque: ['Caruana enroca. Casillero tildado.', 'Rey seguro: Caruana cumple con el plan.'],
    corona: ['Caruana corona en {casilla}. La cuenta de pasos era exacta.'],
    solida: ['Caruana controla todo dos veces: nada colgado.', 'Jugada segura, de las que se eligen después de pensar.', 'Caruana mantiene su posición firme y ordenada.', 'Sin cabos sueltos. Caruana puede seguir calculando.'],
    final: ['En el final hay que contar cada paso, y Caruana cuenta muy bien.', 'Caruana estudia el final y mueve {pieza}.'],
    mate: ['Jaque mate. El cálculo de Caruana era correcto.', 'Mate en {casilla}. Problema resuelto por Caruana.'],
    mateforzado: ['Caruana calculó hasta el mate. Falta escribir el resultado.', 'La variante de Caruana termina en mate.'],
    unica: ['Una sola jugada legal. Nada para calcular esta vez.'],
    normal: ['Caruana juega en {casilla}. En 2018 peleó por el título mundial.', '{Pieza} a {casilla}. Caruana confía en su cálculo.', 'Caruana mueve {pieza}. En 2014 ganó siete partidas seguidas en un torneo de superestrellas.'],
  },
  kasparov: {
    libro: ['Kaspárov llega preparado: esto lo jugó en {partida}.', 'La apertura es un arma, y Kaspárov la usó en {partida}.', 'Kaspárov pisa fuerte en terreno propio: {partida}.', 'Una jugada con mucha historia: Kaspárov, en {partida}.'],
    sacrificio: ['¡Kaspárov ofrece material para tener la iniciativa!', 'Kaspárov deja material al alcance. Quiere mandar él.', 'Material por energía: un trato que a Kaspárov le encanta.', 'El rival puede comer, pero Kaspárov ya está empujando.'],
    ataque: ['Kaspárov aprieta el acelerador cerca del rey rival.', '{Pieza} se suma a la ofensiva. Kaspárov quiere la iniciativa.', 'El rey rival tiene más casillas atacadas a su lado. ¡Fuerza Kaspárov!', 'Kaspárov empuja y empuja. Ahora, hacia el rey.', 'Con {pieza} en {casilla}, Kaspárov sube la presión.'],
    jaque: ['¡Jaque de Kaspárov! La iniciativa es suya.', 'Kaspárov juega en {casilla} y da jaque. No afloja.', '¡Jaque! Kaspárov obliga y el rival contesta.'],
    cambio: ['Kaspárov cambia piezas, pero no suelta el timón.', 'Cambio en {casilla}. Kaspárov elige qué piezas quedan.', 'Kaspárov cambia y sigue con la misma energía.'],
    gana: ['Kaspárov se lleva material. ¡Qué fuerza!', 'La presión dio frutos: Kaspárov come en {casilla} con ganancia.'],
    tactica: ['¡Golpe doble de Kaspárov! {Pieza} amenaza dos blancos.', 'Kaspárov ataca en dos frentes con una sola jugada.', 'Dos problemas juntos para el rival. Firma: Kaspárov.'],
    restringe: ['Kaspárov aprieta y el rival tiene menos jugadas.', 'Menos aire para el otro bando. Kaspárov manda.', 'Kaspárov le saca opciones al rival sin aflojar.'],
    centro: ['¡Presión central! Kaspárov se planta en {casilla}.', 'El centro es de quien lo pelea, y Kaspárov lo pelea.', '{Pieza} domina desde el medio. Una jugada muy de Kaspárov.', 'Kaspárov toma una casilla central y el tablero tiembla un poquito.', 'Quien manda en el centro manda en la partida. Kaspárov juega en {casilla}.'],
    actividad: ['{Pieza} con más energía: desde {casilla} llega a más lugares.', 'Kaspárov quiere todas sus piezas a máxima potencia.', 'Kaspárov activa {pieza}. Se siente la fuerza.', 'Una pieza más con motor encendido para Kaspárov.'],
    desarrollo: ['Kaspárov saca {pieza} con ganas de pelear por la iniciativa.', '{Pieza} al frente. Kaspárov arma un equipo temible.', 'Rápido al combate: Kaspárov desarrolla otra pieza.'],
    enroque: ['Kaspárov enroca. Ahora sí, a pelear la partida.', 'El rey a salvo y Kaspárov listo para avanzar.'],
    corona: ['¡Kaspárov corona en {casilla}! Nadie frenó a ese peón.'],
    solida: ['Kaspárov asegura su posición antes del próximo empujón.', 'Todo defendido. Hasta el Ogro de Bakú se cuida.', 'Kaspárov toma aire: jugada firme, sin material colgado.'],
    final: ['Kaspárov sigue con la misma energía en el final.', 'Pocas piezas, mucha voluntad. Kaspárov mueve {pieza}.'],
    mate: ['¡Jaque mate! Triunfo de Kaspárov.', '¡Mate en {casilla}! Kaspárov lo hizo a pura energía.'],
    mateforzado: ['Kaspárov huele el mate y no lo va a soltar.', 'La iniciativa de Kaspárov termina en mate.'],
    unica: ['Una sola jugada legal, y Kaspárov la hace con la frente alta.'],
    normal: ['Kaspárov juega en {casilla}. Fue campeón mundial con 22 años.', '{Pieza} a {casilla}. Kaspárov nació en Bakú, junto al mar Caspio.', 'Kaspárov mueve {pieza}. En 1997 jugó un match famoso contra la computadora Deep Blue.'],
  },
  carlsen: {
    libro: ['Carlsen elige algo que ya jugó en {partida}.', 'Una apertura sin fuegos artificiales. Carlsen la usó en {partida}.', 'Carlsen ya estuvo en esta posición, en {partida}.', 'Conocida para Carlsen: {partida}. Lo suyo viene después.'],
    sacrificio: ['Carlsen deja material al alcance, tranquilo como siempre.', 'Carlsen ofrece material. No es lo más común en él, así que mirá bien.', 'Hay algo para comer. Carlsen lo sabe y no se mueve de la silla.'],
    ataque: ['Carlsen también ataca: hay más presión junto al rey rival.', '{Pieza} se arrima al rey rival. Carlsen juega de todo.', 'Sin levantar la voz, Carlsen apunta cerca del rey.'],
    jaque: ['Jaque de Carlsen, como quien no quiere la cosa.', 'Carlsen da jaque con esta jugada y sigue paseando.', '¡Jaque! Carlsen hace trabajar al rival.'],
    cambio: ['Cambio de piezas en {casilla}. Carlsen ya piensa en el final.', 'Menos piezas en el tablero. A Carlsen le encanta ese paisaje.', 'Carlsen cambia y deja una posición tranquila… para apretar durante horas.', 'Con este cambio, el final está más cerca y Carlsen sonríe.', 'Para Carlsen, cambiar piezas es recién empezar a jugar.', 'Se cambian piezas. ¿Está parejo? Ahí Carlsen se siente en casa.'],
    gana: ['Carlsen se queda con material. Un poquito alcanza.', 'Carlsen come en {casilla} y suma una pequeña ganancia. O no tan pequeña.'],
    tactica: ['Dos amenazas a la vez. Carlsen también tiene chispa.', '{Pieza} ataca dos blancos desde {casilla}. Bien visto, Carlsen.'],
    restringe: ['El rival tiene menos jugadas. Carlsen empieza a exprimir.', 'Carlsen aprieta de a poquito y el otro bando pierde opciones.', 'Un caminito menos para el rival. Carlsen tiene toda la tarde.'],
    centro: ['Carlsen pone {pieza} en el centro. Simple y fuerte.', 'Desde {casilla} se ve todo. Carlsen elige buen asiento.', 'Una casilla central para Carlsen, sin hacer ruido.'],
    actividad: ['Carlsen mejora {pieza} un poquito. Muchos poquitos ganan partidas.', '{Pieza} encuentra más casillas. Carlsen siempre halla algo para mejorar.', 'Parece poca cosa, pero esta pieza ahora se mueve más. Muy Carlsen.', 'Carlsen acomoda {pieza} en {casilla} y la posición mejora.'],
    desarrollo: ['Carlsen saca {pieza}. Con jugar le alcanza.', 'Desarrollo normal y tranquilo de Carlsen.', '{Pieza} a la cancha. Carlsen no necesita apurarse.'],
    enroque: ['Carlsen enroca y se prepara para una partida larga.', 'Rey seguro. Carlsen se pone cómodo.'],
    corona: ['¡Coronó Carlsen! Tanto insistir, el peón llegó a {casilla}.'],
    solida: ['Carlsen no arriesga: deja todo cuidado y pasa el turno.', 'Una jugada de espera, sin nada colgado. Carlsen tiene paciencia.', 'Posición firme. Carlsen puede jugar así cien jugadas más.', 'Nada de apuros. Carlsen espera que el rival se canse.'],
    final: ['¡Final! El terreno donde Carlsen es más temible.', 'Pocas piezas y Carlsen con ganas de seguir.', 'En los finales, Carlsen encuentra vida donde otros ven tablas.', 'Carlsen mueve {pieza}. En 2021 ganó una partida de 136 jugadas.', 'Paso corto y paciencia larga: así juega Carlsen los finales.'],
    mate: ['Jaque mate. Carlsen llegó, como tantas veces.', 'Mate de Carlsen en {casilla}. La paciencia tiene premio.'],
    mateforzado: ['Carlsen ve el mate y va sin apuro.', 'De tanto apretar, Carlsen encontró el mate.'],
    unica: ['Carlsen tenía una sola jugada legal. Fácil.'],
    normal: ['Carlsen juega en {casilla}. Fue gran maestro a los 13 años.', '{Pieza} a {casilla}. Carlsen tuvo el ELO más alto de la historia.', 'Carlsen mueve {pieza}. Fue campeón del mundo durante diez años.'],
  },
};

