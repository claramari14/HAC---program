import { faseDoDia } from './ciclo';
import type { Derivados } from './motor';
import type { Entrada, Faixa, FaseCiclo, ResultadoCiclo } from './tipos';
import { PADRAO_FATORES, VARIAVEIS } from './variaveis';

/** Tudo o que os detectores de achados e padrões precisam saber sobre o equilíbrio. */
export type Contexto = {
  e: Entrada;
  /** Estado do motor (nível relativo ou valor absoluto). */
  s: Record<string, number>;
  /** Valores na unidade real. */
  v: Record<string, number>;
  /** Estado do corpo padrão no mesmo dia do ciclo, para comparar. */
  base: Record<string, number>;
  d: Derivados;
  contrib: Record<string, Record<string, number>>;
  ciclo: ResultadoCiclo;
  endo: Record<string, number>;
  f: (id: string) => number;
};

/** Converte o estado interno para unidades reais. */
export function paraValoresReais(s: Record<string, number>, e: Entrada): Record<string, number> {
  const v: Record<string, number> = {};
  for (const [id, x] of Object.entries(s)) {
    const def = VARIAVEIS[id];
    if (!def) continue;
    v[id] = def.escala === 'relativa' ? x * def.referencia.centro : x;
  }
  // O estrogênio do anticoncepcional aumenta a proteína que carrega o cortisol (CBG):
  // o cortisol TOTAL medido sobe, embora o cortisol livre (o que age) fique normal.
  if (e.ciclo.anticoncepcional && v.cortisol !== undefined) v.cortisol *= 1.6;
  return v;
}

/** Referência a usar para uma variável, considerando a fase do ciclo. */
export function referenciaAtual(id: string, e: Entrada): Faixa {
  const def = VARIAVEIS[id];
  const fase: FaseCiclo = faseDoDia(e.ciclo.dia, e.ciclo.duracao);
  const porFase = def.referenciaPorFase?.[fase];
  if (porFase && !e.ciclo.anticoncepcional) return porFase;
  if (id === 'cortisol' && e.ciclo.anticoncepcional) return { min: 8, max: 37, centro: 22 };
  return def.referencia;
}

export const fatorDe = (e: Entrada) => (id: string) => e.fatores[id] ?? PADRAO_FATORES[id];

export function direcao(id: string, ctx: Contexto): { dir: 'sobe' | 'desce' | 'estavel'; desvio: number } {
  const def = VARIAVEIS[id];
  const x = ctx.s[id];
  const b = ctx.base[id];
  if (x === undefined || b === undefined || !def) return { dir: 'estavel', desvio: 0 };
  let desvio: number;
  if (def.escala === 'relativa') desvio = Math.log((x + 0.01) / (b + 0.01));
  else desvio = (x - b) / Math.max(1e-6, def.referencia.max - def.referencia.min);
  const limiar = def.escala === 'relativa' ? 0.04 : 0.04;
  return { dir: desvio > limiar ? 'sobe' : desvio < -limiar ? 'desce' : 'estavel', desvio };
}

/** Formata um número em português, com casas decimais coerentes com a grandeza. */
export function fmt(x: number, casas?: number): string {
  const c = casas ?? (Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 10 ? 1 : 2);
  return x.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: c });
}

export function comUnidade(id: string, ctx: Contexto): string {
  const def = VARIAVEIS[id];
  const x = ctx.v[id];
  if (def.unidade === 'relativo') return `${fmt((ctx.s[id] ?? 0) * 100, 0)}% do padrão`;
  return `${fmt(x)} ${def.unidade}`;
}
