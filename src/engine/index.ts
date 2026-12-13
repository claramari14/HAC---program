// API pública do motor fisiológico (sem dependência de interface).
export * from './tipos';
export { VARIAVEIS, HORMONIOS, SAIDAS, FATORES, PADRAO_FATORES, variavel } from './variaveis';
export { TERMOS, TERMOS_LISTA } from './regras';
export { FONTES, fonte } from './fontes';
export { ENTRADA_PADRAO, TRATAMENTOS_PADRAO, normalizarEntrada, type EntradaParcial } from './motor';
export { simular, contextoDe, corpoPadrao } from './simulador';
export { cadeiaCausal, resumoCadeia, mecanismoAuto } from './cadeia';
export { referenciaAtual, paraValoresReais } from './contexto';
export { CENARIOS, cenario, type Cenario } from './cenarios';
export { NOMES_FASE, faseDoDia } from './ciclo';
