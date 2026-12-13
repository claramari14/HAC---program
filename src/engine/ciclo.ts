import { interpolar } from './matematica';
import type { FaseCiclo } from './tipos';

// Perfis hormonais de um ciclo ovulatório normal, em unidades reais.
// Baseados nos valores medianos por fase de Stricker et al., 2006 (Clin Chem Lab Med).
// O dia da ovulação é contado de trás para frente: a fase lútea dura cerca de 14 dias.

export function diaEfetivo(dia: number, duracao: number): number {
  const d = Math.round(dia);
  return ((d - 1) % duracao) + 1;
}

export function diaOvulacao(duracao: number): number {
  return Math.max(8, duracao - 14);
}

export function faseDoDia(dia: number, duracao: number): FaseCiclo {
  const d = diaEfetivo(dia, duracao);
  const o = diaOvulacao(duracao);
  if (d <= 5) return 'menstruacao';
  if (d < o - 1) return 'folicular';
  if (d <= o + 1) return 'ovulacao';
  return 'lutea';
}

export const NOMES_FASE: Record<FaseCiclo, string> = {
  menstruacao: 'Menstruação',
  folicular: 'Fase folicular',
  ovulacao: 'Ovulação',
  lutea: 'Fase lútea',
};

/** Estradiol esperado (pg/mL) num ciclo com ovulação. */
export function estradiolNormal(dia: number, duracao: number): number {
  const d = diaEfetivo(dia, duracao);
  const o = diaOvulacao(duracao);
  if (d <= 3) return 40;
  if (d < o - 1) {
    // Subida acelerada até o pico pré-ovulatório.
    const t = (d - 3) / (o - 1 - 3);
    return 40 + (250 - 40) * Math.pow(t, 2.5);
  }
  return interpolar(
    [
      [o - 1, 250],
      [o, 180],
      [o + 2, 90],
      [o + 7, 150],
      [o + 11, 120],
      [duracao, 45],
    ],
    d,
  );
}

/** Progesterona esperada (ng/mL) vinda do ovário, num ciclo com ovulação. */
export function progesteronaOvarianaNormal(dia: number, duracao: number): number {
  const d = diaEfetivo(dia, duracao);
  const o = diaOvulacao(duracao);
  return interpolar(
    [
      [1, 0.55],
      [4, 0.35],
      [o - 1, 0.45],
      [o, 1.0],
      [o + 1, 2.0],
      [o + 3, 6],
      [o + 7, 12],
      [o + 10, 8],
      [duracao - 1, 2],
      [duracao, 1],
    ],
    d,
  );
}

/** LH esperado (mUI/mL) num ciclo com ovulação. */
export function lhNormal(dia: number, duracao: number): number {
  const d = diaEfetivo(dia, duracao);
  const o = diaOvulacao(duracao);
  return interpolar(
    [
      [1, 5],
      [6, 6],
      [o - 2, 8],
      [o - 1, 30],
      [o, 45],
      [o + 1, 15],
      [o + 3, 6],
      [o + 8, 5],
      [duracao, 4],
    ],
    d,
  );
}

/** FSH esperado (mUI/mL) num ciclo com ovulação. */
export function fshNormal(dia: number, duracao: number): number {
  const d = diaEfetivo(dia, duracao);
  const o = diaOvulacao(duracao);
  return interpolar(
    [
      [1, 7],
      [5, 6.5],
      [o - 3, 5.5],
      [o - 1, 10],
      [o, 13],
      [o + 1, 8],
      [o + 3, 4],
      [o + 9, 3.5],
      [duracao - 2, 4.5],
      [duracao, 6],
    ],
    d,
  );
}

// Valores aproximados quando não há ovulação: o folículo não completa o ciclo
// e os hormônios ficam parados num nível parecido com o da fase folicular.
export const ESTRADIOL_SEM_OVULACAO = 55;
export const PROGESTERONA_SEM_OVULACAO = 0.35;
export const LH_SEM_OVULACAO = 6;
export const FSH_SEM_OVULACAO = 6;
