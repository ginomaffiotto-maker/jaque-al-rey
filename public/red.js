// Partidas en línea: habla con la función `partida`. Sin interfaz y sin secretos.
// Los pedidos van como texto simple y sin encabezados propios para que el navegador no haga una consulta previa.
const LUGAR = 'jaque-linea', NADIE = () => {};
let URL_FN = 'https://stmelxtojwfjgvimvhhq.supabase.co/functions/v1/partida';
export const configurar = o => { if (o.url) URL_FN = o.url; }; // solo para pruebas

export class ErrorRed extends Error { constructor(codigo, mensaje, estado) { super(mensaje); this.codigo = codigo; this.estado = estado; } }
const SIN_RED = 'No hay conexión. Fijate si tenés internet.', PERDIDA = ['no_existe', 'token'];

export const sesionGuardada = () => { try { const s = JSON.parse(localStorage.getItem(LUGAR)); return s?.id && s.token ? s : null; } catch { return null; } };
const guardar = s => { try { localStorage.setItem(LUGAR, JSON.stringify(s)); } catch {} };
export const olvidar = () => { try { localStorage.removeItem(LUGAR); } catch {} };

const casilla = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
export const aUci = m => casilla(m & 127) + casilla((m >> 7) & 127) + ['', '', 'n', 'b', 'r', 'q'][(m >> 14) & 7]; // jugada del motor → "e2e4"
const dormir = t => new Promise(r => setTimeout(r, t));
const alAzar = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_');

// Hora del servidor: se queda con la medida de menor demora de los últimos 60 s
let desfase = 0, demora = Infinity, medida = 0;
export const ahoraServidor = () => Date.now() + desfase;
async function pedir(cuerpo, { corte, tope = 15000 } = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), tope), parar = () => c.abort(); corte?.addEventListener('abort', parar);
  const t0 = Date.now(); let r, j;
  try { r = await fetch(URL_FN, { method: 'POST', body: JSON.stringify(cuerpo), signal: c.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }); j = await r.json(); }
  catch { throw new ErrorRed('sin_red', SIN_RED); }
  finally { clearTimeout(t); corte?.removeEventListener('abort', parar); }
  const t1 = Date.now();
  if (j.ahora) { const d = t1 - t0 - (j.ahora - j.recibido); if (d <= demora || t1 - medida > 60000 || t1 < medida) { demora = d; medida = t1; desfase = (j.recibido - t0 + j.ahora - t1) / 2; } }
  if (j.error) throw new ErrorRed(j.error.codigo, j.error.mensaje, j.estado);
  if (!r.ok || !j.ahora) throw new ErrorRed('servidor', 'El servidor no responde. Probá de nuevo en un ratito.');
  j.estado && (j.estado.al = j.ahora);
  return j;
}
const pasajero = e => e.codigo === 'sin_red' || e.codigo === 'servidor';
async function insistir(cuerpo, veces, o) { for (let i = 1; ; i++) try { return await pedir(cuerpo, o); } catch (e) { if (!pasajero(e) || i >= veces || o?.corte?.aborted) throw e; await dormir(Math.min(5000, 400 * 2 ** (i - 1))); } }
const limpio = c => String(c ?? '').toUpperCase().replace(/[\s-]/g, '');

// → sesion {id, token, codigo, rol}. color: 'blancas' | 'negras' | 'azar'; reloj: 'no' | '5+3' | '10' | '15+10'
export async function crear({ apodo, color = 'azar', reloj = 'no' } = {}) {
  const { sesion } = await pedir({ accion: 'crear', apodo, color, reloj, variante: 'clasico' }); guardar(sesion); return sesion;
}
// → {codigo, apodo, reloj, variante, yo: 0|8 (mi color si entro), vence}
export async function verInvitacion(codigo) { return (await insistir({ accion: 'ver', codigo: limpio(codigo) }, 3)).invitacion; }
export async function unirse(codigo, apodo) {
  codigo = limpio(codigo); const g = sesionGuardada();
  if (g?.codigo === codigo) { if (g.rol === 'invitado') return g; throw new ErrorRed('propia', 'Esta invitación es tuya. Mandásela a la otra persona.'); }
  const { sesion } = await insistir({ accion: 'unirse', codigo, apodo, intento: alAzar() }, 4); guardar(sesion); return sesion;
}

export function conectar(sesion, alCambiar = NADIE) {
  const cred = { id: sesion.id, token: sesion.token };
  let E = null, viva = true, conexion = 'conectando', corte = null, vuelta = 0, fallas = 0, movida = Date.now(), despertar = NADIE, cola = Promise.resolve();
  const oculta = () => typeof document !== 'undefined' && document.hidden;
  const avisar = () => { if (viva) try { alCambiar({ ...E, conexion }); } catch (e) { console.error(e); } };
  const recibir = s => { // nunca vuelve atrás: descarta respuestas viejas que llegan tarde
    if (!s || !viva || (E && (s.version < E.version || (s.version === E.version && s.al < E.al)))) return;
    const antes = E && JSON.stringify([E.version, E.estado, E.rival, conexion]), cambio = !E || s.version !== E.version;
    if (cambio) movida = Date.now();
    if (s.estado === 'espera' || s.estado === 'vencida') s.relojes = null; // todavía no hay tiempos
    s.jugadas = s.js.map(aUci); E = s; conexion = 'ok'; fallas = 0;
    if (antes !== JSON.stringify([E.version, E.estado, E.rival, conexion])) avisar();
  };
  const terminar = e => { const s = sesionGuardada(); if (s?.id === cred.id) olvidar(); E = { ...E, estado: 'borrada', error: e.message }; conexion = 'cortada'; avisar(); cerrar(); };
  const siesta = t => new Promise(r => { const k = setTimeout(r, t); despertar = () => { clearTimeout(k); r(); }; });
  // Sin novedades hace rato: cada vez pregunta menos, para no gastar la cuota gratis
  const pausa = () => {
    const q = Date.now() - movida;
    if (E.estado === 'vencida') return 60000;
    if (oculta()) return q > 1800000 ? 120000 : 25000;
    if (E.estado === 'fin') return E.fin?.tipo === 'cancelada' ? 60000 : q < 180000 ? 0 : q < 1200000 ? 20000 : 120000;
    return E.relojAnda || q < 300000 ? 0 : q < 1800000 ? 10000 : 30000;
  };
  async function girar(yo) {
    while (viva && yo === vuelta) {
      corte = new AbortController(); const t0 = Date.now();
      try {
        if (E && oculta()) { const { latido } = await pedir({ accion: 'latido', ...cred }, { corte: corte.signal }); if (latido.version !== E.version || JSON.stringify(latido.rival) !== JSON.stringify(E.rival)) recibir((await pedir({ accion: 'estado', ...cred }, { corte: corte.signal })).estado); else if (conexion !== 'ok') { conexion = 'ok'; avisar(); } fallas = 0; }
        else recibir((await pedir({ accion: 'estado', ...cred, ...(E && conexion === 'ok' ? { espera: true, version: E.version } : {}) }, { corte: corte.signal, tope: 30000 })).estado);
        if (viva && yo === vuelta && E) await siesta(Math.max(pausa(), 300 - (Date.now() - t0)));
      } catch (e) {
        if (!viva || yo !== vuelta) return;
        if (PERDIDA.includes(e.codigo)) return terminar(e);
        // Un corte suelto es normal (el servidor recicla procesos): se avisa recién a la segunda falla
        if (++fallas > 1 && conexion !== 'reconectando') { conexion = 'reconectando'; avisar(); }
        await siesta(fallas === 1 ? 300 : Math.min(15000, 1000 * 2 ** (fallas - 2)));
      }
    }
  }
  const arrancar = () => { if (!viva) return; vuelta++; corte?.abort(); despertar(); girar(vuelta); };
  const volver = () => { if (!oculta()) { demora = Infinity; arrancar(); } }; // tras dormir, se vuelve a medir la hora
  const hacer = (accion, datos) => { // de a una por vez, en orden; reintentar es seguro: el servidor reconoce lo ya hecho
    const r = cola.then(async () => {
      if (!viva) throw new ErrorRed('cerrada', 'La partida está cerrada.');
      if (!E) recibir((await insistir({ accion: 'estado', ...cred }, 3)).estado);
      try { recibir((await insistir({ accion, ...cred, numero: E.numero, ...datos() }, 7)).estado); arrancar(); return { ...E, conexion }; }
      catch (e) { recibir(e.estado); if (PERDIDA.includes(e.codigo)) terminar(e); throw e; }
    });
    cola = r.catch(NADIE); return r;
  };
  const eventos = [['document', 'visibilitychange'], ['window', 'online'], ['window', 'pageshow']];
  for (const [o, n] of eventos) globalThis[o]?.addEventListener(n, volver);
  function cerrar() { viva = false; vuelta++; corte?.abort(); despertar(); for (const [o, n] of eventos) globalThis[o]?.removeEventListener(n, volver); }
  arrancar();
  return {
    mover: j => { const uci = typeof j === 'number' ? aUci(j) : String(j).toLowerCase(), n = E?.js.length, num = E?.numero; return hacer('mover', () => ({ uci, n: n ?? E.js.length, numero: num ?? E.numero })); },
    abandonar: () => hacer('abandonar', () => ({})),
    ofrecerTablas: () => hacer('ofrecer', () => ({})),
    responderTablas: acepta => hacer('responder', () => ({ acepta: !!acepta })),
    revancha: (acepta = true) => hacer('revancha', () => ({ acepta: !!acepta })),
    reclamar: () => hacer('reclamar', () => ({})),
    cerrar, // deja de preguntar; la sesión queda guardada para volver
    // ms que le quedan ahora a un color (0 blancas, 8 negras); null sin reloj
    queda: c => !E?.relojes ? null : Math.max(0, E.relojes[c] - (E.relojAnda && E.turno === c ? Math.max(0, ahoraServidor() - E.al) : 0)),
    // ms que faltan para poder reclamar si el rival no da señales; null si no corresponde
    faltaReclamar: () => E?.reclamarEn == null ? null : Math.max(0, E.reclamarEn - Math.max(0, ahoraServidor() - E.al)),
    get estado() { return E && { ...E, conexion }; },
  };
}
