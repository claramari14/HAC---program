// Validação da entrada vinda do localStorage ou de um cenário salvo.
import {
  VARIAVEIS,
  normalizarEntrada,
  type Entrada,
  type NivelTratamento,
  type NivelInsulina,
  type PadraoCiclo,
  type Sangramento,
} from '../engine';

const NIVEIS: NivelTratamento[] = ['ausente', 'insuficiente', 'adequada', 'excessiva'];
const NIVEIS_INSULINA: NivelInsulina[] = ['ausente', 'adequada', 'excessiva'];
const PADROES: ('auto' | PadraoCiclo)[] = ['auto', 'regular', 'irregular', 'longos', 'curtos', 'ausente', 'anovulatorio'];
const SANGRAMENTOS: Sangramento[] = ['escasso', 'normal', 'intenso'];

const ehObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const lim = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function sanitizarEntrada(bruto: unknown): Entrada {
  const e = normalizarEntrada();
  if (!ehObj(bruto)) return e;

  if (ehObj(bruto.fixados)) {
    for (const [id, x] of Object.entries(bruto.fixados)) {
      const v = VARIAVEIS[id];
      if (!v || !v.fixavel || v.categoria === 'fator' || v.categoria === 'enzima' || !num(x)) continue;
      const k = v.escala === 'relativa' ? v.referencia.centro : 1;
      e.fixados[id] = lim(x, v.limites.min / k, v.limites.max / k);
    }
  }
  if (ehObj(bruto.fatores)) {
    for (const [id, x] of Object.entries(bruto.fatores)) {
      const v = VARIAVEIS[id];
      if (!v || (v.categoria !== 'fator' && v.categoria !== 'enzima') || !num(x)) continue;
      e.fatores[id] = lim(x, v.limites.min, v.limites.max);
    }
  }
  if (ehObj(bruto.tratamentos)) {
    const t = bruto.tratamentos;
    for (const k of ['hidrocortisona', 'fludrocortisona', 'levotiroxina'] as const) {
      if (NIVEIS.includes(t[k] as NivelTratamento)) e.tratamentos[k] = t[k] as NivelTratamento;
    }
    if (NIVEIS_INSULINA.includes(t.insulina as NivelInsulina)) e.tratamentos.insulina = t.insulina as NivelInsulina;
    if (typeof t.doseEstresse === 'boolean') e.tratamentos.doseEstresse = t.doseEstresse;
  }
  if (ehObj(bruto.ciclo)) {
    const c = bruto.ciclo;
    if (num(c.duracao)) e.ciclo.duracao = Math.round(lim(c.duracao, 21, 45));
    if (num(c.dia)) e.ciclo.dia = Math.round(lim(c.dia, 1, e.ciclo.duracao));
    if (PADROES.includes(c.padrao as PadraoCiclo)) e.ciclo.padrao = c.padrao as PadraoCiclo;
    if (SANGRAMENTOS.includes(c.sangramento as Sangramento)) e.ciclo.sangramento = c.sangramento as Sangramento;
    if (typeof c.anticoncepcional === 'boolean') e.ciclo.anticoncepcional = c.anticoncepcional;
  }
  if (bruto.modo === 'agudo' || bruto.modo === 'cronico') e.modo = bruto.modo;
  return e;
}

/** Quantas mudanças a entrada tem em relação ao corpo padrão. */
export function contarMudancas(e: Entrada): number {
  const p = normalizarEntrada();
  let n = Object.keys(e.fixados).length;
  for (const [id, x] of Object.entries(e.fatores)) if (x !== undefined && Math.abs(x - (p.fatores[id] ?? NaN)) > 1e-9) n++;
  for (const k of Object.keys(p.tratamentos) as (keyof typeof p.tratamentos)[]) if (e.tratamentos[k] !== p.tratamentos[k]) n++;
  for (const k of Object.keys(p.ciclo) as (keyof typeof p.ciclo)[]) if (e.ciclo[k] !== p.ciclo[k]) n++;
  if (e.modo !== p.modo) n++;
  return n;
}
