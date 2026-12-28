// Fichas y materiales: toda la geometría se calcula acá, sin modelos externos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
// Perfil [radio, altura, redondeo] -> puntos suaves para tornear
function perfil(L) {
  const out = [];
  L.forEach(([x, y, r = .012], i) => {
    const a = L[i - 1], b = L[i + 1];
    if (!a || !b || !r) return out.push(V2(x, y));
    const da = Math.hypot(a[0] - x, a[1] - y), db = Math.hypot(b[0] - x, b[1] - y), q = Math.min(r, da * .48, db * .48);
    const p = V2(x + (a[0] - x) * q / da, y + (a[1] - y) * q / da), s = V2(x + (b[0] - x) * q / db, y + (b[1] - y) * q / db);
    out.push(...new THREE.QuadraticBezierCurve(p, V2(x, y), s).getPoints(r > .04 ? 9 : 4));
  });
  return out;
}
const bola = (cy, r, desde = -.8, hasta = Math.PI / 2, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = desde + (hasta - desde) * i / n; return [Math.max(0, Math.cos(t) * r), cy + Math.sin(t) * r, 0]; });
const torno = (L, seg = 56) => limpia(new THREE.LatheGeometry(perfil(L), seg));
function limpia(g) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; }
const junta = (...G) => mergeGeometries(G.flat().map(limpia));
const mover = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); return g; };

// ---- Superficie a partir de un campo de distancia (para caballo y alfil) ----
function malla(f, mn, mx, h) {
  const n = [0, 1, 2].map(i => Math.ceil((mx[i] - mn[i]) / h) + 1), [nx, ny, nz] = n, id = (i, j, k) => i + nx * (j + ny * k);
  const v = new Float32Array(nx * ny * nz), at = (i, j, k) => [mn[0] + i * h, mn[1] + j * h, mn[2] + k * h];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(...at(i, j, k));
  const vert = new Int32Array(v.length).fill(-1), P = [], I = [];
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = []; for (let q = 0; q < 8; q++) c.push(v[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]);
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
    if (m) { vert[id(i, j, k)] = P.length / 3; P.push(mn[0] + (i + x / m) * h, mn[1] + (j + y / m) * h, mn[2] + (k + z / m) * h); }
  }
  const D = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) D.forEach((d, e) => {
    const a = v[id(i, j, k)] < 0, b = v[id(i + d[0], j + d[1], k + d[2])] < 0; if (a === b) return;
    const u = D[(e + 1) % 3], w = D[(e + 2) % 3], q = (s, t) => vert[id(i - u[0] * s - w[0] * t, j - u[1] * s - w[1] * t, k - u[2] * s - w[2] * t)];
    const A = q(1, 1), B = q(0, 1), C = q(0, 0), G = q(1, 0); if (Math.min(A, B, C, G) < 0) return;
    if (a) I.push(A, B, C, A, C, G); else I.push(A, C, B, A, G, C);
  });
  const N = new Float32Array(P.length), e = h * .6;
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, c) || 1;
    N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I);
  return g;
}
// Silueta del caballo (mira hacia +x)
const SIL = new THREE.CatmullRomCurve3([[-.25, .24], [-.285, .46], [-.275, .68], [-.205, .9], [-.1, 1.06], [-.045, 1.13], [-.02, 1.27], [.055, 1.16], [.14, 1.09], [.25, .96], [.35, .83], [.395, .74], [.365, .665], [.29, .65], [.2, .7], [.1, .71], [.05, .64], [.1, .53], [.19, .42], [.24, .24]].map(p => new THREE.Vector3(p[0], p[1], 0)), true, 'centripetal').getPoints(110).map(p => [p.x, p.y]);
function dSil(x, y) { // positivo adentro
  let d = 9, dentro = false;
  for (let i = 0, j = SIL.length - 1; i < SIL.length; j = i++) {
    const [ax, ay] = SIL[j], [bx, by] = SIL[i], ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / l));
    d = Math.min(d, (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2);
    if ((ay > y) !== (by > y) && x < ex * (y - ay) / (by - ay) + ax) dentro = !dentro;
  }
  return Math.sqrt(d) * (dentro ? 1 : -1);
}
const suave = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const segm = (x, y, ax, ay, bx, by) => { const ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); return Math.hypot(x - ax - ex * t, y - ay - ey * t); };
const cacheD = new Map();
function campoCaballo(x, y, z) {
  const k = Math.round(x * 5e3) * 1e5 + Math.round(y * 5e3); let d = cacheD.get(k); if (d === undefined) cacheD.set(k, d = dSil(x, y));
  let W = .235 - .1 * suave(.3, .85, y) - .035 * suave(.15, .36, x) * suave(.6, .7, y);
  const crin = suave(.13, .06, d) * suave(.06, -.04, x - (y - .8) * .18) * suave(.34, .46, y); // crin tallada
  W *= 1 + crin * (0.05 + .075 * Math.sin(y * 62 + x * 34));
  if (y > 1.1) W *= .85;
  const t = Math.min(d / .125, 1); let f = (z / W) ** 2 - (d > 0 ? 1 - (1 - t) ** 2 : 2 * t);
  const az = Math.abs(z);
  f += .5 * suave(.028, .006, segm(x, y, .4, .705, .25, .735)); // boca
  f += .32 * suave(.035, .0, Math.hypot(x - .335, y - .79)) * suave(.03, .06, az); // nariz
  f += .35 * suave(.05, .02, Math.abs(Math.hypot(x - .02, y - .82) - .13)) * suave(-.1, .02, x) * suave(.98, .85, y) * suave(.03, .06, az); // quijada
  if (y > 1.1) f += 1.6 * suave(.035, 0, az) * suave(1.1, 1.17, y); // orejas separadas
  return f;
}

const base = (r, y = 0) => [[0, 0, 0], [r, 0, .02], [r + .012, .075, .035], [r - .03, .125, .02], [r - .035, .15, .01], [r - .05, .19, .03], [r - .1, .23, .03]];
const cruz = (y, s = 1) => { const b = (w, h, d) => new THREE.BoxGeometry(w * s, h * s, d * s, 1, 1, 1); return [mover(b(.055, .2, .055), 0, y + .1 * s, 0), mover(b(.15, .055, .055), 0, y + .115 * s, 0)]; };
const aro = (n, r, y, hacer) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return mover(hacer(), Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, 0); });
const almena = (n, r0, r1, h, y) => Array.from({ length: n }, (_, i) => {
  const w = Math.PI * 2 / n * .62, a = i / n * Math.PI * 2, s = new THREE.Shape(); s.absarc(0, 0, r1, a, a + w, false); s.absarc(0, 0, r0, a + w, a, true);
  return mover(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 8 }), 0, y + h, 0, Math.PI / 2);
});

const JUEGOS = {
  staunton: () => ({
    1: torno([...base(.3), [.13, .32, .06], [.095, .5, .05], [.105, .555, .01], [.175, .575, .012], [.175, .605, .012], [.1, .63, .01], ...bola(.755, .15)]),
    2: junta(torno([...base(.345), [.235, .275, .03], [.25, .3, .01], [.21, .33, 0], [0, .34, 0]]), mover(malla(campoCaballo, [-.36, .2, -.3], [.46, 1.33, .3], .0165), 0, .06, 0), ...[-1, 1].map(s => mover(new THREE.SphereGeometry(.027, 14, 10), .135, 1.03, s * .098))),
    3: junta(torno([...base(.33), [.16, .34, .08], [.1, .62, .08], [.1, .73, .02], [.19, .755, .012], [.19, .785, .012], [.12, .805, .01], [.13, .83, .01], [.1, .86, 0], [0, .86, 0]]),
      malla((x, y, z) => { const t = (y - .83) / .33, r = .165 * Math.sqrt(Math.max(0, t < .36 ? 1 - ((.36 - t) / .62) ** 2 : 1 - ((t - .36) / .66) ** 1.75)); const c = Math.hypot(x, z) - r + (t > 1.02 ? (t - 1.02) * .3 : 0) + (t < -.05 ? -t * .3 : 0); return Math.max(c, Math.min(.016 - Math.abs(-.55 * x + .83 * (y - 1.02)), x + .01)); }, [-.24, .78, -.24], [.24, 1.24, .24], .0145), mover(new THREE.SphereGeometry(.047, 20, 14), 0, 1.2, 0)),
    4: junta(torno([...base(.335), [.2, .34, .08], [.165, .66, .06], [.175, .73, .02], [.245, .77, .02], [.25, .9, .01], [.19, .9, .006], [.185, .84, .006], [0, .84, 0]]), almena(6, .19, .245, .085, .9)),
    5: junta(torno([...base(.36), [.19, .36, .1], [.115, .74, .1], [.115, .92, .02], [.21, .95, .012], [.21, .985, .012], [.13, 1.01, .01], [.13, 1.04, .01], [.15, 1.12, .05], [.22, 1.27, .012], [.18, 1.275, .008], [.13, 1.24, .02], ...bola(1.24, .115, 0)]), aro(9, .2, 1.28, () => new THREE.SphereGeometry(.034, 14, 10)), mover(new THREE.SphereGeometry(.045, 18, 12), 0, 1.385, 0)),
    6: junta(torno([...base(.37), [.2, .37, .1], [.125, .8, .1], [.125, 1.0, .02], [.225, 1.03, .012], [.225, 1.065, .012], [.14, 1.09, .01], [.14, 1.12, .01], [.155, 1.2, .05], [.215, 1.36, .02], [.2, 1.385, .02], [.07, 1.44, .02], [.05, 1.47, 0], [0, 1.47, 0]]), cruz(1.44, 1.05)),
  }),
  moderno: () => {
    const cab = new THREE.Shape([[-.17, 0], [.17, 0], [.13, .3], [.25, .42], [.28, .56], [.06, .8], [-.17, .8]].map(p => V2(...p)));
    return {
      1: torno([[0, 0, 0], [.27, 0, .03], [.27, .07, .03], [.12, .42, .1], [.1, .46, 0], ...bola(.58, .17)]),
      2: junta(torno([[0, 0, 0], [.32, 0, .03], [.32, .1, .03], [0, .1, 0]]), mover(new THREE.ExtrudeGeometry(cab, { depth: .2, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 5 }), 0, .1, -.1)),
      3: torno([[0, 0, 0], [.31, 0, .03], [.31, .09, .03], [.1, .62, .1], [.19, .76, .08], [.13, .98, .1], [0, 1.16, 0]]),
      4: junta(torno([[0, 0, 0], [.32, 0, .03], [.32, .09, .03], [.21, .16, .04], [.21, .66, .02], [.27, .7, .02], [.27, .84, .01], [.17, .84, .01], [.17, .76, 0], [0, .76, 0]]), almena(4, .18, .262, .1, .83)),
      5: torno([[0, 0, 0], [.34, 0, .03], [.34, .09, .03], [.11, .82, .2], [.24, 1.12, .015], [.2, 1.13, .01], [.07, 1.04, .02], ...bola(1.17, .1, -.9)]),
      6: junta(torno([[0, 0, 0], [.35, 0, .03], [.35, .09, .03], [.12, .86, .2], [.22, 1.2, .02], [.05, 1.24, .01], [0, 1.24, 0]]), cruz(1.22, 1.25)),
    };
  },
};
// Dibujo plano de cada pieza (para las fichas planas): silueta del mismo torno
const PLANO = { 1: [[.3, 0], [.31, .1], [.24, .19], [.13, .34], [.1, .52], [.2, .56], [.2, .63], [.1, .64], ...bola(.76, .16, -.8).map(p => [p[0], p[1]])],
  3: [[.33, 0], [.34, .1], [.25, .19], [.14, .36], [.11, .7], [.2, .74], [.2, .8], [.13, .82], [.17, .95], [.12, 1.08], [.04, 1.16], [.05, 1.21], [0, 1.25]],
  4: [[.34, 0], [.35, .1], [.25, .19], [.19, .36], [.17, .68], [.27, .74], [.27, 1], [.16, 1], [.16, .9], [.07, .9], [.07, 1], [0, 1]],
  5: [[.36, 0], [.37, .1], [.27, .19], [.17, .38], [.12, .85], [.21, .92], [.21, .98], [.14, 1], [.3, 1.3], [.15, 1.16], [.1, 1.36], [0, 1.2]],
  6: [[.37, 0], [.38, .1], [.28, .19], [.18, .38], [.13, .9], [.23, .98], [.23, 1.05], [.15, 1.08], [.23, 1.33], [.05, 1.37], [.05, 1.43], [.12, 1.43], [.12, 1.52], [.05, 1.52], [.05, 1.6], [0, 1.6]] };
function dibujo(k, tinta, fondo) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, 256, 256);
  const alto = { 1: .92, 2: 1.27, 3: 1.25, 4: 1, 5: 1.36, 6: 1.6 }[k], e = 200 / Math.max(alto, .98); x.translate(128, 128 + alto * e / 2); x.scale(e, -e); x.fillStyle = tinta; x.beginPath();
  if (k === 2) { x.translate(-.05, 0); SIL.forEach(p => x.lineTo(p[0] * 1.15, p[1] - .1)); x.fill(); x.fillRect(-.36, 0, .72, .16); x.fillStyle = fondo; x.beginPath(); x.arc(.14, .86, .035, 0, 7); x.fill(); }
  else { const L = PLANO[k]; L.forEach(p => x.lineTo(p[0], p[1])); [...L].reverse().forEach(p => x.lineTo(-p[0], p[1])); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---- Vetas de madera y mármol, calculadas en la placa de video ----
const RUIDO = `
varying vec3 vPv, vAc; uniform float uTipo, uFuerza, uPint; uniform vec3 uVeta, uPano, uMetal;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float rui(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*rui(p);p=p*2.03+7.1;a*=.5;}return s*AMP;}`;
export const CAL = { liviana: false }; // en celulares: menos detalle por punto
export function veteado(mat, tipo, fuerza, veta, conOff, pint) {
  mat.onBeforeCompile = s => {
    s.uniforms.uTipo = { value: tipo }; s.uniforms.uFuerza = { value: fuerza }; s.uniforms.uVeta = { value: new THREE.Color(veta) }; s.uniforms.uPint = { value: pint ? 1 : 0 }; s.uniforms.uPano = { value: new THREE.Color(pint?.[0] || '#fff') }; s.uniforms.uMetal = { value: new THREE.Color(pint?.[1] || '#fff') };
    s.vertexShader = 'varying vec3 vPv, vAc;\nattribute vec3 aAc;\n' + (conOff ? 'attribute vec3 aOff;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvPv=position${conOff ? '+aOff' : ''}; vAc=aAc;`);
    s.fragmentShader = (CAL.liviana ? '#define OCT 2\n#define AMP 1.25\n' : '#define OCT 4\n#define AMP 1.\n') + RUIDO + "\n" + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(uTipo>.5&&uTipo<1.5){ float g=fbm(vec3(vPv.x*.9,vPv.y*7.,vPv.z*7.)+fbm(vPv*1.3)*1.6); float fi=rui(vec3(vPv.x*5.,vPv.y*90.,vPv.z*90.)); float an=.5+.5*sin((g*9.+vPv.z*2.)*2.2);
        diffuseColor.rgb=mix(diffuseColor.rgb,uVeta,clamp((an*.55+fi*.3+(g-.45))*uFuerza,0.,1.)); }
      else if(uTipo>1.5){ vec3 q=vPv*1.9; float w=fbm(q+fbm(q*1.7)*1.8); float v=pow(1.-abs(w*2.-1.),14.); float v2=pow(1.-abs(fbm(q*2.3+4.)*2.-1.),18.); diffuseColor.rgb=mix(diffuseColor.rgb,uVeta,clamp((v*.9+v2*.35+(w-.5)*.35)*uFuerza,0.,1.)); }
      if(uPint>.5){ diffuseColor.rgb=mix(diffuseColor.rgb,uPano,vAc.x); diffuseColor.rgb=mix(diffuseColor.rgb,uMetal,vAc.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.36,.2),vAc.z); }
      else diffuseColor.rgb*=1.-vAc.x*.22+vAc.y*.12;`);
  };
  mat.userData.barniz = mat.clearcoat || 0; if (CAL.liviana && mat.clearcoat) mat.clearcoat = 0; mat.customProgramCacheKey = () => 'veta' + !!conOff + CAL.liviana; return mat;
}

export const COLORES = {
  madera: { n: 'Marfil y nogal', b: '#f1e7d3', q: '#4a2a1c', tipo: 1, vb: '#d9c39c', vq: '#22100a', f: .55, rough: .42, coat: .5 },
  boj: { n: 'Boj y ébano', b: '#dfa964', q: '#211a18', tipo: 1, vb: '#a5642a', vq: '#0c0908', f: .6, rough: .38, coat: .6 },
  marmol: { n: 'Mármol', b: '#f2efe9', q: '#1f3b36', tipo: 2, vb: '#8d8a88', vq: '#a9c6b4', f: .8, rough: .2, coat: 1 },
  metal: { n: 'Oro y plata', b: '#e8b64c', q: '#8f979e', tipo: 0, rough: .27, coat: 0, metal: 1 },
  color: { n: 'Rojo y azul', b: '#e2402b', q: '#1f55a8', tipo: 0, rough: .3, coat: 1 },
};
export const TABLEROS = {
  nogal: { n: 'Caoba', c: '#efdfba', o: '#74290f', marco: '#5a2413', mesa: '#4b2416', vc: '#c7a368', vo: '#4a1a0b', tipo: 1, oro: '#d9b26a' },
  torneo: { n: 'Torneo', c: '#efe9d2', o: '#4d7a48', marco: '#3a2a20', mesa: '#33413c', vc: '#d8cfae', vo: '#38603a', tipo: 1, f: .3, oro: '#e6dcc0' },
  marmol: { n: 'Mármol', c: '#efece6', o: '#5b6468', marco: '#2b2f33', mesa: '#4a2f2a', vc: '#9a9692', vo: '#c8cfd2', tipo: 2, oro: '#d8c08a' },
  mar: { n: 'Mar', c: '#dfeaf0', o: '#2f6f94', marco: '#173a52', mesa: '#25404f', vc: '#a9c7d6', vo: '#194b69', tipo: 1, f: .4, oro: '#f0d9a0' },
  chicle: { n: 'Chicle', c: '#ffe6ea', o: '#d9587c', marco: '#7c2547', mesa: '#5a2a4c', vc: '#ffc6d0', vo: '#b63a62', tipo: 1, f: .25, oro: '#ffe08a' },
};
export const FICHAS = { staunton: 'Clásicas', moderno: 'Modernas', planas: 'Planas (2D)' };

const guardadas = {};
export function geometrias(juego) { return guardadas[juego] ||= juego === 'planas' ? (() => { const g = torno([[0, 0, 0], [.4, 0, .03], [.4, .12, .03], [.36, .12, .004], [.355, .108, 0], [0, .108, 0]]); return { 1: g, 2: g, 3: g, 4: g, 5: g, 6: g }; })() : JUEGOS[juego](); }
export function materiales(id, pint) { // pint: [tela blancas, tela negras] o nada para talla lisa
  const c = COLORES[id], una = (col, veta, n) => veteado(new THREE.MeshPhysicalMaterial({ color: col, roughness: c.rough, metalness: pint ? Math.min(c.metal || 0, .5) : c.metal || 0, clearcoat: c.coat, clearcoatRoughness: .22 }), c.tipo, c.f || 0, veta || '#fff', false, pint && [pint[n], n ? '#b9c0c8' : '#d9a83a']);
  return [una(c.b, c.vb, 0), una(c.q, c.vq, 1)];
}
export function tapas(id) { const c = COLORES[id], o = [{}, {}]; for (let k = 1; k < 7; k++) { o[0][k] = new THREE.MeshStandardMaterial({ map: dibujo(k, '#1d1310', c.b), roughness: .5 }); o[1][k] = new THREE.MeshStandardMaterial({ map: dibujo(k, '#fff6e2', c.q), roughness: .5 }); } return o; }
export { limpia, junta, mover, malla, torno, perfil, campoCaballo, almena };
