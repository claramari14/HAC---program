// Mapeia o valor real de uma variável para a posição do slider e vice-versa.
// Regra da especificação: o centro do slider é sempre o valor padrão.
// À esquerda do centro a escala é linear (do mínimo até o padrão); à direita
// é logarítmica para hormônios (que podem subir dezenas de vezes) e linear
// para os fatores de estilo de vida.

export const PASSOS = 1000;
const MEIO = PASSOS / 2;

export type Escala = {
  min: number;
  max: number;
  padrao: number;
  /** Lado direito logarítmico (hormônios com faixa muito larga). */
  log: boolean;
  /** Escala cúbica em toda a faixa (enzimas: a região de 0 a 5% precisa de espaço). */
  cubica?: boolean;
};

export function criarEscala(min: number, max: number, padrao: number, opcoes: { hormonio?: boolean; enzima?: boolean } = {}): Escala {
  const p = Math.min(max, Math.max(min, padrao));
  return {
    min,
    max,
    padrao: p,
    log: !!opcoes.hormonio && p > 0 && max / p > 8,
    cubica: !!opcoes.enzima && p >= max,
  };
}

const lim = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function paraPosicao(x: number, e: Escala): number {
  const v = lim(x, e.min, e.max);
  const faixa = e.max - e.min || 1;
  if (e.cubica) return PASSOS * Math.cbrt((v - e.min) / faixa);
  // Padrão num dos extremos: escala linear em toda a faixa.
  if (e.padrao <= e.min || e.padrao >= e.max) return (PASSOS * (v - e.min)) / faixa;
  if (v <= e.padrao) return (MEIO * (v - e.min)) / (e.padrao - e.min);
  if (e.log) return MEIO + (MEIO * Math.log(v / e.padrao)) / Math.log(e.max / e.padrao);
  return MEIO + (MEIO * (v - e.padrao)) / (e.max - e.padrao);
}

export function paraValor(pos: number, e: Escala): number {
  const p = lim(pos, 0, PASSOS);
  const faixa = e.max - e.min;
  if (e.cubica) return e.min + faixa * Math.pow(p / PASSOS, 3);
  if (e.padrao <= e.min || e.padrao >= e.max) return e.min + (faixa * p) / PASSOS;
  if (p <= MEIO) return e.min + ((e.padrao - e.min) * p) / MEIO;
  const t = (p - MEIO) / MEIO;
  if (e.log) return e.padrao * Math.pow(e.max / e.padrao, t);
  return e.padrao + (e.max - e.padrao) * t;
}

/** Arredonda para o passo do slider, sem passar dos limites. */
export function arredondar(x: number, passo: number | undefined, e: Escala): number {
  let v = x;
  if (passo && passo > 0) v = Math.round(x / passo) * passo;
  else {
    // Sem passo definido: três algarismos significativos.
    const ordem = Math.pow(10, Math.floor(Math.log10(Math.max(Math.abs(x), 1e-9))) - 2);
    v = Math.round(x / ordem) * ordem;
  }
  return lim(Number(v.toFixed(6)), e.min, e.max);
}

/** Posições (0 a 100%) do começo e do fim da faixa normal, para pintar o trilho. */
export function faixaNoTrilho(refMin: number, refMax: number, e: Escala): { ini: number; fim: number } {
  return {
    ini: (100 * paraPosicao(refMin, e)) / PASSOS,
    fim: (100 * paraPosicao(refMax, e)) / PASSOS,
  };
}
