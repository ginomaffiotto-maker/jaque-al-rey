// Versión liviana de una ficha: une los vértices iguales y saca los triángulos que casi no se notan.
import * as THREE from 'three';
import { MeshoptSimplifier as MS } from './simplificar.js'; // meshoptimizer 1.3, licencia MIT, © Arseny Kapoulkine
await MS.ready?.catch?.(() => {});
const hechas = new WeakMap();
export function aligerar(g, tri) {
  const dada = hechas.get(g)?.[tri]; if (dada) return dada; let q = g;
  try { q = hacer(g, tri); } catch (e) { console.warn('No se pudo aligerar una ficha', e); }
  const c = hechas.get(g) || {}; c[tri] = q; hechas.set(g, c); return q;
}
function hacer(g, tri) {
  if (!MS.supported) return g; const p = g.attributes.position.array, nor = g.attributes.normal.array, ac = g.attributes.aAc?.array, orig = g.index?.array, nv = p.length / 3, W = 3 + (ac ? 3 : 0);
  // unir vértices: misma posición, normal y tela
  const T = 1 << Math.ceil(Math.log2(nv * 2)), tabla = new Int32Array(T).fill(-1), a = new Uint32Array(nv), P = [], X = []; let n = 0; const Q = (x, e) => Math.round(x * e) | 0;
  for (let i = 0; i < nv; i++) {
    const i3 = i * 3, x = Q(p[i3], 5000), y = Q(p[i3 + 1], 5000), z = Q(p[i3 + 2], 5000), u = Q(nor[i3], 12), v = Q(nor[i3 + 1], 12), w = Q(nor[i3 + 2], 12), t = ac ? Q(ac[i3], 4) + Q(ac[i3 + 1], 4) * 5 + Q(ac[i3 + 2], 4) * 25 : 0;
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(u * 625 + v * 25 + w, 2654435761 | 0) ^ Math.imul(t, 97531); h = (h ^ h >>> 15) & T - 1;
    for (; ; h = h + 1 & T - 1) { const j = tabla[h]; if (j < 0) { tabla[h] = n; a[i] = n++; P.push(x, y, z, u, v, w, t); X.push(i); break; } const k = j * 7; if (P[k] === x && P[k + 1] === y && P[k + 2] === z && P[k + 3] === u && P[k + 4] === v && P[k + 5] === w && P[k + 6] === t) { a[i] = j; break; } }
  }
  const pos = new Float32Array(n * 3), at = new Float32Array(n * W); X.forEach((i, j) => { for (let k = 0; k < 3; k++) { pos[j * 3 + k] = p[i * 3 + k]; at[j * W + k] = nor[i * 3 + k]; if (ac) at[j * W + 3 + k] = ac[i * 3 + k]; } });
  const L = []; const m = orig ? orig.length : nv; for (let i = 0; i < m; i += 3) { const [b, c, d] = [0, 1, 2].map(k => a[orig ? orig[i + k] : i + k]); if (b !== c && c !== d && b !== d) L.push(b, c, d); }
  const ind = new Uint32Array(L); if (ind.length / 3 <= tri) return g;
  const [fin] = MS.simplifyWithUpdate(ind, pos, 3, at, W, [.5, .5, .5, ...(ac ? [.6, .6, .6] : [])], null, tri * 3, .03, ['Permissive', 'Prune']);
  const corto = ind.slice(0, fin), [mapa, cuantos] = MS.compactMesh(corto), pp = new Float32Array(cuantos * 3), nn = new Float32Array(cuantos * 3), aa = ac && new Float32Array(cuantos * 3);
  for (let i = 0; i < n; i++) { const j = mapa[i]; if (j === undefined || j >= cuantos) continue; const l = Math.hypot(at[i * W], at[i * W + 1], at[i * W + 2]) || 1; for (let k = 0; k < 3; k++) { pp[j * 3 + k] = pos[i * 3 + k]; nn[j * 3 + k] = at[i * W + k] / l; if (aa) aa[j * 3 + k] = Math.max(0, Math.min(1, at[i * W + 3 + k])); } }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(pp, 3)); s.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); if (aa) s.setAttribute('aAc', new THREE.BufferAttribute(aa, 3)); s.setIndex(new THREE.BufferAttribute(cuantos < 65536 ? new Uint16Array(corto) : corto, 1)); return s;
}
