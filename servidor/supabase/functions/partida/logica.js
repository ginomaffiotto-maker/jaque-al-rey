// Reglas de la partida en línea. Sin red ni base: recibe la fila y la hora, devuelve qué cambiar.
import './engine.js';
const A = globalThis.Ajedrez;

export const RELOJES = { no: null, '5+3': [300000, 3000], '10': [600000, 0], '15+10': [900000, 10000] };
export const AUSENTE = 180000, CONECTADO = 75000, ENTRE_OFERTAS = 10;
const ERRORES = {
  no_existe: [404, 'Esa partida ya no existe.'],
  codigo: [404, 'Ese código no existe. Fijate si está bien escrito.'],
  codigo_usado: [409, 'Esa invitación ya se usó. Pedí una nueva.'],
  codigo_vencido: [410, 'Esa invitación venció. Pedí una nueva.'],
  token: [403, 'Esta partida no es tuya.'],
  ilegal: [422, 'Esa jugada no se puede hacer.'],
  turno: [409, 'Todavía no es tu turno.'],
  desfasado: [409, 'El tablero cambió. Mirá de nuevo.'],
  terminada: [409, 'La partida ya terminó.'],
  no_empezo: [409, 'Todavía falta que entre tu rival.'],
  no_termino: [409, 'La partida todavía no terminó.'],
  sin_oferta: [409, 'Ya no hay una oferta de tablas.'],
  oferta_pronto: [429, 'Ya ofreciste tablas hace poco. Esperá unas jugadas.'],
  no_ausente: [409, 'Tu rival todavía puede volver. Esperá un poco más.'],
  con_reloj: [409, 'Con reloj no hace falta reclamar: el tiempo decide.'],
  muchos: [429, 'Probaste muchas veces seguidas. Esperá unos minutos.'],
  datos: [400, 'Algo no se entendió. Probá de nuevo.'],
  servidor: [503, 'El servidor no responde. Probá de nuevo en un ratito.'],
};
export class Falla extends Error {
  constructor(codigo) { super(ERRORES[codigo][1]); this.codigo = codigo; this.http = ERRORES[codigo][0]; }
}

// Solo letras, números (4 como mucho: que no entre un teléfono), espacio, guion y punto
export function sanear(x) {
  let n = 0;
  const s = String(x ?? '').slice(0, 200).normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\p{N}/gu, d => ++n > 4 ? '' : d).replace(/\s+/g, ' ').trim();
  return [...s].slice(0, 14).join('').trim() || 'Jugador';
}

const ms = x => x ? Date.parse(x) : 0, iso = x => new Date(x).toISOString();
export const colorDe = (f, lugar) => lugar === f.blancas ? 0 : 8;
const turnoDe = f => f.jugadas.length % 2 ? 8 : 0;
// El reloj arranca cuando cada uno hizo su primera jugada
const anda = f => f.estado === 'jugando' && !!RELOJES[f.reloj] && f.jugadas.length >= 2;
export function relojes(f, ahora) {
  if (!RELOJES[f.reloj]) return null;
  const r = { 0: f.t0, 8: f.t1 };
  if (anda(f)) r[turnoDe(f)] = Math.max(0, r[turnoDe(f)] - Math.max(0, ahora - ms(f.turno_desde)));
  return r;
}
export const faltaBandera = (f, ahora) => anda(f) ? relojes(f, ahora)[turnoDe(f)] : Infinity;
const ausenteDesde = (f, lugar) => Math.max(ms(f['visto' + lugar]), ms(f.empezada));
const fin = (tipo, gana, ahora) => ({ estado: 'fin', fin_tipo: tipo, fin_gana: gana ?? null, oferta: null, revancha0: false, revancha1: false, cambiada: iso(ahora) });

// ¿Se cayó la bandera? Si el otro solo tiene el rey no puede dar mate: son tablas.
export function bandera(f, ahora) {
  if (faltaBandera(f, ahora) > 0) return null;
  const c = turnoDe(f), otro = c ^ 8, p = A.armar(A.INICIAL, f.jugadas);
  let puede = false;
  for (let s = 0; s < 128; s++) if (!(s & 0x88) && p.t[s] && (p.t[s] & 8) === otro && (p.t[s] & 7) !== 6) puede = true;
  return { ...fin('tiempo', puede ? otro : null, ahora), [c ? 't1' : 't0']: 0 };
}

export const nueva = (reloj, ahora) => ({ estado: 'jugando', jugadas: [], t0: RELOJES[reloj]?.[0] ?? null, t1: RELOJES[reloj]?.[0] ?? null, turno_desde: iso(ahora), empezada: iso(ahora), oferta: null, oferta0: null, oferta1: null, revancha0: false, revancha1: false, fin_tipo: null, fin_gana: null, cambiada: iso(ahora) });

const jugando = f => { if (f.estado === 'espera') throw new Falla('no_empezo'); if (f.estado === 'fin') throw new Falla('terminada'); };
const otraPartida = (f, d) => { if (d.numero !== f.numero) throw new Falla('desfasado'); };

// Cada acción devuelve los cambios (o null si no hay nada que hacer: por ejemplo, un reintento)
export const ACCIONES = {
  estado: () => null,
  latido: () => null,
  mover(f, lugar, d, ahora) {
    if (typeof d.uci !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(d.uci) || !Number.isInteger(d.n) || d.n < 0) throw new Falla('datos');
    otraPartida(f, d);
    const c = colorDe(f, lugar), uci = m => A.nombre(A.de(m)) + A.nombre(A.a(m)) + ['', '', 'n', 'b', 'r', 'q'][A.corona(m)];
    if (d.n < f.jugadas.length && (d.n % 2 ? 8 : 0) === c && uci(f.jugadas[d.n]) === d.uci) return null; // ya estaba hecha
    jugando(f);
    if (turnoDe(f) !== c) throw new Falla('turno');
    if (d.n !== f.jugadas.length) throw new Falla('desfasado');
    const p = A.armar(A.INICIAL, f.jugadas), m = p.legales().find(m => uci(m) === d.uci);
    if (!m) throw new Falla('ilegal');
    p.hacer(m);
    const x = { jugadas: [...f.jugadas, m], turno_desde: iso(ahora), cambiada: iso(ahora) }, R = RELOJES[f.reloj];
    if (f.oferta === 1 - lugar) x.oferta = null; // mover es decir que no
    if (R && f.jugadas.length >= 2) x[c ? 't1' : 't0'] = relojes(f, ahora)[c] + R[1];
    const e = p.final();
    return e ? { ...x, ...fin(e.tipo, e.gana, ahora) } : x;
  },
  abandonar(f, lugar, d, ahora) {
    if (f.estado === 'fin') return null;
    if (f.estado === 'espera') return fin('cancelada', null, ahora);
    otraPartida(f, d);
    return fin('rendir', colorDe(f, lugar) ^ 8, ahora);
  },
  ofrecer(f, lugar, d, ahora) {
    otraPartida(f, d); jugando(f);
    if (f.oferta === lugar) return null;
    if (f.oferta === 1 - lugar) return fin('acuerdo', null, ahora);
    if (!puedeOfrecer(f, lugar)) throw new Falla('oferta_pronto');
    return { oferta: lugar, ['oferta' + lugar]: f.jugadas.length, cambiada: iso(ahora) };
  },
  responder(f, lugar, d, ahora) {
    otraPartida(f, d);
    if (f.estado === 'fin' && f.fin_tipo === 'acuerdo' && d.acepta) return null;
    jugando(f);
    if (f.oferta !== 1 - lugar) { if (!d.acepta) return null; throw new Falla('sin_oferta'); }
    return d.acepta ? fin('acuerdo', null, ahora) : { oferta: null, cambiada: iso(ahora) };
  },
  reclamar(f, lugar, d, ahora) {
    otraPartida(f, d);
    if (f.estado === 'fin' && f.fin_tipo === 'ausencia') return null;
    jugando(f);
    if (anda(f)) throw new Falla('con_reloj');
    if (ahora - ausenteDesde(f, 1 - lugar) < AUSENTE) throw new Falla('no_ausente');
    return fin('ausencia', colorDe(f, lugar), ahora);
  },
  revancha(f, lugar, d, ahora) {
    if (f.numero === d.numero + 1 && f.estado === 'jugando') return null;
    otraPartida(f, d);
    if (f.estado !== 'fin') throw new Falla('no_termino');
    if (f.fin_tipo === 'cancelada') throw new Falla('terminada');
    if (d.acepta === false) return f.revancha0 || f.revancha1 ? { revancha0: false, revancha1: false } : null;
    if (f['revancha' + lugar]) return null;
    if (f['revancha' + (1 - lugar)]) return { ...nueva(f.reloj, ahora), numero: f.numero + 1, blancas: 1 - f.blancas };
    return { ['revancha' + lugar]: true };
  },
};
const puedeOfrecer = (f, lugar) => { const u = f['oferta' + lugar]; return u == null || f.jugadas.length >= u + ENTRE_OFERTAS; };

// Lo que ve cada jugador. Nunca salen tokens, hashes ni nada del otro salvo el apodo.
export function vista(f, lugar, ahora) {
  const otro = 1 - lugar, vencida = f.estado === 'espera' && ahora > ms(f.vence), visto = ausenteDesde(f, otro);
  return {
    version: f.version, numero: f.numero, estado: vencida ? 'vencida' : f.estado,
    codigo: f.estado === 'espera' ? f.codigo : null, vence: f.estado === 'espera' ? ms(f.vence) : null,
    yo: colorDe(f, lugar), apodo: f['apodo' + lugar],
    rival: f['hash' + otro] ? { apodo: f['apodo' + otro], conectado: ahora - ms(f['visto' + otro]) < CONECTADO } : null,
    js: f.jugadas, turno: turnoDe(f),
    reloj: f.reloj, relojes: relojes(f, ahora), relojAnda: anda(f),
    oferta: f.oferta === null ? null : f.oferta === lugar ? 'yo' : 'rival',
    puedeOfrecer: f.estado === 'jugando' && f.oferta === null && puedeOfrecer(f, lugar),
    reclamarEn: f.estado === 'jugando' && !anda(f) ? Math.max(0, visto + AUSENTE - ahora) : null,
    revancha: { yo: f['revancha' + lugar], rival: f['revancha' + otro] },
    fin: f.estado === 'fin' ? { tipo: f.fin_tipo, ...(f.fin_gana === null ? {} : { gana: f.fin_gana }) } : null,
  };
}
