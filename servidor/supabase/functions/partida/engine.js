// Motor de ajedrez propio: reglas completas, búsqueda y niveles.
// Se usa en la página (reglas) y como Web Worker (pensar sin trabar el dibujo).
self.Ajedrez = (() => {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, NEGRO = 8;
  const LETRAS = '.PNBRQK..pnbrqk';
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const DN = [-33, -31, -18, -14, 14, 18, 31, 33], DB = [-17, -15, 15, 17], DR = [-16, -1, 1, 16], DK = [...DB, ...DR];
  const INICIAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const CAPT = 1, PASO = 2, ENROQUE = 4, DOBLE = 8;
  // jugada: de | a<<7 | corona<<14 | marcas<<17 | comida<<21
  const de = m => m & 127, a = m => (m >> 7) & 127, corona = m => (m >> 14) & 7, marcas = m => (m >> 17) & 15, comida = m => (m >> 21) & 15;
  const nombre = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
  const casilla = n => n.charCodeAt(0) - 97 + (n.charCodeAt(1) - 49) * 16;

  // Tablas por casilla, vistas desde las blancas (fila 8 primero)
  const T = {
    1: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
    2: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
    3: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
    4: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
    5: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
    6: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
    7: [-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50],
  };
  const pst = (t, s, negra) => T[t][(negra ? s >> 4 : 7 - (s >> 4)) * 8 + (s & 7)];

  // Huellas de posición (para repeticiones y memoria de búsqueda)
  let semilla = 20261227;
  const azar32 = () => { semilla ^= semilla << 13; semilla ^= semilla >>> 17; semilla ^= semilla << 5; return semilla | 0; };
  const Z1 = Int32Array.from({ length: 2048 }, azar32), Z2 = Int32Array.from({ length: 2048 }, azar32);
  const ZE1 = Int32Array.from({ length: 160 }, azar32), ZE2 = Int32Array.from({ length: 160 }, azar32);

  class Posicion {
    constructor(fen = INICIAL) {
      const [tab, turno, enr, paso, medio, num] = fen.split(' ');
      this.t = new Int8Array(128); this.rey = [-1, -1]; this.turno = turno === 'b' ? 8 : 0;
      this.enr = 0; this.paso = -1; this.medio = +medio || 0; this.num = +num || 1; this.pila = [];
      let f = 7, c = 0;
      for (const x of tab) {
        if (x === '/') { f--; c = 0; } else if (x >= '1' && x <= '8') c += +x;
        else { const p = LETRAS.indexOf(x), s = f * 16 + c++; this.t[s] = p; if ((p & 7) === K) this.rey[p >> 3] = s; }
      }
      for (const x of enr || '-') this.enr |= { K: 1, Q: 2, k: 4, q: 8 }[x] || 0;
      if (paso && paso !== '-') this.paso = casilla(paso);
      this.h1 = this.h2 = 0;
      for (let s = 0; s < 128; s++) if (!(s & 0x88) && this.t[s]) this.x(this.t[s], s);
      this.xe();
    }
    x(p, s) { this.h1 ^= Z1[p * 128 + s]; this.h2 ^= Z2[p * 128 + s]; }
    xe() { const e = this.paso < 0 ? 0 : 32 + (this.paso & 7); this.h1 ^= ZE1[this.enr] ^ ZE1[e + 1] ^ (this.turno ? ZE1[150] : 0); this.h2 ^= ZE2[this.enr] ^ ZE2[e + 1] ^ (this.turno ? ZE2[150] : 0); }
    fen() {
      let o = '';
      for (let f = 7; f >= 0; f--) { let v = 0; for (let c = 0; c < 8; c++) { const p = this.t[f * 16 + c]; if (p) { o += (v || '') + LETRAS[p]; v = 0; } else v++; } o += (v || '') + (f ? '/' : ''); }
      return `${o} ${this.turno ? 'b' : 'w'} ${['K', 'Q', 'k', 'q'].filter((_, i) => this.enr >> i & 1).join('') || '-'} ${this.paso < 0 ? '-' : nombre(this.paso)} ${this.medio} ${this.num}`;
    }
    atacada(s, por) { // por: 0 blancas, 8 negras
      const t = this.t, d = por ? 16 : -16;
      let q = s + d - 1; if (!(q & 0x88) && t[q] === (P | por)) return true;
      q = s + d + 1; if (!(q & 0x88) && t[q] === (P | por)) return true;
      for (const o of DN) { q = s + o; if (!(q & 0x88) && t[q] === (N | por)) return true; }
      for (const o of DK) { q = s + o; if (!(q & 0x88) && t[q] === (K | por)) return true; }
      for (const o of DB) for (q = s + o; !(q & 0x88); q += o) if (t[q]) { if (t[q] === (B | por) || t[q] === (Q | por)) return true; break; }
      for (const o of DR) for (q = s + o; !(q & 0x88); q += o) if (t[q]) { if (t[q] === (R | por) || t[q] === (Q | por)) return true; break; }
      return false;
    }
    jaque(lado = this.turno) { const r = this.rey[lado >> 3]; return r >= 0 && this.atacada(r, lado ^ 8); }
    seudo(soloCapt = false) {
      const L = [], t = this.t, yo = this.turno, el = yo ^ 8;
      const pon = (d, h, m) => L.push(d | h << 7 | m << 17 | t[h] << 21);
      for (let s = 0; s < 120; s++) {
        if (s & 0x88) { s += 7; continue; }
        const p = t[s]; if (!p || (p & 8) !== yo) continue;
        const k = p & 7;
        if (k === P) {
          const d = yo ? -16 : 16, ult = yo ? 0 : 7, ini = yo ? 6 : 1;
          const peon = (h, m) => { if (h >> 4 === ult) for (const c of [Q, R, B, N]) L.push(s | h << 7 | c << 14 | m << 17 | t[h] << 21); else pon(s, h, m); };
          for (const o of [d - 1, d + 1]) {
            const h = s + o; if (h & 0x88) continue;
            if (t[h] && (t[h] & 8) === el) peon(h, CAPT);
            else if (h === this.paso && !t[h] && t[h - d] === (P | el)) L.push(s | h << 7 | (CAPT | PASO) << 17 | (P | el) << 21);
          }
          const h = s + d;
          if (!(h & 0x88) && !t[h] && (!soloCapt || h >> 4 === ult)) { peon(h, 0); if (!soloCapt && s >> 4 === ini && !t[h + d]) pon(s, h + d, DOBLE); }
        } else if (k === N || k === K) {
          for (const o of k === N ? DN : DK) { const h = s + o; if (h & 0x88) continue; if (!t[h]) { if (!soloCapt) pon(s, h, 0); } else if ((t[h] & 8) === el) pon(s, h, CAPT); }
          if (k === K && !soloCapt) {
            const c = yo ? this.enr >> 2 : this.enr, b = yo ? 112 : 0;
            if (c & 3 && s === b + 4 && !this.atacada(s, el)) {
              if (c & 1 && t[b + 7] === (R | yo) && !t[b + 5] && !t[b + 6] && !this.atacada(b + 5, el)) pon(s, b + 6, ENROQUE);
              if (c & 2 && t[b] === (R | yo) && !t[b + 1] && !t[b + 2] && !t[b + 3] && !this.atacada(b + 3, el)) pon(s, b + 2, ENROQUE);
            }
          }
        } else for (const o of k === B ? DB : k === R ? DR : DK) for (let h = s + o; !(h & 0x88); h += o) {
          if (!t[h]) { if (!soloCapt) pon(s, h, 0); } else { if ((t[h] & 8) === el) pon(s, h, CAPT); break; }
        }
      }
      return L;
    }
    hacer(m) { // devuelve false (y deshace) si deja al propio rey en jaque
      const t = this.t, d = de(m), h = a(m), mk = marcas(m), yo = this.turno, p = t[d];
      this.pila.push(m, this.enr, this.paso, this.medio, this.h1, this.h2);
      this.xe(); this.x(p, d);
      if (mk & CAPT) { const c = mk & PASO ? h + (yo ? 16 : -16) : h; this.x(t[c], c); t[c] = 0; }
      const q = corona(m) ? corona(m) | yo : p;
      t[d] = 0; t[h] = q; this.x(q, h);
      if ((p & 7) === K) this.rey[yo >> 3] = h;
      if (mk & ENROQUE) { const [x, y] = h > d ? [h + 1, h - 1] : [h - 2, h + 1]; this.x(t[x], x); t[y] = t[x]; t[x] = 0; this.x(t[y], y); }
      for (const s of [d, h]) this.enr &= s === 4 ? 12 : s === 116 ? 3 : s === 7 ? 14 : s === 0 ? 13 : s === 119 ? 11 : s === 112 ? 7 : 15;
      this.paso = -1;
      if (mk & DOBLE) { const e = (d + h) >> 1; for (const o of [-1, 1]) if (!(h + o & 0x88) && t[h + o] === (P | yo ^ 8)) this.paso = e; }
      this.medio = (p & 7) === P || mk & CAPT ? 0 : this.medio + 1;
      if (yo) this.num++;
      this.turno ^= 8; this.xe();
      if (this.jaque(yo)) { this.deshacer(); return false; }
      return true;
    }
    deshacer() {
      const S = this.pila, t = this.t;
      this.h2 = S.pop(); this.h1 = S.pop(); this.medio = S.pop(); this.paso = S.pop(); this.enr = S.pop();
      const m = S.pop(), d = de(m), h = a(m), mk = marcas(m);
      this.turno ^= 8; const yo = this.turno; if (yo) this.num--;
      const p = corona(m) ? P | yo : t[h];
      t[h] = 0; t[d] = p; if ((p & 7) === K) this.rey[yo >> 3] = d;
      if (mk & CAPT) t[mk & PASO ? h + (yo ? 16 : -16) : h] = comida(m);
      if (mk & ENROQUE) { const [x, y] = h > d ? [h + 1, h - 1] : [h - 2, h + 1]; t[x] = t[y]; t[y] = 0; }
      return m;
    }
    pasar() { this.pila.push(0, this.enr, this.paso, this.medio, this.h1, this.h2); this.xe(); this.paso = -1; this.turno ^= 8; this.xe(); }
    despasar() { const S = this.pila; this.h2 = S.pop(); this.h1 = S.pop(); this.medio = S.pop(); this.paso = S.pop(); this.enr = S.pop(); S.pop(); this.turno ^= 8; }
    legales() { return this.seudo().filter(m => this.hacer(m) && (this.deshacer(), true)); }
    repeticiones() { let n = 1; const S = this.pila; for (let i = S.length - 12, k = 2; i >= 0 && k <= this.medio; i -= 12, k += 2) if (S[i + 4] === this.h1 && S[i + 5] === this.h2) n++; return n; }
    pocoMaterial() {
      let menores = 0;
      for (let s = 0; s < 128; s++) if (!(s & 0x88) && this.t[s]) { const k = this.t[s] & 7; if (k === K) continue; if (k === N || k === B) menores++; else return false; }
      return menores < 2;
    }
    final() { // null si sigue; si no, {tipo, gana}
      if (!this.legales().length) return this.jaque() ? { tipo: 'mate', gana: this.turno ^ 8 } : { tipo: 'ahogado' };
      if (this.pocoMaterial()) return { tipo: 'material' };
      if (this.medio >= 100) return { tipo: 'cincuenta' };
      if (this.repeticiones() >= 3) return { tipo: 'repeticion' };
      return null;
    }
    escribir(m) { // notación en español
      const mk = marcas(m), d = de(m), h = a(m), k = this.t[d] & 7; let o;
      if (mk & ENROQUE) o = h > d ? 'O-O' : 'O-O-O';
      else {
        const L = ['', '', 'C', 'A', 'T', 'D', 'R'][k]; let extra = '';
        if (k === P) { if (mk & CAPT) extra = nombre(d)[0]; }
        else {
          const otros = this.legales().filter(x => a(x) === h && de(x) !== d && (this.t[de(x)] & 7) === k);
          if (otros.length) extra = otros.every(x => (de(x) & 7) !== (d & 7)) ? nombre(d)[0] : otros.every(x => de(x) >> 4 !== d >> 4) ? nombre(d)[1] : nombre(d);
        }
        o = L + extra + (mk & CAPT ? 'x' : '') + nombre(h) + (corona(m) ? '=' + ' .CATD'[corona(m)] : '');
      }
      this.hacer(m); if (this.jaque()) o += this.legales().length ? '+' : '#'; this.deshacer();
      return o;
    }
  }

  // ---------- Evaluación y búsqueda ----------
  const MATE = 30000;
  function evaluar(p) {
    const t = p.t; let mat = [0, 0], fase = 0, v = 0; const col = [new Int8Array(10), new Int8Array(10)], alf = [0, 0], peones = [];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const c = t[s]; if (!c) continue; const k = c & 7, n = c >> 3, g = n ? -1 : 1;
      if (k === K) continue;
      v += g * (VAL[k] + pst(k, s, n)); mat[n] += VAL[k];
      if (k !== P) fase += k === Q ? 4 : k === R ? 2 : 1; else { col[n][(s & 7) + 1]++; peones.push(s); }
      if (k === B) alf[n]++;
      if (k >= B && k <= R) { let mov = 0; for (const o of k === B ? DB : DR) for (let q = s + o; !(q & 0x88); q += o) { mov++; if (t[q]) break; } v += g * mov * 3; }
    }
    v += (alf[0] > 1 ? 30 : 0) - (alf[1] > 1 ? 30 : 0);
    for (const s of peones) {
      const n = t[s] >> 3, g = n ? -1 : 1, c = (s & 7) + 1, av = n ? 7 - (s >> 4) : s >> 4;
      if (col[n][c] > 1) v -= g * 10;
      if (!col[n][c - 1] && !col[n][c + 1]) v -= g * 12;
      let libre = true;
      for (let q = s + g * 16; !(q & 0x88) && libre; q += g * 16) for (const o of [-1, 0, 1]) if (!(q + o & 0x88) && t[q + o] === (P | (n ? 0 : 8))) libre = false;
      if (libre) v += g * av * av * (fase < 8 ? 5 : 3);
    }
    const f = Math.min(fase, 24) / 24;
    for (const n of [0, 1]) if (p.rey[n] >= 0) v += (n ? -1 : 1) * (pst(6, p.rey[n], n) * f + pst(7, p.rey[n], n) * (1 - f));
    if (fase < 10 && Math.abs(mat[0] - mat[1]) > 300 && p.rey[0] >= 0 && p.rey[1] >= 0) { // arrinconar al rey solo
      const fuerte = mat[0] > mat[1] ? 0 : 1, r = p.rey[1 - fuerte], y = p.rey[fuerte];
      const borde = Math.max(3 - (r & 7), (r & 7) - 4) + Math.max(3 - (r >> 4), (r >> 4) - 4), dist = Math.abs((r & 7) - (y & 7)) + Math.abs((r >> 4) - (y >> 4));
      v += (fuerte ? -1 : 1) * (borde * 12 + (14 - dist) * 5);
    }
    return Math.round(p.turno ? -v : v) + 8;
  }

  const TAM = 1 << 18, tk1 = new Int32Array(TAM), tk2 = new Int32Array(TAM), tm = new Int32Array(TAM), tv = new Int16Array(TAM), td = new Int8Array(TAM), tb = new Int8Array(TAM);
  let nodos = 0, tope = Infinity, corte = false, hist = new Int32Array(128 * 16), killers = [];
  const orden = (p, L, tt, ply) => {
    const v = L.map(m => m === tt ? 1e9 : comida(m) ? 1e6 + VAL[comida(m) & 7] * 10 - (p.t[de(m)] & 7) : corona(m) ? 9e5 + corona(m) : m === killers[ply * 2] ? 8e5 : m === killers[ply * 2 + 1] ? 7e5 : hist[p.t[de(m)] * 128 + a(m)]);
    return L.map((m, i) => i).sort((x, y) => v[y] - v[x]).map(i => L[i]);
  };
  function calma(p, al, be, ply) {
    if ((++nodos & 1023) === 0 && performance.now() > tope) corte = true;
    if (corte) return 0;
    const v = evaluar(p); if (v >= be || ply > 60) return v; if (v > al) al = v;
    for (const m of orden(p, p.seudo(true), 0, 0)) {
      if (v + VAL[comida(m) & 7] + (corona(m) ? 800 : 0) + 200 < al) continue;
      if (!p.hacer(m)) continue;
      const r = -calma(p, -be, -al, ply + 1); p.deshacer();
      if (corte) return 0; if (r >= be) return r; if (r > al) al = r;
    }
    return al;
  }
  function buscar(p, prof, al, be, ply, nulo = true) {
    if ((++nodos & 1023) === 0 && performance.now() > tope) corte = true;
    if (corte) return 0;
    if (p.medio >= 100 || p.repeticiones() > 1 || p.pocoMaterial()) return 0;
    const jq = p.jaque(); if (jq && ply < 40) prof++;
    if (prof <= 0) return calma(p, al, be, ply);
    const i = p.h1 & (TAM - 1); let tt = 0;
    if (tk1[i] === p.h1 && tk2[i] === p.h2) {
      tt = tm[i];
      if (td[i] >= prof) { let v = tv[i]; if (v > MATE - 200) v -= ply; else if (v < 200 - MATE) v += ply; if (tb[i] === 0 || (tb[i] === 1 && v >= be) || (tb[i] === 2 && v <= al)) return v; }
    }
    if (nulo && !jq && prof >= 3 && be < MATE - 500 && evaluar(p) >= be) {
      let piezas = 0; for (let s = 0; s < 128; s++) if (!(s & 0x88)) { const c = p.t[s]; if (c && (c & 8) === p.turno && (c & 7) !== P && (c & 7) !== K) piezas++; }
      if (piezas > 1) { p.pasar(); const v = -buscar(p, prof - 3, -be, -be + 1, ply + 1, false); p.despasar(); if (corte) return 0; if (v >= be) return be; }
    }
    let mejor = -MATE * 2, mm = 0, n = 0; const al0 = al;
    for (const m of orden(p, p.seudo(), tt, ply)) {
      const quieta = !comida(m) && !corona(m), pz = p.t[de(m)];
      if (!p.hacer(m)) continue; n++;
      let v;
      if (n === 1) v = -buscar(p, prof - 1, -be, -al, ply + 1);
      else {
        const red = quieta && n > 4 && prof >= 3 && !jq ? 1 : 0;
        v = -buscar(p, prof - 1 - red, -al - 1, -al, ply + 1);
        if (v > al && (red || v < be)) v = -buscar(p, prof - 1, -be, -al, ply + 1);
      }
      p.deshacer(); if (corte) return 0;
      if (v > mejor) { mejor = v; mm = m; }
      if (v > al) al = v;
      if (al >= be) { if (quieta) { if (killers[ply * 2] !== m) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = m; } hist[pz * 128 + a(m)] += prof * prof; } break; }
    }
    if (!n) return jq ? ply - MATE : 0;
    let g = mejor; if (g > MATE - 200) g += ply; else if (g < 200 - MATE) g -= ply;
    tk1[i] = p.h1; tk2[i] = p.h2; tm[i] = mm; tv[i] = g; td[i] = prof; tb[i] = mejor >= be ? 1 : mejor > al0 ? 0 : 2;
    return mejor;
  }
  const limpiar = ms => { nodos = 0; corte = false; tope = performance.now() + ms; hist.fill(0); killers = []; };
  // Mejor jugada con tiempo límite
  function pensar(p, ms, profMax = 30) {
    limpiar(ms); let L = orden(p, p.legales(), 0, 0), mejor = { m: L[0], v: 0, prof: 0 };
    if (!L.length) return null;
    for (let d = 1; d <= profMax; d++) {
      let al = -MATE * 2, mm = 0;
      for (const m of L) {
        p.hacer(m); let v = mm ? -buscar(p, d - 1, -al - 1, -al, 1) : -buscar(p, d - 1, -MATE * 2, MATE * 2, 1);
        if (mm && v > al && !corte) v = -buscar(p, d - 1, -MATE * 2, -al, 1);
        p.deshacer(); if (corte) break;
        if (v > al) { al = v; mm = m; mejor = { m, v, prof: d }; }
      }
      if (corte) break;
      L = [mm, ...L.filter(x => x !== mm)];
      if (Math.abs(al) > MATE - 200) break;
    }
    return mejor;
  }
  // Puntaje de cada jugada posible, con la mejor respuesta rival (para el entrenador y los niveles fáciles)
  function analizar(p, prof, ms = 4000) {
    limpiar(ms); let ult = [];
    for (let d = 1; d <= prof; d++) {
      const out = [];
      for (const m of p.legales()) {
        p.hacer(m); const v = -buscar(p, d - 1, -MATE * 2, MATE * 2, 1), i = p.h1 & (TAM - 1);
        const r = tk1[i] === p.h1 && tk2[i] === p.h2 ? tm[i] : 0; p.deshacer();
        if (corte) break; out.push({ m, v, r });
      }
      if (corte) break; ult = out;
    }
    return ult.sort((x, y) => y.v - x.v);
  }
  // Fuerza del rival según el ELO pedido (estimado: medido en partidas del motor contra sí mismo)
  const ESCALA = [ // elo, jugadas al azar, ruido en centésimas de peón, profundidad (con decimales: a veces una más), tope de lo que distingue
    [100, .58, 330, 1, 150], [200, .42, 260, 1, 250], [385, .27, 190, 1, 450], [630, .15, 135, 1, 900], [870, .07, 95, 1.6, 2000], [1030, .03, 70, 2.2, 1e5],
    [1300, .01, 48, 3, 1e5], [1515, 0, 26, 3.8, 1e5], [1850, 0, 0, 5, 1e5], [2000, 0, 0, 30, 1e5]];
  function fuerza(elo) {
    elo = Math.max(100, Math.min(2000, elo)); let i = ESCALA.findIndex(x => x[0] >= elo); if (i < 1) i = 1;
    const a = ESCALA[i - 1], b = ESCALA[i], t = (elo - a[0]) / (b[0] - a[0]), q = j => a[j] + (b[j] - a[j]) * t;
    return { azar: q(1), ruido: q(2), prof: elo > 1850 ? 30 : q(3), tope: q(4), ms: elo > 1850 ? 300 + (elo - 1850) * 10 : 1500 };
  }
  const VIEJOS = [250, 500, 800, 1100, 1450, 1850];
  function jugarNivel(p, elo, rnd = Math.random) {
    const c = fuerza(elo < 10 ? VIEJOS[elo] : elo), prof = Math.floor(c.prof) + (rnd() < c.prof % 1 ? 1 : 0);
    const L = p.legales(); if (rnd() < c.azar) return L[Math.floor(rnd() * L.length)];
    if (c.ruido < 5) return pensar(p, c.ms, prof).m;
    const R = analizar(p, prof, c.ms); if (!R.length) return L[0];
    let mejor = R[0].m, mv = -Infinity;
    for (const x of R) { const v = Math.max(-c.tope, Math.min(c.tope, x.v)) + (rnd() + rnd() + rnd() - 1.5) * c.ruido; if (v > mv) { mv = v; mejor = x.m; } }
    return mejor;
  }
  // ¿El que mueve da mate forzado en n?
  function mateEn(p, n) {
    for (const m of p.legales()) { p.hacer(m); const ok = defensaCae(p, n - 1); p.deshacer(); if (ok) return m; }
    return 0;
  }
  function defensaCae(p, n) { // le toca al que se defiende: ¿pierde en n o menos?
    const L = p.legales(); if (!L.length) return p.jaque(); if (n <= 0) return false;
    for (const m of L) { p.hacer(m); const r = mateEn(p, n); p.deshacer(); if (!r) return false; }
    return true;
  }
  const armar = (fen, js = []) => { const p = new Posicion(fen); for (const m of js) p.hacer(m); return p; };
  function atender({ cmd, fen, js, x }) {
    const p = armar(fen, js);
    if (cmd === 'bot') return jugarNivel(p, x);
    if (cmd === 'analizar') return analizar(p, x, 1500);
    if (cmd === 'verificar') { // segunda mirada, más profunda, antes de llamar error a una jugada
      const t = pensar(p, 900); if (t.m === x) return { mejor: t.m, top: t.v, v: t.v }; p.hacer(x); const y = p.final() ? null : pensar(p, 1100); const v = y ? -y.v : p.jaque() ? MATE - 1 : 0; return { mejor: t.m, top: Math.max(t.v, v), v, r: y?.m || 0 }; }
    if (cmd === 'pista') return pensar(p, 900)?.m;
  }
  return { Posicion, INICIAL, LETRAS, VAL, MATE, CAPT, PASO, ENROQUE, de, a, corona, marcas, comida, nombre, casilla, evaluar, pensar, analizar, jugarNivel, mateEn, defensaCae, armar, atender };
})();
if (typeof window === 'undefined' && typeof importScripts === 'function')
  onmessage = e => postMessage({ id: e.data.id, r: Ajedrez.atender(e.data) });
