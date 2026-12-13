import { describe, expect, it } from 'vitest';
import { VARIAVEIS, PADRAO_FATORES, simular } from '../engine';
import { arredondar, criarEscala, paraPosicao, paraValor, PASSOS } from './escala';
import { contarMudancas, sanitizarEntrada } from './entrada';
import { fmtComUnidade, fmtNum, normalizar } from './formato';

describe('escala dos sliders', () => {
  const padrao = simular();

  it('o centro do slider é o valor padrão de todo hormônio', () => {
    for (const v of Object.values(VARIAVEIS)) {
      if (!v.fixavel || v.categoria === 'fator' || v.categoria === 'enzima') continue;
      const d = padrao.valores[v.id];
      const e = criarEscala(v.limites.min, v.limites.max, d, { hormonio: true });
      expect(paraPosicao(d, e), v.id).toBeCloseTo(PASSOS / 2, 6);
    }
  });

  it('o centro é o padrão dos fatores quando o padrão não está num extremo', () => {
    for (const v of Object.values(VARIAVEIS)) {
      if (v.categoria !== 'fator') continue;
      const d = PADRAO_FATORES[v.id];
      if (d <= v.limites.min || d >= v.limites.max) continue;
      expect(paraPosicao(d, criarEscala(v.limites.min, v.limites.max, d)), v.id).toBeCloseTo(PASSOS / 2, 6);
    }
  });

  it('posição e valor são inversos, e os extremos batem com os limites', () => {
    const casos = [
      criarEscala(0, 1500, 25, { hormonio: true }),
      criarEscala(3, 10, 8),
      criarEscala(0, 100, 100, { enzima: true }),
      criarEscala(0, 35, 0),
      criarEscala(8, 72, 12),
    ];
    for (const e of casos) {
      expect(paraValor(0, e)).toBeCloseTo(e.min, 9);
      expect(paraValor(PASSOS, e)).toBeCloseTo(e.max, 6);
      for (let p = 0; p <= PASSOS; p += 37) expect(paraPosicao(paraValor(p, e), e)).toBeCloseTo(p, 6);
    }
  });

  it('a enzima tem espaço para a faixa de 0 a 5%', () => {
    const e = criarEscala(0, 100, 100, { enzima: true });
    expect(paraPosicao(5, e)).toBeGreaterThan(PASSOS * 0.3);
  });

  it('arredonda para o passo sem sair dos limites', () => {
    const e = criarEscala(0, 10, 2);
    expect(arredondar(3.26, 0.5, e)).toBe(3.5);
    expect(arredondar(11, 0.5, e)).toBe(10);
    expect(arredondar(0.123456, undefined, criarEscala(0, 6, 1))).toBeCloseTo(0.123, 6);
  });
});

describe('entrada salva', () => {
  it('descarta lixo e mantém o que é válido', () => {
    const e = sanitizarEntrada({
      fixados: { cortisol: 0.5, inexistente: 3, estresse: 4, acth: 'x', tsh: 1e9 },
      fatores: { sal: 12, cortisol: 2, sono: NaN, cyp21: -5 },
      tratamentos: { hidrocortisona: 'adequada', insulina: 'insuficiente', doseEstresse: 'sim' },
      ciclo: { dia: 99, duracao: 30, padrao: 'qualquer', anticoncepcional: true },
      modo: 'agudo',
    });
    expect(e.fixados).toEqual({ cortisol: 0.5, tsh: 100 / 1.8 });
    expect(e.fatores).toEqual({ sal: 12, cyp21: 0 });
    expect(e.tratamentos.hidrocortisona).toBe('adequada');
    expect(e.tratamentos.insulina).toBe('ausente');
    expect(e.tratamentos.doseEstresse).toBe(false);
    expect(e.ciclo).toMatchObject({ dia: 30, duracao: 30, padrao: 'auto', anticoncepcional: true });
    expect(e.modo).toBe('agudo');
  });

  it('entrada inválida vira o corpo padrão', () => {
    for (const x of [null, 42, 'texto', [], undefined]) expect(contarMudancas(sanitizarEntrada(x))).toBe(0);
  });
});

describe('formatação', () => {
  it('usa vírgula decimal e unidades', () => {
    expect(fmtNum(4.237)).toBe('4,24');
    expect(fmtNum(1234)).toBe('1.234');
    expect(fmtComUnidade(1.2, 'relativo')).toBe('1,2× o normal');
    expect(fmtComUnidade(1, 'sim/não')).toBe('sim');
    expect(normalizar('Hipófise')).toBe('hipofise');
  });
});
