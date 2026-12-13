import type { EntradaParcial } from './motor';

export type Cenario = {
  id: string;
  /** Número do cenário na lista da especificação (variações compartilham o número). */
  grupo: number;
  nome: string;
  descricao: string;
  entrada: EntradaParcial;
  avisos?: string[];
};

const AVISOS_HAC = [
  'Em febre, vômito, infecção ou cirurgia, a dose de estresse segue o plano escrito do endocrinologista.',
  'Vômitos que impedem tomar o remédio exigem atendimento de emergência.',
  'Levar o cartão de emergência ajuda a equipe a agir rápido.',
];

const HAC_PERDEDORA = { cyp21: 0.5 };
const HAC_TRATADA = { hidrocortisona: 'adequada', fludrocortisona: 'adequada' } as const;

export const CENARIOS: Cenario[] = [
  {
    id: 'padrao', grupo: 1, nome: 'Corpo padrão',
    descricao: 'Mulher de 24 anos saudável, no 7º dia do ciclo, dormindo bem, comendo o suficiente e fazendo exercício regular.',
    entrada: {},
  },
  {
    id: 'estresseCronico', grupo: 2, nome: 'Estresse crônico',
    descricao: 'Trabalho muito estressante por meses, sono curto e agitado, celular até tarde e bastante café.',
    entrada: { fatores: { estresse: 8.5, sonoHoras: 6, sonoQualidade: 5, telaNoite: 6, cafeina: 300 } },
  },
  {
    id: 'privacaoSono', grupo: 3, nome: 'Privação de sono',
    descricao: 'Dormindo cerca de 4 horas e meia por noite, com tela até dormir e café para aguentar o dia.',
    entrada: { fatores: { sonoHoras: 4.5, sonoQualidade: 5, telaNoite: 7, cafeina: 250 } },
  },
  {
    id: 'acucarSedentarismo', grupo: 4, nome: 'Muito açúcar e sedentarismo',
    descricao: 'Dieta rica em doces e ultraprocessados, comendo além do necessário, sem exercício e com excesso de peso.',
    entrada: { fatores: { acucar: 9, atividade: 0, imc: 30, energia: 120 } },
  },
  {
    id: 'hipotireoidismo', grupo: 5, nome: 'Hipotireoidismo',
    descricao: 'A tireoide produz pouco T4 (por exemplo, na tireoidite de Hashimoto). A hipófise reage aumentando o TSH.',
    entrada: { fixados: { t4l: 0.45 } },
  },
  {
    id: 'hipertireoidismo', grupo: 5, nome: 'Hipertireoidismo',
    descricao: 'A tireoide produz T4 demais (por exemplo, na doença de Graves). A hipófise "desliga" o TSH.',
    entrada: { fixados: { t4l: 2.6 } },
  },
  {
    id: 'dm1SemInsulina', grupo: 6, nome: 'Diabetes tipo 1 sem insulina',
    descricao: 'O pâncreas parou de produzir insulina (o sistema imune destruiu as células beta) e não há tratamento.',
    entrada: { fixados: { insulina: 0 } },
  },
  {
    id: 'dm1ComInsulina', grupo: 6, nome: 'Diabetes tipo 1 com insulina adequada',
    descricao: 'O mesmo pâncreas sem insulina, agora com insulina aplicada na medida certa.',
    entrada: { fixados: { insulina: 0 }, tratamentos: { insulina: 'adequada' } },
  },
  {
    id: 'resistenciaSOP', grupo: 7, nome: 'Resistência à insulina e SOP',
    descricao: 'Excesso de peso, muito açúcar, pouco exercício e sono curto. A insulina alta estimula os ovários a produzir andrógenos.',
    entrada: { fatores: { imc: 33, acucar: 8, atividade: 20, sonoHoras: 6.5 } },
  },
  {
    id: 'hacSemTratamento', grupo: 8, nome: 'HAC clássica perdedora de sal sem tratamento',
    descricao: 'A 21-hidroxilase funciona quase nada (cerca de 0,5%). Faltam cortisol e aldosterona, e sobram andrógenos.',
    entrada: { fatores: HAC_PERDEDORA },
    avisos: AVISOS_HAC,
  },
  {
    id: 'hacTratada', grupo: 9, nome: 'HAC perdedora de sal com tratamento adequado',
    descricao: 'Mesma enzima, com hidrocortisona e fludrocortisona adequadas. O corpo volta para perto do equilíbrio.',
    entrada: { fatores: HAC_PERDEDORA, tratamentos: HAC_TRATADA },
    avisos: AVISOS_HAC,
  },
  {
    id: 'hacDoencaSemDose', grupo: 10, nome: 'HAC tratada em dia de doença, sem dose de estresse',
    descricao: 'Febre alta por infecção, mantendo a dose habitual. O corpo precisaria de 2 a 3 vezes mais cortisol. Efeito nas primeiras horas.',
    entrada: { fatores: { ...HAC_PERDEDORA, estresseFisico: 7 }, tratamentos: HAC_TRATADA, modo: 'agudo' },
    avisos: AVISOS_HAC,
  },
  {
    id: 'hacDoencaComDose', grupo: 10, nome: 'HAC tratada em dia de doença, com dose de estresse',
    descricao: 'A mesma febre, agora com a dose de estresse feita conforme o plano do endocrinologista. Efeito nas primeiras horas.',
    entrada: { fatores: { ...HAC_PERDEDORA, estresseFisico: 7 }, tratamentos: { ...HAC_TRATADA, doseEstresse: true }, modo: 'agudo' },
    avisos: AVISOS_HAC,
  },
  {
    id: 'hacDoencaVomitos', grupo: 10, nome: 'HAC em dia de doença com vômitos',
    descricao: 'Febre e vômitos repetidos: mesmo com a dose de estresse, o comprimido não fica no estômago. Efeito nas primeiras horas.',
    entrada: { fatores: { ...HAC_PERDEDORA, estresseFisico: 6, vomitos: 1 }, tratamentos: { ...HAC_TRATADA, doseEstresse: true }, modo: 'agudo' },
    avisos: AVISOS_HAC,
  },
  {
    id: 'hacExcesso', grupo: 11, nome: 'HAC com excesso de glicocorticoide',
    descricao: 'Hidrocortisona acima do necessário por meses: os andrógenos somem, mas aparecem efeitos de Cushing.',
    entrada: { fatores: HAC_PERDEDORA, tratamentos: { hidrocortisona: 'excessiva', fludrocortisona: 'adequada' } },
    avisos: AVISOS_HAC,
  },
  {
    id: 'addison', grupo: 12, nome: 'Doença de Addison',
    descricao: 'O córtex das adrenais foi destruído (geralmente por autoimunidade). Faltam cortisol, aldosterona e andrógenos adrenais. Sem tratamento.',
    entrada: { fatores: { cortexAdrenal: 0 } },
    avisos: ['Insuficiência adrenal exige acompanhamento com endocrinologista e plano para dias de doença.'],
  },
  {
    id: 'cushing', grupo: 13, nome: 'Síndrome de Cushing',
    descricao: 'Um pequeno tumor na hipófise produz ACTH em excesso (doença de Cushing), e as adrenais fabricam cortisol demais.',
    entrada: { fixados: { acth: 4 } },
  },
  {
    id: 'hiperprolactinemia', grupo: 14, nome: 'Hiperprolactinemia',
    descricao: 'A hipófise produz prolactina demais (por exemplo, por um prolactinoma). A prolactina freia o ciclo.',
    entrada: { fixados: { prolactina: 8 } },
  },
  {
    id: 'deficienciaVitD', grupo: 15, nome: 'Deficiência de vitamina D',
    descricao: 'Quase sem sol e com pouco cálcio na dieta.',
    entrada: { fatores: { sol: 0, calcioDieta: 600 } },
  },
  {
    id: 'amenorreiaEnergia', grupo: 16, nome: 'Amenorreia por déficit de energia',
    descricao: 'Muito exercício e pouca comida para o que se gasta, com peso baixo. O hipotálamo desliga o ciclo para economizar energia.',
    entrada: { fatores: { energia: 70, atividade: 600, imc: 18 } },
  },
  {
    id: 'anovulacao', grupo: 17, nome: 'Ciclo sem ovulação',
    descricao: 'Ciclos em que o folículo não chega a ovular: sem corpo lúteo, sem progesterona.',
    entrada: { ciclo: { padrao: 'anovulatorio', dia: 21 } },
  },
  {
    id: 'sangramentoIntenso', grupo: 18, nome: 'Sangramento menstrual intenso com anemia',
    descricao: 'Menstruações muito volumosas todos os meses: o ferro vai acabando e a hemoglobina cai.',
    entrada: { ciclo: { sangramento: 'intenso' } },
  },
  {
    id: 'anticoncepcional', grupo: 19, nome: 'Uso de anticoncepcional hormonal',
    descricao: 'Pílula combinada: suprime a ovulação e muda a leitura de vários exames.',
    entrada: { ciclo: { anticoncepcional: true } },
  },
  {
    id: 'faseFolicular', grupo: 20, nome: 'Fase folicular (dia 7)',
    descricao: 'Primeira metade do ciclo: o estradiol vai subindo e a progesterona está baixa.',
    entrada: { ciclo: { dia: 7 } },
  },
  {
    id: 'faseLutea', grupo: 20, nome: 'Fase lútea (dia 21)',
    descricao: 'Depois da ovulação: a progesterona está no auge, a temperatura sobe um pouco e a fome tende a aumentar.',
    entrada: { ciclo: { dia: 21 } },
  },
];

export const cenario = (id: string) => {
  const c = CENARIOS.find((x) => x.id === id);
  if (!c) throw new Error(`Cenário desconhecido: ${id}`);
  return c;
};
