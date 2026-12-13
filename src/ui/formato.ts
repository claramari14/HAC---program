// Formatação de números em português do Brasil.

export function fmtNum(x: number): string {
  if (!Number.isFinite(x)) return '–';
  const a = Math.abs(x);
  const casas = a === 0 ? 0 : a >= 100 ? 0 : a >= 10 ? 1 : a >= 0.1 ? 2 : 3;
  return x.toLocaleString('pt-BR', { maximumFractionDigits: casas });
}

export function fmtPct(x: number): string {
  if (!Number.isFinite(x)) return '–';
  const casas = x > 0 && x < 10 ? 1 : 0;
  return `${x.toLocaleString('pt-BR', { maximumFractionDigits: casas })}%`;
}

/** Valor com unidade. Variáveis "relativas" aparecem como "1,2× o normal". */
export function fmtComUnidade(x: number, unidade: string): string {
  if (unidade === 'relativo') return `${fmtNum(x)}× o normal`;
  if (unidade === 'sim/não') return x >= 0.5 ? 'sim' : 'não';
  if (unidade === '%' || unidade.startsWith('% ')) return `${fmtNum(x)}${unidade === '%' ? '%' : ' ' + unidade}`;
  return `${fmtNum(x)} ${unidade}`;
}

/** Remove acentos e passa para minúsculas, para a busca. */
export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
