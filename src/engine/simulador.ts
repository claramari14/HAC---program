import { calcularConfianca, detectarAchados, detectarPadroes, explicarCiclo, statusOrgaos } from './achados';
import { faseDoDia } from './ciclo';
import type { Contexto } from './contexto';
import { fatorDe, paraValoresReais } from './contexto';
import { calcularEquilibrio, classificarCiclo, normalizarEntrada, type EntradaParcial } from './motor';
import type { Entrada, Resultado, ResultadoCiclo } from './tipos';

// Ponto de entrada do motor: recebe os sliders e devolve o corpo em equilíbrio,
// os achados, os padrões, a faixa de emergência, os órgãos e a confiança.

const cacheBase = new Map<string, Record<string, number>>();

/** Corpo padrão no mesmo dia do ciclo: serve de comparação ("antes"). */
export function corpoPadrao(e: Entrada): Record<string, number> {
  const chave = `${e.ciclo.dia}|${e.ciclo.duracao}`;
  let b = cacheBase.get(chave);
  if (!b) {
    b = calcularEquilibrio(normalizarEntrada({ ciclo: { dia: e.ciclo.dia, duracao: e.ciclo.duracao } })).s;
    cacheBase.set(chave, b);
  }
  return b;
}

const DURACAO_TEXTO: Record<string, (e: Entrada) => string> = {
  regular: (e) => `cerca de ${e.ciclo.duracao} dias`,
  irregular: () => 'variando de um mês para outro',
  longos: () => 'acima de 35 dias',
  curtos: () => 'abaixo de 21 dias',
  ausente: () => 'sem menstruação',
  anovulatorio: () => 'sangramentos irregulares, sem ovulação',
  suprimido: () => 'sangramento de privação na pausa do anticoncepcional',
};

export function simular(parcial: EntradaParcial = {}): Resultado {
  const e = normalizarEntrada(parcial);
  const r = calcularEquilibrio(e);
  const base = corpoPadrao(e);
  const v = paraValoresReais(r.s, e);

  const padrao = classificarCiclo(r.d.ovul, r.d.E2rel, e);
  const cicloBase = {
    padrao,
    fixado: e.ciclo.padrao !== 'auto',
    ovulacao: r.d.ovul,
    fase: faseDoDia(e.ciclo.dia, e.ciclo.duracao),
    diaEfetivo: r.d.dEff,
    duracaoEstimada: DURACAO_TEXTO[padrao](e),
    sangramento: e.ciclo.sangramento,
    anticoncepcional: e.ciclo.anticoncepcional,
  };
  const parcialCtx = { e, s: r.s, v, base, d: r.d, contrib: r.contrib, endo: r.endo, f: fatorDe(e) };
  const ciclo: ResultadoCiclo = { ...cicloBase, ...explicarCiclo(parcialCtx, cicloBase) };
  const ctx: Contexto = { ...parcialCtx, ciclo };

  const achados = detectarAchados(ctx);
  const padroes = detectarPadroes(ctx);
  const graves = achados.filter((a) => a.gravidade === 'emergencia');
  const crise = graves.some((a) => a.id === 'criseAdrenal');
  const emergencia = graves.length
    ? {
        ativo: true,
        titulo: crise ? 'Sinais de crise adrenal' : graves[0].texto,
        sinais: graves.map((a) => a.texto),
        frases: [
          'Isto exige atendimento de emergência.',
          ...(crise ? ['Siga o plano de emergência do seu endocrinologista.'] : []),
        ],
      }
    : null;

  return {
    estado: r.s,
    valores: v,
    endogeno: r.endo,
    contribuicoes: r.contrib,
    ciclo,
    achados,
    padroes,
    emergencia,
    orgaos: statusOrgaos(ctx, achados),
    confianca: calcularConfianca(ctx, achados, padroes),
    convergiu: r.convergiu,
    iteracoes: r.iteracoes,
    derivados: {
      adequacaoCortisol: r.d.adeq,
      demandaCortisol: r.d.demanda,
      ovulacao: r.d.ovul,
      homaIR: (v.glicemia * v.insulina) / 405,
      reposicaoHidrocortisona: r.d.hc,
      reposicaoFludrocortisona: r.d.fludro,
      reposicaoLevotiroxina: r.d.levo,
      reposicaoInsulina: r.d.ins,
    },
  };
}

/** Monta o contexto completo (útil para a cadeia causal na interface). */
export function contextoDe(parcial: EntradaParcial = {}): Contexto {
  const e = normalizarEntrada(parcial);
  const r = calcularEquilibrio(e);
  const res = simular(parcial);
  return { e, s: r.s, v: res.valores, base: corpoPadrao(e), d: r.d, contrib: r.contrib, endo: r.endo, ciclo: res.ciclo, f: fatorDe(e) };
}
