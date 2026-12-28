// Código QR propio: texto en bytes (UTF-8), corrección M, versiones 1 a 20 (hasta 666 bytes).
const POR = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26]; // corrección por bloque
const BLO = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16]; // bloques
const mult = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >> 7) * 0x11d; z ^= (y >> i & 1) * x; } return z; };
const MASC = [(f, c) => (f + c) % 2, f => f % 2, (f, c) => c % 3, (f, c) => (f + c) % 3, (f, c) => ((f >> 1) + Math.floor(c / 3)) % 2, (f, c) => f * c % 2 + f * c % 3, (f, c) => (f * c % 2 + f * c % 3) % 2, (f, c) => ((f + c) % 2 + f * c % 3) % 2];
const crudos = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r >> 3; };

export function qrMatriz(texto) { // → filas de true/false
  const dat = new TextEncoder().encode(texto); let v = 1, cap;
  for (; ; v++) { if (v > 20) throw new Error('El texto es muy largo para un QR'); cap = crudos(v) - POR[v - 1] * BLO[v - 1]; if (dat.length + (v < 10 ? 2 : 3) <= cap) break; }
  const bits = [], pon = (x, n) => { while (n--) bits.push(x >> n & 1); };
  pon(4, 4); pon(dat.length, v < 10 ? 8 : 16); for (const b of dat) pon(b, 8);
  pon(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const pal = []; for (let i = 0; i < bits.length; i += 8) pal.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let x = 0xec; pal.length < cap; x ^= 0xfd) pal.push(x);
  // Corrección de errores (Reed-Solomon) y bloques intercalados
  const ne = POR[v - 1], nb = BLO[v - 1], corto = Math.floor(cap / nb), cortos = nb - cap % nb, gen = Array(ne).fill(0); gen[ne - 1] = 1;
  for (let i = 0, r = 1; i < ne; i++, r = mult(r, 2)) for (let j = 0; j < ne; j++) gen[j] = mult(gen[j], r) ^ (gen[j + 1] || 0);
  const D = [], C = []; let k = 0;
  for (let i = 0; i < nb; i++) {
    const d = pal.slice(k, k += corto + (i >= cortos)), r = Array(ne).fill(0);
    for (const b of d) { const x = b ^ r.shift(); r.push(0); gen.forEach((g, j) => { r[j] ^= mult(g, x); }); }
    D.push(d); C.push(r);
  }
  const todo = [];
  for (let i = 0; i <= corto; i++) for (const d of D) if (i < d.length) todo.push(d[i]);
  for (let i = 0; i < ne; i++) for (const c of C) todo.push(c[i]);
  // Dibujos fijos
  const n = 17 + 4 * v, M = Array.from({ length: n }, () => Array(n).fill(false)), F = M.map(f => [...f]);
  const fijo = (f, c, x) => { if (f >= 0 && c >= 0 && f < n && c < n) { M[f][c] = !!x; F[f][c] = true; } };
  for (let i = 0; i < n; i++) { fijo(6, i, i % 2 === 0); fijo(i, 6, i % 2 === 0); }
  for (const [f, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); fijo(f + y, c + x, d !== 2 && d !== 4); }
  if (v > 1) {
    const q = Math.floor(v / 7) + 2, paso = Math.ceil((v * 4 + 4) / (q * 2 - 2)) * 2, P = [6]; for (let i = 0; i < q - 1; i++) P.splice(1, 0, n - 7 - i * paso);
    P.forEach((f, i) => P.forEach((c, j) => { if ((!i && !j) || (!i && j === q - 1) || (i === q - 1 && !j)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) fijo(f + y, c + x, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  }
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const x = b >> i & 1, p = n - 11 + i % 3, q = Math.floor(i / 3); fijo(p, q, x); fijo(q, p, x); } }
  const formato = m => { // nivel M = 00
    let r = m; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const b = (m << 10 | r) ^ 0x5412, x = i => b >> i & 1;
    for (let i = 0; i < 6; i++) fijo(i, 8, x(i)); fijo(7, 8, x(6)); fijo(8, 8, x(7)); fijo(8, 7, x(8)); for (let i = 9; i < 15; i++) fijo(8, 14 - i, x(i));
    for (let i = 0; i < 8; i++) fijo(8, n - 1 - i, x(i)); for (let i = 8; i < 15; i++) fijo(n - 15 + i, 8, x(i)); fijo(n - 8, 8, 1);
  };
  formato(0);
  let i = 0;
  for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c = 5; for (let k = 0; k < n; k++) for (const x of [c, c - 1]) { const f = (c + 1 & 2) ? k : n - 1 - k; if (!F[f][x] && i < todo.length * 8) { M[f][x] = !!(todo[i >> 3] >> (7 - (i & 7)) & 1); i++; } } }
  // Máscara con menos castigo
  const cambiar = m => { for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) if (!F[f][c] && !MASC[m](f, c)) M[f][c] = !M[f][c]; };
  const castigo = () => {
    let p = 0, neg = 0;
    for (const T of [M, M[0].map((_, c) => M.map(f => f[c]))]) for (const f of T) { const s = f.map(Number).join(''); for (const g of s.match(/0{5,}|1{5,}/g) || []) p += g.length - 2; for (const q of ['10111010000', '00001011101']) for (let k = s.indexOf(q); k >= 0; k = s.indexOf(q, k + 1)) p += 40; }
    for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) { neg += M[f][c]; if (f && c && M[f][c] === M[f - 1][c] && M[f][c] === M[f][c - 1] && M[f][c] === M[f - 1][c - 1]) p += 3; }
    return p + Math.floor(Math.abs(neg / n / n - .5) * 20) * 10;
  };
  let mejor = 0, menos = Infinity;
  for (let m = 0; m < 8; m++) { cambiar(m); formato(m); const p = castigo(); if (p < menos) { menos = p; mejor = m; } cambiar(m); }
  cambiar(mejor); formato(mejor); return M;
}
// SVG listo para insertar; toma el tamaño de su contenedor. El margen de 4 es necesario para que se lea.
export function qrSVG(texto) {
  const M = qrMatriz(texto), t = M.length + 8; let d = '';
  M.forEach((f, y) => { for (let x = 0; x < f.length; x++) if (f[x]) { const i = x; while (f[x + 1]) x++; d += `M${i + 4} ${y + 4}h${x - i + 1}v1h-${x - i + 1}z`; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="100%" shape-rendering="crispEdges" role="img" aria-label="Código QR de la invitación"><path fill="#fff" d="M0 0h${t}v${t}H0z"/><path d="${d}"/></svg>`;
}
