// Pasa el progreso de un aparato a otro con un código de texto. No usa ningún servidor.
export const ENLACE = ''; // dirección de la web, cuando esté publicada
export const WEB = /(^|\.)vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) && !new URLSearchParams(location.search).has('artefacto');
const PRE = 'JAR1.', mia = k => k === 'sala-ajedrez-jugadores' || /^sala-ajedrez(-[\w-]+)?$/.test(k);
const flujo = async (b, F) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(F)).arrayBuffer());
export async function empacar() {
  const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!mia(k)) continue; const v = JSON.parse(localStorage.getItem(k)); if (v?.hist) v.hist.forEach(h => { delete h.rep; }); o[k] = v; } } catch {}
  const z = await flujo(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('gzip')); let s = ''; for (const c of z) s += String.fromCharCode(c); return PRE + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function abrirPaquete(t) {
  try {
    t = t.replace(/\s/g, ''); if (!t.startsWith(PRE) || t.length > 2e6) return null; const s = atob(t.slice(PRE.length).replace(/-/g, '+').replace(/_/g, '/')), z = Uint8Array.from(s, c => c.charCodeAt(0)), o = JSON.parse(new TextDecoder().decode(await flujo(z, new DecompressionStream('gzip'))));
    const K = Object.keys(o).filter(k => mia(k) && o[k] && typeof o[k] === 'object'), P = K.filter(k => k !== 'sala-ajedrez-jugadores'); if (!P.length) return null;
    const U = o['sala-ajedrez-jugadores']; if (U && (!Array.isArray(U.L) || !U.L.every(x => typeof x?.id === 'string' && typeof x?.n === 'string'))) return null;
    const lec = P.reduce((a, k) => a + Object.keys(o[k].lec || {}).length, 0), par = P.reduce((a, k) => a + (o[k].hist?.length || 0), 0); return { o, K, resumen: `${P.length} ${P.length > 1 ? 'jugadores' : 'jugador'}, ${lec} ${lec === 1 ? 'lección' : 'lecciones'} y ${par} ${par === 1 ? 'partida' : 'partidas'}` };
  } catch { return null; }
}
export function traerProgreso({ o, K }) {
  const antes = {}; try { for (const k of Object.keys(localStorage).filter(mia)) { antes[k] = localStorage.getItem(k); localStorage.removeItem(k); } for (const k of K) localStorage.setItem(k, JSON.stringify(o[k])); return true; }
  catch { try { for (const k in antes) localStorage.setItem(k, antes[k]); } catch {} return false; }
}
