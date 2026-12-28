// Pedidos HTTP de la partida. La base llega de afuera, así se prueba igual en local.
import { ACCIONES, AUSENTE, Falla, RELOJES, bandera, colorDe, faltaBandera, nueva, sanear, vista } from './logica.js';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0 O 1 I L
const CABEZAS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Access-Control-Max-Age': '86400', 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const texto = new TextEncoder(), dormir = t => new Promise(r => setTimeout(r, t));
const hash = async t => b64(await crypto.subtle.digest('SHA-256', texto.encode(t)));
const igual = (a, b) => { if (!a || !b || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return !x; };
const alAzar = n => b64(crypto.getRandomValues(new Uint8Array(n)));
function codigoNuevo() { let o = ''; while (o.length < 6) for (const x of crypto.getRandomValues(new Uint8Array(12))) if (x < 248 && o.length < 6) o += LETRAS[x % 31]; return o; }

// db: leer(id) leerCodigo(c) version(id) insertar(f) actualizar(id, version, cambios, filtro?) tocar(id, campo, iso) limite(clave, seg, max) limpiar()
export function crearManejador({ db, secreto, hora = Date.now, esperaMax = 15000, pausa = 1000 }) {
  let llave;
  const hmac = async t => b64(await crypto.subtle.sign('HMAC', await (llave ??= crypto.subtle.importKey('raw', texto.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])), texto.encode(t)));
  const limite = async (ip, que, seg, max) => { if (!await db.limite(que + ':' + await hmac('ip|' + ip), seg, max)) throw new Falla('muchos'); };

  async function operar(id, token, accion, d, momento) {
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id) || typeof token !== 'string' || token.length > 100) throw new Falla('datos');
    const h = await hash(token);
    for (let i = 0; i < 6; i++) {
      let f = await db.leer(id); if (!f) throw new Falla('no_existe');
      const lugar = igual(h, f.hash0) ? 0 : igual(h, f.hash1) ? 1 : -1; if (lugar < 0) throw new Falla('token');
      // La hora de la jugada es la de llegada del pedido, no la de después de leer la base
      const ahora = momento ?? hora(), visto = 'visto' + lugar, iso = new Date(ahora).toISOString();
      const caida = bandera(f, ahora);
      if (caida) { f = await db.actualizar(id, f.version, { ...caida, [visto]: iso }); if (!f) continue; }
      let x;
      try { x = ACCIONES[accion](f, lugar, d, ahora); } catch (e) { if (e instanceof Falla) e.vista = vista(f, lugar, hora()); throw e; }
      if (x) {
        // Al reclamar, si el rival dio señales justo ahora, no vale
        const filtro = accion === 'reclamar' ? ['visto' + (1 - lugar), new Date(ahora - AUSENTE).toISOString()] : null;
        f = await db.actualizar(id, f.version, { ...x, [visto]: iso }, filtro); if (!f) { await dormir(20 + Math.random() * 60); continue; }
      } else if (ahora - Date.parse(f[visto] ?? 0) > 20000) { await db.tocar(id, visto, iso); f = { ...f, [visto]: iso }; }
      return { f, lugar };
    }
    throw new Falla('servidor');
  }

  async function atender(d, ip, recibido) {
    if (d.accion === 'crear') {
      const reloj = d.reloj ?? 'no';
      if (!Object.hasOwn(RELOJES, reloj) || !['blancas', 'negras', 'azar'].includes(d.color ?? 'azar') || (d.variante ?? 'clasico') !== 'clasico') throw new Falla('datos');
      await limite(ip, 'crear10', 600, 20); await limite(ip, 'crear24', 86400, 100);
      if (!await db.limite('crear:todos', 86400, 3000)) throw new Falla('muchos');
      await db.limpiar().catch(() => {});
      const token = alAzar(32), blancas = d.color === 'blancas' ? 0 : d.color === 'negras' ? 1 : crypto.getRandomValues(new Uint8Array(1))[0] & 1, a = hora();
      for (let i = 0; i < 5; i++) {
        const f = await db.insertar({ codigo: codigoNuevo(), reloj, apodo0: sanear(d.apodo), hash0: await hash(token), blancas, visto0: new Date(a).toISOString(), creada: new Date(a).toISOString(), cambiada: new Date(a).toISOString(), vence: new Date(a + 1800000).toISOString() });
        if (f) return { sesion: { id: f.id, token, codigo: f.codigo, rol: 'anfitrion' }, estado: vista(f, 0, hora()) };
      }
      throw new Falla('servidor');
    }
    if (d.accion === 'ver' || d.accion === 'unirse') {
      await limite(ip, 'codigo', 600, 40);
      const codigo = String(d.codigo ?? '').toUpperCase().replace(/[\s-]/g, '');
      if (!/^[A-HJKMNP-Z2-9]{6}$/.test(codigo)) throw new Falla('codigo');
      const f = await db.leerCodigo(codigo); if (!f || (f.estado === 'fin' && f.fin_tipo === 'cancelada')) throw new Falla('codigo');
      let token = alAzar(32);
      if (d.accion === 'unirse' && typeof d.intento === 'string' && /^[\w-]{22,64}$/.test(d.intento)) {
        // El token sale de un secreto del servidor y un número al azar del cliente: si la respuesta se perdió, el reintento recupera el mismo lugar
        token = await hmac('token|' + f.id + '|' + d.intento);
        if (igual(await hash(token), f.hash1)) return { sesion: { id: f.id, token, codigo, rol: 'invitado' }, estado: vista(f, 1, hora()) };
      }
      if (f.estado !== 'espera') throw new Falla('codigo_usado');
      if (hora() > Date.parse(f.vence)) throw new Falla('codigo_vencido');
      if (d.accion === 'ver') return { invitacion: { codigo, apodo: f.apodo0, reloj: f.reloj, variante: 'clasico', yo: colorDe(f, 1), vence: Date.parse(f.vence) } };
      const a = hora(), g = await db.actualizar(f.id, f.version, { ...nueva(f.reloj, a), apodo1: sanear(d.apodo), hash1: await hash(token), visto1: new Date(a).toISOString() });
      if (!g) throw new Falla('codigo_usado');
      return { sesion: { id: g.id, token, codigo, rol: 'invitado' }, estado: vista(g, 1, hora()) };
    }
    if (typeof d.accion !== 'string' || !Object.hasOwn(ACCIONES, d.accion)) throw new Falla('datos');
    let { f, lugar } = await operar(d.id, d.token, d.accion, d, d.accion === 'mover' ? recibido : undefined);
    if (d.accion === 'latido') { const v = vista(f, lugar, hora()); return { latido: { version: v.version, rival: v.rival } }; }
    if (d.accion === 'estado' && d.espera === true && (f.estado !== 'espera' || hora() < Date.parse(f.vence))) {
      // Espera acá adentro hasta que algo cambie: un solo pedido en vez de muchos
      const hasta = Math.min(hora() + esperaMax, hora() + faltaBandera(f, hora()) + 30);
      while (f.version === d.version && hora() < hasta) {
        await dormir(Math.max(1, Math.min(pausa, hasta - hora())));
        if (hora() >= hasta || await db.version(d.id) !== f.version) { ({ f, lugar } = await operar(d.id, d.token, 'estado', d)); break; }
      }
    }
    return { estado: vista(f, lugar, hora()) };
  }

  return async function (req, ip) {
    const recibido = hora(), dar = (http, o) => new Response(JSON.stringify({ ...o, recibido, ahora: hora() }), { status: http, headers: CABEZAS });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CABEZAS });
    if (req.method === 'GET') return dar(200, { ok: true });
    try {
      if (req.method !== 'POST' || +(req.headers.get('content-length') ?? 0) > 2000) throw new Falla('datos');
      const crudo = await req.text(); if (crudo.length > 2000) throw new Falla('datos');
      let d; try { d = JSON.parse(crudo); } catch { throw new Falla('datos'); }
      if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Falla('datos');
      return dar(200, await atender(d, ip, recibido));
    } catch (e) {
      const x = e instanceof Falla ? e : new Falla('servidor');
      if (x !== e) console.error('partida:', e?.message); // nunca el pedido: lleva el token
      return dar(x.http, { error: { codigo: x.codigo, mensaje: x.message }, ...(x.vista ? { estado: x.vista } : {}) });
    }
  };
}
