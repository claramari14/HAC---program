// Funções com saturação usadas pelas regras. Todas são normalizadas para que
// o valor de referência (x = 1) produza exatamente 1, mantendo o corpo padrão em equilíbrio.

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/**
 * Estímulo do tipo Hill normalizado.
 * stim(0) = 0, stim(1) = 1, stim(∞) = max.
 */
export function estimulo(x: number, max: number, n = 1): number {
  const xn = Math.pow(Math.max(0, x), n);
  return (max * xn) / (max - 1 + xn);
}

/**
 * Inibição do tipo Hill normalizada (feedback negativo).
 * inib(0) = max, inib(1) = 1, inib(∞) = 0.
 */
export function inibicao(x: number, max: number, n = 1): number {
  return max / (1 + (max - 1) * Math.pow(Math.max(0, x), n));
}

/** Sigmoide logística. */
export const sigmoide = (x: number, x50: number, k: number) => 1 / (1 + Math.exp(-k * (x - x50)));

/** Sigmoide normalizada para valer 1 em x = ref. */
export const sigmoideN = (x: number, x50: number, k: number, ref = 1) =>
  sigmoide(x, x50, k) / sigmoide(ref, x50, k);

/** Interpolação linear por pontos [x, y] ordenados por x. */
export function interpolar(pontos: [number, number][], x: number): number {
  if (x <= pontos[0][0]) return pontos[0][1];
  for (let i = 1; i < pontos.length; i++) {
    const [x1, y1] = pontos[i];
    if (x <= x1) {
      const [x0, y0] = pontos[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
  }
  return pontos[pontos.length - 1][1];
}

/** Logaritmo seguro (evita -Infinity). */
export const lnSeguro = (x: number, piso = 1e-3) => Math.log(Math.max(piso, x));

/** Logaritmo com saturação em tanh: útil para respostas que se achatam nos extremos. */
export const lnSaturado = (x: number, escala: number, piso = 0.1) =>
  Math.tanh(escala * Math.log((Math.max(0, x) + piso) / (1 + piso)));
