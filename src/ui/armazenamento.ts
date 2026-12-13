// localStorage sempre protegido por try/catch: modo privado, cota cheia ou
// dados corrompidos não podem quebrar o simulador.

const PREFIXO = 'simulador-endocrino:';

export function ler<T>(chave: string, padrao: T): T {
  try {
    const bruto = globalThis.localStorage?.getItem(PREFIXO + chave);
    if (bruto == null) return padrao;
    return JSON.parse(bruto) as T;
  } catch {
    return padrao;
  }
}

export function gravar(chave: string, valor: unknown): boolean {
  try {
    globalThis.localStorage?.setItem(PREFIXO + chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function apagar(chave: string): void {
  try {
    globalThis.localStorage?.removeItem(PREFIXO + chave);
  } catch {
    /* sem armazenamento disponível */
  }
}
