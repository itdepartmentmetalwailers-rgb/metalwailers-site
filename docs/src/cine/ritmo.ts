// Cuánto tarda un cuadro, en segundos, mirando de a cincuenta cuadros o dos segundos, lo que llegue antes: en un equipo que
// da ocho por segundo, esperar los cincuenta es dejar a la persona trabada. Un corte de más de un segundo es otra pestaña.
export class Ritmo {
  private pesos: number[] = [];
  sumar(dt: number): number | null {
    if (dt > 1) return null;
    this.pesos.push(dt);
    if (this.pesos.length < 50 && this.pesos.reduce((a, b) => a + b) < 2) return null;
    const m = this.pesos.sort((a, b) => a - b)[this.pesos.length >> 1];
    this.pesos = [];
    return m;
  }
}

export const MINIMA = 0.55;
export const menosEscala = (escala: number, m: number) => (m > 1 / 10 ? MINIMA : escala * 0.82);
