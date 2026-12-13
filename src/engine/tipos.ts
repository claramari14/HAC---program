// Tipos centrais do motor fisiológico.
// O motor não depende de nenhuma biblioteca de interface.

export type NivelEvidencia = 'A' | 'B' | 'C';

export type Categoria = 'hormonio' | 'enzima' | 'fator' | 'tratamento' | 'marcador' | 'saida';

export type Faixa = { min: number; max: number; centro: number };

export type FaseCiclo = 'menstruacao' | 'folicular' | 'ovulacao' | 'lutea';

/**
 * Hormônio, marcador, enzima, fator de estilo de vida ou saída calculada.
 *
 * Escala:
 *  - 'relativa': o motor guarda o nível relativo (0 = ausente, 1 = centro da referência).
 *    Valor real = nível × referencia.centro.
 *  - 'absoluta': o motor guarda o valor já na unidade real (fatores e saídas clínicas).
 */
export type Variable = {
  id: string;
  nome: string;
  glandula: string;
  categoria: Categoria;
  unidade: string;
  escala: 'relativa' | 'absoluta';
  referencia: Faixa;
  /** Referência que muda conforme a fase do ciclo (estradiol, progesterona, LH, FSH). */
  referenciaPorFase?: Partial<Record<FaseCiclo, Faixa>>;
  limites: { min: number; max: number };
  passo?: number;
  funcao: string;
  efeitoAlto: string[];
  efeitoBaixo: string[];
  explicacaoAusencia?: string;
  nivelEvidencia: NivelEvidencia;
  fontes: string[];
  /** Se a usuária pode fixar a variável por um slider. */
  fixavel?: boolean;
  /** Variáveis que não são medidas no laboratório comum. */
  naoMedido?: boolean;
  /** Rótulos para fatores em escala 0 a 10. */
  rotulos?: { valor: number; texto: string }[];
  /** Órgãos ligados à variável (para a ilustração e o status). */
  orgaos?: string[];
};

export type NivelTratamento = 'ausente' | 'insuficiente' | 'adequada' | 'excessiva';
export type NivelInsulina = 'ausente' | 'adequada' | 'excessiva';

export type Tratamentos = {
  hidrocortisona: NivelTratamento;
  fludrocortisona: NivelTratamento;
  doseEstresse: boolean;
  levotiroxina: NivelTratamento;
  insulina: NivelInsulina;
};

export type PadraoCiclo =
  | 'regular'
  | 'irregular'
  | 'longos'
  | 'curtos'
  | 'ausente'
  | 'anovulatorio';

export type Sangramento = 'escasso' | 'normal' | 'intenso';

export type EntradaCiclo = {
  /** Dia do ciclo, de 1 a 35. */
  dia: number;
  /** 'auto' = o motor calcula o padrão; qualquer outro valor fixa o padrão. */
  padrao: 'auto' | PadraoCiclo;
  /** Duração do ciclo em dias (21 a 45). */
  duracao: number;
  sangramento: Sangramento;
  anticoncepcional: boolean;
};

export type Modo = 'cronico' | 'agudo';

export type Entrada = {
  /** Variáveis fixadas pela usuária, em nível relativo (hormônios e marcadores). */
  fixados: Record<string, number>;
  /** Fatores de estilo de vida e enzimas, em unidade real. Ausente = valor padrão. */
  fatores: Record<string, number>;
  tratamentos: Tratamentos;
  ciclo: EntradaCiclo;
  modo: Modo;
};

/** Metadados de um termo de regra: uma influência causal de uma ou mais fontes sobre um alvo. */
export type Termo = {
  id: string;
  alvo: string;
  /** Variáveis, fatores ou tratamentos de onde vem a influência. */
  de: string[];
  /** '+' : a fonte sobe e o alvo sobe. '-' : a fonte sobe e o alvo desce. '±' : relação não monotônica. */
  sinal: '+' | '-' | '±';
  texto: string;
  evidencia: NivelEvidencia;
  fontes: string[];
};

export type Gravidade = 'leve' | 'moderada' | 'grave' | 'emergencia';

export type Achado = {
  id: string;
  texto: string;
  gravidade: Gravidade;
  mecanismo: string;
  variaveis: string[];
  orgaos: string[];
  quandoProcurar: string;
  evidencia: NivelEvidencia;
};

export type Padrao = {
  id: string;
  nome: string;
  /** Sempre na forma "padrão compatível com…". */
  frase: string;
  explicacao: string;
  gravidade: Gravidade;
  evidencia: NivelEvidencia;
  variaveis: string[];
  avisos?: string[];
};

export type StatusOrgao = 'normal' | 'atencao' | 'alterado' | 'critico';

export type ResultadoCiclo = {
  padrao: PadraoCiclo | 'suprimido';
  fixado: boolean;
  /** Chance de ovulação no ciclo, de 0 a 1. */
  ovulacao: number;
  fase: FaseCiclo;
  diaEfetivo: number;
  duracaoEstimada: string;
  sangramento: Sangramento;
  anticoncepcional: boolean;
  causas: { id: string; texto: string; peso: number }[];
  explicacao: string;
};

export type PassoCadeia = {
  de: string;
  para: string;
  termo: string;
  texto: string;
  direcaoDe: 'sobe' | 'desce' | 'entrada';
  direcaoPara: 'sobe' | 'desce';
  evidencia: NivelEvidencia;
};

export type Confianca = {
  nivel: 'alta' | 'moderada' | 'baixa';
  explicacao: string;
  proporcao: Record<NivelEvidencia, number>;
};

export type Resultado = {
  /** Nível relativo (hormônios) ou valor real (saídas), por id. */
  estado: Record<string, number>;
  /** Valor na unidade real, por id. */
  valores: Record<string, number>;
  /** Produção própria do corpo, quando há reposição (cortisol, T4, insulina). */
  endogeno: Record<string, number>;
  /** Contribuição de cada termo no equilíbrio (log do fator ou delta normalizado). */
  contribuicoes: Record<string, Record<string, number>>;
  ciclo: ResultadoCiclo;
  achados: Achado[];
  padroes: Padrao[];
  emergencia: { ativo: boolean; titulo: string; sinais: string[]; frases: string[] } | null;
  orgaos: Record<string, StatusOrgao>;
  confianca: Confianca;
  convergiu: boolean;
  iteracoes: number;
  derivados: Record<string, number>;
};
