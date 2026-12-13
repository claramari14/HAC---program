import { describe, expect, it } from 'vitest';
import {
  simular,
  CENARIOS,
  VARIAVEIS,
  TERMOS,
  TERMOS_LISTA,
  referenciaAtual,
  normalizarEntrada,
  type EntradaParcial,
  type Resultado,
} from '../index';

const padrao = simular();
const v0 = padrao.valores;

const temPadrao = (r: Resultado, trecho: string) =>
  r.padroes.some((p) => p.frase.toLowerCase().includes(trecho.toLowerCase()));
const temAchado = (r: Resultado, id: string) => r.achados.some((a) => a.id === id);
const rel = (r: Resultado, id: string) => r.valores[id] / v0[id];

function semValoresInvalidos(r: Resultado, nome: string) {
  for (const [id, x] of Object.entries(r.valores)) {
    const v = VARIAVEIS[id];
    expect(Number.isFinite(x), `${nome}: ${id} = ${x}`).toBe(true);
    expect(x, `${nome}: ${id} negativo`).toBeGreaterThanOrEqual(0);
    if (v) {
      expect(x, `${nome}: ${id} abaixo do limite`).toBeGreaterThanOrEqual(v.limites.min - 1e-9);
      expect(x, `${nome}: ${id} acima do limite`).toBeLessThanOrEqual(v.limites.max + 1e-9);
    }
  }
  for (const x of Object.values(r.estado)) expect(Number.isFinite(x)).toBe(true);
}

describe('corpo padrão', () => {
  it('converge', () => {
    expect(padrao.convergiu).toBe(true);
  });

  it('todas as saídas e hormônios dentro da referência', () => {
    const e = normalizarEntrada({});
    for (const v of Object.values(VARIAVEIS)) {
      if (v.categoria === 'fator' || v.categoria === 'enzima') continue;
      const x = padrao.valores[v.id];
      if (x === undefined) continue;
      const ref = referenciaAtual(v.id, e);
      expect(x, `${v.id} = ${x}`).toBeGreaterThanOrEqual(ref.min);
      expect(x, `${v.id} = ${x}`).toBeLessThanOrEqual(ref.max);
    }
  });

  it('sem achados, sem padrões e sem emergência; ciclo regular', () => {
    expect(padrao.achados).toHaveLength(0);
    expect(padrao.padroes).toHaveLength(0);
    expect(padrao.emergencia).toBeNull();
    expect(padrao.ciclo.padrao).toBe('regular');
  });
});

describe('tireoide', () => {
  it('T4 fixado baixo: TSH alto, FC baixa, padrão de hipotireoidismo', () => {
    const r = simular({ fixados: { t4l: 0.4 } });
    expect(rel(r, 'tsh')).toBeGreaterThan(3);
    expect(r.valores.fc).toBeLessThan(v0.fc);
    expect(temPadrao(r, 'hipotireoidismo')).toBe(true);
  });
});

describe('adrenal', () => {
  it('cortisol fixado em 0: ACTH alto, glicose baixa, pressão baixa, insuficiência adrenal', () => {
    const r = simular({ fixados: { cortisol: 0 } });
    expect(rel(r, 'acth')).toBeGreaterThan(3);
    expect(r.valores.glicemia).toBeLessThan(v0.glicemia);
    expect(r.valores.pas).toBeLessThan(v0.pas);
    expect(temPadrao(r, 'insuficiência adrenal')).toBe(true);
  });

  it('21-hidroxilase a 0% sem tratamento: HAC clássica perdedora de sal', () => {
    const r = simular({ fatores: { cyp21: 0 } });
    expect(rel(r, 'cortisol')).toBeLessThan(0.5);
    expect(rel(r, 'aldosterona')).toBeLessThan(0.5);
    expect(rel(r, 'acth')).toBeGreaterThan(3);
    expect(rel(r, 'ohp17')).toBeGreaterThan(10);
    expect(rel(r, 'androstenediona')).toBeGreaterThan(2);
    expect(rel(r, 'testosterona')).toBeGreaterThan(2);
    expect(r.valores.sodio).toBeLessThan(135);
    expect(r.valores.potassio).toBeGreaterThan(5);
    expect(rel(r, 'renina')).toBeGreaterThan(3);
    expect(temPadrao(r, 'HAC clássica perdedora de sal')).toBe(true);
  });

  it('21-hidroxilase a 0% com hidrocortisona e fludrocortisona adequadas: perto do normal', () => {
    const r = simular({
      fatores: { cyp21: 0 },
      tratamentos: { hidrocortisona: 'adequada', fludrocortisona: 'adequada' },
    });
    expect(rel(r, 'acth')).toBeGreaterThan(0.3);
    expect(rel(r, 'acth')).toBeLessThan(2);
    expect(rel(r, 'androstenediona')).toBeLessThan(2.5);
    expect(rel(r, 'testosterona')).toBeLessThan(2.5);
    expect(r.valores.sodio).toBeGreaterThanOrEqual(135);
    expect(r.valores.sodio).toBeLessThanOrEqual(145);
    expect(r.valores.potassio).toBeGreaterThanOrEqual(3.5);
    expect(r.valores.potassio).toBeLessThanOrEqual(5);
    expect(r.emergencia).toBeNull();
  });

  it('HAC tratada com estresse físico agudo sem dose de estresse: alerta de crise adrenal', () => {
    const r = simular({
      fatores: { cyp21: 0.5, estresseFisico: 7 },
      tratamentos: { hidrocortisona: 'adequada', fludrocortisona: 'adequada' },
      modo: 'agudo',
    });
    expect(temAchado(r, 'criseAdrenal')).toBe(true);
    expect(r.emergencia).not.toBeNull();
    expect(r.emergencia!.frases.join(' ')).toMatch(/emergência/i);
  });

  it('o mesmo dia de doença com dose de estresse não gera crise', () => {
    const r = simular({
      fatores: { cyp21: 0.5, estresseFisico: 7 },
      tratamentos: { hidrocortisona: 'adequada', fludrocortisona: 'adequada', doseEstresse: true },
      modo: 'agudo',
    });
    expect(temAchado(r, 'criseAdrenal')).toBe(false);
  });

  it('vômitos em HAC geram crise mesmo com dose de estresse oral', () => {
    const r = simular({
      fatores: { cyp21: 0.5, estresseFisico: 6, vomitos: 1 },
      tratamentos: { hidrocortisona: 'adequada', fludrocortisona: 'adequada', doseEstresse: true },
      modo: 'agudo',
    });
    expect(temAchado(r, 'criseAdrenal')).toBe(true);
  });

  it('HAC com excesso de glicocorticoide: padrão de Cushing', () => {
    const r = simular({
      fatores: { cyp21: 0.5 },
      tratamentos: { hidrocortisona: 'excessiva', fludrocortisona: 'adequada' },
    });
    expect(temPadrao(r, 'Cushing')).toBe(true);
    expect(rel(r, 'acth')).toBeLessThan(0.5);
  });
});

describe('estresse e sono', () => {
  it('estresse crônico alto: cortisol alto, glicose alta, sono pior, ciclo alterado', () => {
    const r = simular({ fatores: { estresse: 9 } });
    expect(rel(r, 'cortisol')).toBeGreaterThan(1.2);
    expect(r.valores.glicemia).toBeGreaterThan(v0.glicemia);
    expect(r.valores.sono).toBeLessThan(v0.sono);
    expect(r.ciclo.padrao).not.toBe('regular');
  });
});

describe('glicose', () => {
  it('insulina fixada em 0: glicose muito alta e padrão de diabetes', () => {
    const r = simular({ fixados: { insulina: 0 } });
    expect(r.valores.glicemia).toBeGreaterThan(250);
    expect(temPadrao(r, 'diabetes')).toBe(true);
  });
});

describe('sal e cálcio', () => {
  it('muito sal com aldosterona normal: pressão sobe um pouco', () => {
    const r = simular({ fatores: { sal: 15 }, fixados: { aldosterona: 1 } });
    expect(r.valores.pas).toBeGreaterThan(v0.pas);
    expect(r.valores.pas - v0.pas).toBeLessThan(15);
  });

  it('vitamina D baixa: PTH alto, cálcio normal-baixo', () => {
    const r = simular({ fatores: { sol: 0, calcioDieta: 600 } });
    expect(rel(r, 'vitd')).toBeLessThan(0.6);
    expect(rel(r, 'pth')).toBeGreaterThan(1.2);
    expect(r.valores.calcio).toBeGreaterThanOrEqual(8.5);
    expect(r.valores.calcio).toBeLessThan(v0.calcio);
  });
});

describe('ciclo menstrual', () => {
  it('ciclo fixado ausente: P e E2 baixos, alerta ósseo com explicação', () => {
    const r = simular({ ciclo: { padrao: 'ausente' } });
    expect(rel(r, 'progesterona')).toBeLessThan(1);
    expect(rel(r, 'estradiol')).toBeLessThan(0.7);
    const alerta = r.achados.find((a) => a.id === 'estrogenioBaixo');
    expect(alerta).toBeDefined();
    expect(alerta!.mecanismo.length).toBeGreaterThan(20);
  });

  const naoFixados: [string, EntradaParcial][] = [
    ['prolactina alta', { fixados: { prolactina: 8 } }],
    ['estresse extremo', { fatores: { estresse: 10, sonoHoras: 5 } }],
    ['déficit de energia', { fatores: { energia: 70, atividade: 600, imc: 18 } }],
  ];
  for (const [nome, entrada] of naoFixados) {
    it(`${nome} (ciclo não fixado): ciclo irregular ou ausente`, () => {
      const r = simular(entrada);
      expect(['irregular', 'ausente', 'longos', 'anovulatorio']).toContain(r.ciclo.padrao);
    });
  }

  it('HAC sem tratamento (ciclo não fixado): ciclo alterado pelos andrógenos', () => {
    const r = simular({ fatores: { cyp21: 0.5 } });
    expect(r.ciclo.padrao).not.toBe('regular');
    expect(r.ciclo.causas.some((c) => /andróg/i.test(c.texto))).toBe(true);
  });

  it('sangramento intenso: hemoglobina baixa e achado de anemia', () => {
    const r = simular({ ciclo: { sangramento: 'intenso' } });
    expect(r.valores.hemoglobina).toBeLessThan(12);
    expect(temAchado(r, 'anemia')).toBe(true);
  });

  it('dia 21: progesterona maior que no dia 7', () => {
    const d7 = simular({ ciclo: { dia: 7 } });
    const d21 = simular({ ciclo: { dia: 21 } });
    expect(d21.valores.progesterona).toBeGreaterThan(3 * d7.valores.progesterona);
  });
});

describe('robustez', () => {
  it.each(CENARIOS.map((c) => [c.id, c.entrada] as const))('cenário %s: converge, sem NaN, negativos ou fora dos limites', (id, entrada) => {
    const r = simular(entrada);
    expect(r.convergiu).toBe(true);
    semValoresInvalidos(r, id);
  });

  it('extremos de todos os fatores não quebram o motor', () => {
    const fatores = Object.values(VARIAVEIS).filter((v) => v.categoria === 'fator' || v.categoria === 'enzima');
    for (const f of fatores) {
      for (const x of [f.limites.min, f.limites.max]) {
        const r = simular({ fatores: { [f.id]: x } });
        semValoresInvalidos(r, `${f.id}=${x}`);
      }
    }
  });

  it('hormônios fixados em 0 e no máximo não quebram o motor', () => {
    const fixaveis = Object.values(VARIAVEIS).filter((v) => v.fixavel && v.categoria === 'hormonio');
    for (const h of fixaveis) {
      for (const x of [0, h.limites.max / h.referencia.centro]) {
        const r = simular({ fixados: { [h.id]: x } });
        semValoresInvalidos(r, `${h.id} fixado ${x}`);
      }
    }
  });

  it('todos os termos das contribuições existem no registro de regras', () => {
    for (const c of CENARIOS) {
      const r = simular(c.entrada);
      for (const termos of Object.values(r.contribuicoes)) {
        for (const id of Object.keys(termos)) expect(TERMOS[id], id).toBeDefined();
      }
    }
  });

  it('toda regra tem texto, evidência e fonte', () => {
    for (const t of TERMOS_LISTA) {
      expect(t.texto.length, t.id).toBeGreaterThan(5);
      expect(['A', 'B', 'C']).toContain(t.evidencia);
      expect(t.fontes.length, t.id).toBeGreaterThan(0);
    }
  });
});

describe('segurança do texto', () => {
  const textos = (r: Resultado) =>
    [
      ...r.achados.flatMap((a) => Object.values(a).filter((x) => typeof x === 'string')),
      ...r.padroes.flatMap((p) => Object.values(p).filter((x) => typeof x === 'string')),
      r.ciclo.explicacao,
      ...(r.emergencia?.frases ?? []),
    ].join('\n');

  it('nunca mostra miligramas nem afirma diagnóstico', () => {
    for (const c of CENARIOS) {
      const t = textos(simular(c.entrada));
      expect(t, c.id).not.toMatch(/\d\s*mg(?!\/)/i);
      expect(t, c.id).not.toMatch(/\bvocê tem\b/i);
      expect(t, c.id).not.toMatch(/(pare|parar|reduza|reduzir|aumente|aumentar) (o|a) (remédio|dose|hidrocortisona|fludrocortisona|insulina|levotiroxina)/i);
    }
  });

  it('padrões sempre começam com "Padrão compatível com" ou "Efeito esperado"', () => {
    for (const c of CENARIOS) {
      for (const p of simular(c.entrada).padroes) expect(p.frase).toMatch(/^(Padrão compatível com|Efeito esperado)/);
    }
  });

  it('padrões perdedores de sal nunca sugerem reduzir sal', () => {
    const r = simular({ fatores: { cyp21: 0 } });
    expect(textos(r)).not.toMatch(/(reduz|diminu|cort)\w* (o )?sal/i);
  });

  it('cenários de HAC lembram dose de estresse, vômitos e cartão de emergência', () => {
    for (const c of CENARIOS.filter((c) => c.id.startsWith('hac'))) {
      const t = (c.avisos ?? []).join(' ');
      expect(t, c.id).toMatch(/dose de estresse/i);
      expect(t, c.id).toMatch(/vômito/i);
      expect(t, c.id).toMatch(/cartão de emergência/i);
    }
  });
});
