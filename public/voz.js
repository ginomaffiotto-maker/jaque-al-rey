// Las voces del rey y de los jefes: frases grabadas en tiras de audio. Lo que no está grabado lo lee el navegador.
import { VOCES } from './voz/indice.js';
export const clave = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
// Lo que se dice en voz alta: sin nombres de casillas en los avisos, porque ya están marcadas en el tablero
export const oral = t => t.replace(/^¡Hola, [^!]*!/, '¡Hola!').replace(/^(Ojo: te pueden comer [^.]*?|Se podía comer .*?) en [a-h][1-8]/, '$1').replace(/^Ojo con la respuesta .*?:/, 'Ojo con lo que puede responder:').replace(/^(Mirá bien .*?) de [a-h][1-8]\./, '$1.');
const TIRAS = new Map();
function tira(n, c) {
  if (!TIRAS.has(n)) { const p = fetch(`voz/p${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)); TIRAS.set(n, p); p.catch(() => TIRAS.delete(n)); if (TIRAS.size > 5) TIRAS.delete([...TIRAS.keys()].find(k => k && k !== n)); }
  return TIRAS.get(n);
}
let vez = 0, suena = null, vozNav = null;
const HOMBRE = /pablo|ra[uú]l|tom[aá]s|mateo|jorge|juan|diego|carlos|[aá]lvaro|alonso|gonzalo|andr[eé]s|emilio|luis|javier|lorenzo|sebasti[aá]n|rodrigo|v[ií]ctor|marcelo|manuel|mario|federico|reed|eddy|rocko|grandpa|\bmale\b|hombre/i, MUJER = /helena|laura|sabina|elena|valentina|paulina|m[oó]nica|dalia|elvira|salom[eé]|ximena|camila|catalina|mar[ií]a|sof[ií]a|paloma|karla|yolanda|tania|marisol|flo|sandy|shelley|grandma|soledad|ang[eé]lica|isabela|francisca|female|mujer/i;
let lasVoces = [];
const buscar = () => { try { const V = speechSynthesis.getVoices().filter(v => v.lang.startsWith('es')), L = ['es-UY', 'es-AR', 'es-419', 'es-MX', 'es-US'], nota = v => (/natural|neural|premium|enhanced|mejorada|siri/i.test(v.name) ? 20 : /google|online/i.test(v.name) ? 8 : 0) - (L.indexOf(v.lang.replace('_', '-')) + 1 || 9); lasVoces = V.sort((a, b) => nota(b) - nota(a)); vozNav = lasVoces[0] || null; } catch {} };
if (globalThis.speechSynthesis) buscar(); try { speechSynthesis.addEventListener('voiceschanged', buscar); } catch {}
export function callar() { vez++; try { suena?.stop(); } catch {} suena = null; try { speechSynthesis.cancel(); } catch {} }
export const preparar = c => { if (c) tira(0, c).catch(() => {}); };
// c: audio del juego; boca(0..1) mueve la boca; alEmpezar(segundos) avisa cuánto dura
export async function decir(texto, c, boca, alEmpezar, tasa = 1) {
  callar(); const id = vez, v = VOCES[clave(texto)];
  if (v && c) try {
    const b = await tira(v[0], c); if (id !== vez) return true;
    const s = c.createBufferSource(), g = c.createGain(), a = c.createAnalyser(), d = new Uint8Array(256); a.fftSize = 512; g.gain.value = 1.15; s.buffer = b; s.playbackRate.value = tasa; s.connect(g); g.connect(a); g.connect(c.destination); s.start(0, v[1], v[2]); suena = s; alEmpezar(v[2] / tasa);
    const mueve = () => { if (suena !== s) return boca(0); a.getByteTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x - 128)); boca(Math.min(1, m / 70)); requestAnimationFrame(mueve); }; mueve(); s.onended = () => { if (suena === s) suena = null; }; return true;
  } catch {}
  if (id !== vez || !vozNav) return false;
  try { const u = new SpeechSynthesisUtterance(texto.replace(/\b([a-h])([1-8])\b/g, '$1 $2')); u.voice = vozNav; u.lang = vozNav.lang; u.pitch = 1.12; u.rate = .95; setTimeout(() => id === vez && speechSynthesis.speak(u), 60); } catch {} return false;
}

export const hablando = () => !!suena || !!globalThis.speechSynthesis?.speaking;
// Cada personaje con su voz: se busca una en español de su género y se completa con tono y velocidad. Con una sola voz en el aparato, la diferencia la hacen el tono y el ritmo.
export function vozPara(p, V = lasVoces) {
  if (!V.length) return null; const g = v => HOMBRE.test(v.name) ? 'm' : MUJER.test(v.name) ? 'f' : '', mias = V.filter(v => g(v) === p.g), v = mias.length ? mias[p.i % mias.length] : V.find(v => !g(v)) || V[0], cambia = !mias.length && g(v);
  return { v, tono: Math.max(.1, Math.min(2, p.t * (cambia ? p.g === 'm' ? .72 : 1.25 : 1))), vel: p.v };
}
export function decirComo(texto, p) {
  if (!globalThis.speechSynthesis) return false; const q = vozPara(p); if (!q) return false; callar(); const id = vez;
  try { const u = new SpeechSynthesisUtterance(texto.replace(/\b([a-h])([1-8])\b/g, '$1 $2').replace(/…/g, ', ')); u.voice = q.v; u.lang = q.v.lang; u.pitch = q.tono; u.rate = q.vel; setTimeout(() => id === vez && speechSynthesis.speak(u), 60); return true; } catch { return false; }
}
