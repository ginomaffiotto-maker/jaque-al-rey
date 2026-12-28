// Función `partida`: une el manejador con la base por REST, usando la clave de servicio del entorno.
// @ts-nocheck
import { crearManejador } from './manejador.js';

const URL_BASE = Deno.env.get('SUPABASE_URL') + '/rest/v1/';
const CLAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;
const CAB = { apikey: CLAVE, 'Content-Type': 'application/json', ...(CLAVE.startsWith('ey') ? { Authorization: 'Bearer ' + CLAVE } : {}) };

async function rest(ruta, method = 'GET', cuerpo, prefer) {
  const r = await fetch(URL_BASE + ruta, { method, headers: { ...CAB, ...(prefer ? { Prefer: prefer } : {}) }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo), signal: AbortSignal.timeout(8000) });
  if (r.status === 409) { await r.body?.cancel(); return null; }
  const t = await r.text(); if (!r.ok) throw new Error('base ' + r.status + ' ' + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
const e = encodeURIComponent, una = r => r?.[0] ?? null;
const db = {
  leer: async id => una(await rest(`partidas?id=eq.${e(id)}`)),
  leerCodigo: async c => una(await rest(`partidas?codigo=eq.${e(c)}`)),
  version: async id => una(await rest(`partidas?id=eq.${e(id)}&select=version`))?.version,
  insertar: async f => una(await rest('partidas', 'POST', f, 'return=representation')),
  actualizar: async (id, version, x, filtro) => una(await rest(`partidas?id=eq.${e(id)}&version=eq.${version}${filtro ? `&${filtro[0]}=lte.${e(filtro[1])}` : ''}`, 'PATCH', { ...x, version: version + 1 }, 'return=representation')),
  tocar: (id, campo, iso) => rest(`partidas?id=eq.${e(id)}`, 'PATCH', { [campo]: iso }, 'return=minimal'),
  limite: (clave, seg, max) => rest('rpc/sumar_intento', 'POST', { p_clave: clave, p_segundos: seg, p_max: max }),
  limpiar: () => rest('rpc/limpiar_partidas', 'POST', {}),
};
const manejar = crearManejador({ db, secreto: CLAVE });
// cf-connecting-ip lo pone la entrada de Supabase; x-forwarded-for lo puede inventar cualquiera
Deno.serve(req => manejar(req, req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ?? '?'));
