// Reloj de ajedrez: sirve para la partida en pantalla y para un tablero real.
export const MODOS = {
  fischer: ['Con incremento', 'Cada jugada te suma segundos (Fischer).', [['Cada jugada que hacés te suma segundos.', 'Si jugás rápido, podés terminar con más tiempo del que tenías.', 'Siempre te queda un ratito para pensar la jugada siguiente.'], 'Es el más usado hoy en los torneos. Prueben 5 minutos más 3 segundos.', 5, 3]],
  bronstein: ['Bronstein', 'Te devuelve lo que usaste, hasta el máximo elegido.', [['Después de cada jugada recuperás lo que usaste, hasta un máximo.', 'Con un máximo de 5 segundos: si usás 3, volvés a donde estabas. Si usás 12, perdés 7.', 'A diferencia del incremento, acá no se puede juntar tiempo.'], 'Para que apurarse no dé ventaja. Prueben 10 minutos con 5 segundos.', 10, 5]],
  espera: ['Con espera', 'Tu tiempo empieza a bajar recién después de unos segundos.', [['Cuando te toca, primero pasa una espera y recién después baja tu tiempo.', 'Si movés dentro de la espera, no perdés nada.', 'Los segundos de espera que no usás se pierden.'], 'Cómodo para aprender. Prueben 10 minutos con 5 segundos.', 10, 5]],
  simple: ['Muerte súbita', 'El tiempo baja y no se recupera.', [['Cada uno tiene un tiempo total para toda la partida.', 'Baja solo en tu turno y nunca vuelve.', 'Al que llega a cero se le cae la bandera y pierde.'], 'El más fácil de entender. Prueben 10 minutos cada uno.', 10, 0]],
  arena: ['Reloj de arena', 'Lo que gasta uno lo gana el otro.', [['El tiempo que gastás se lo lleva tu rival.', 'Si pensás 20 segundos, vos bajás 20 y él sube 20.', 'El total nunca cambia: pierde el que se queda vacío.'], 'Para divertirse. Prueben 3 minutos cada uno.', 3, 0]],
};
export class Reloj {
  constructor({ t = [600e3, 600e3], modo = 'fischer', inc = 0 }) { this.t = [...t]; this.ini = [...t]; this.modo = modo; this.inc = inc * 1000; this.turno = 0; this.jug = [0, 0]; this.desde = 0; this.usado = 0; this.cae = -1; }
  static de(o) { return Object.assign(new Reloj({}), o, { desde: 0 }); }
  get anda() { return this.desde > 0; }
  gasto() { return this.usado + (this.desde ? performance.now() - this.desde : 0); }
  queda(i) {
    const g = this.gasto(); if (i === this.turno) return Math.max(0, this.t[i] - (this.modo === 'espera' ? Math.max(0, g - this.inc) : g));
    return this.t[i] + (this.modo === 'arena' ? Math.min(g, this.t[1 - i]) : 0);
  }
  espera() { return this.modo === 'espera' ? Math.max(0, this.inc - this.gasto()) : 0; }
  andar() { if (this.cae < 0 && !this.desde) this.desde = performance.now(); }
  parar() { if (this.desde) { this.usado = this.gasto(); this.desde = 0; } }
  pasar() { // el que tiene el turno terminó su jugada
    if (this.revisar() >= 0) return false; const i = this.turno, g = this.gasto(), a = [this.queda(0), this.queda(1)]; this.t = a;
    if (this.modo === 'fischer') this.t[i] += this.inc; if (this.modo === 'bronstein') this.t[i] += Math.min(this.inc, g);
    this.jug[i]++; this.turno = 1 - i; this.usado = 0; if (this.desde) this.desde = performance.now(); return true;
  }
  revisar() { if (this.cae < 0 && this.queda(this.turno) <= 0) { this.t[this.turno] = 0; this.cae = this.turno; this.desde = 0; this.usado = 0; } return this.cae; }
}
export function hora(ms) {
  if (ms < 20e3) { const d = Math.ceil(ms / 100); return `${Math.floor(d / 10)}.${d % 10}`; }
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`;
}
