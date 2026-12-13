// Agrupamentos da interface (por glândula, por tema de estilo de vida e por exame).

export type Grupo = { titulo: string; descricao?: string; ids: string[] };

export const GRUPOS_HORMONIOS: Grupo[] = [
  { titulo: 'Hipotálamo', descricao: 'O "centro de comando" no cérebro, que dá as ordens para a hipófise.', ids: ['crh', 'trh', 'gnrh', 'ghrh', 'dopamina'] },
  { titulo: 'Hipófise', descricao: 'Glândula pequena na base do cérebro que comanda as outras glândulas.', ids: ['acth', 'tsh', 'fsh', 'lh', 'gh', 'prolactina', 'adh', 'ocitocina'] },
  { titulo: 'Tireoide e paratireoides', ids: ['t4l', 't3l', 'calcitonina', 'pth'] },
  { titulo: 'Adrenais', descricao: 'Duas glândulas em cima dos rins: o córtex faz cortisol, aldosterona e andrógenos; a medula faz adrenalina.', ids: ['cortisol', 'aldosterona', 'ohp17', 'dheas', 'androstenediona', 'adrenalina', 'noradrenalina'] },
  { titulo: 'Pâncreas e intestino', ids: ['insulina', 'glucagon', 'glp1'] },
  { titulo: 'Ovários', ids: ['estradiol', 'progesterona', 'testosterona', 'shbg'] },
  { titulo: 'Rins e coração', ids: ['renina', 'epo', 'calcitriol', 'bnp'] },
  { titulo: 'Metabolismo, sono e fome', ids: ['igf1', 'leptina', 'grelina', 'melatonina', 'vitd'] },
];

export const GRUPOS_ESTILO: Grupo[] = [
  { titulo: 'Mente e sono', ids: ['estresse', 'sonoHoras', 'sonoQualidade', 'telaNoite', 'cafeina', 'alcool'] },
  { titulo: 'Alimentação', ids: ['energia', 'acucar', 'sal', 'calcioDieta', 'iodo', 'jejum'] },
  { titulo: 'Corpo e ambiente', ids: ['atividade', 'imc', 'sol'] },
];

export const GRUPO_AGUDO: Grupo = {
  titulo: 'Doença e situações agudas',
  descricao: 'Febre, infecção, cirurgia, vômitos e desidratação. No modo "efeito em horas", só estes fatores mudam o corpo rapidamente.',
  ids: ['estresseFisico', 'vomitos', 'desidratacao'],
};

export const GRUPO_ENZIMAS: Grupo = {
  titulo: 'Enzimas e órgãos das adrenais',
  descricao: 'Para simular doenças congênitas (HAC) ou a perda da função da adrenal (doença de Addison).',
  ids: ['cyp21', 'cortexAdrenal'],
};

export const GRUPOS_EXAMES: Grupo[] = [
  { titulo: 'Eixo do estresse (adrenal)', ids: ['acth', 'cortisol', 'aldosterona', 'renina', 'ohp17', 'dheas', 'androstenediona'] },
  { titulo: 'Tireoide', ids: ['tsh', 't4l', 't3l'] },
  { titulo: 'Glicose', ids: ['glicemia', 'hba1c', 'insulina'] },
  { titulo: 'Ovários e ciclo', ids: ['estradiol', 'progesterona', 'lh', 'fsh', 'prolactina', 'testosterona', 'testosteronaLivre', 'shbg'] },
  { titulo: 'Sais e água', ids: ['sodio', 'potassio', 'osmolalidade', 'hidratacao'] },
  { titulo: 'Cálcio e ossos', ids: ['calcio', 'pth', 'vitd', 'calcitriol'] },
  { titulo: 'Sangue', ids: ['hemoglobina', 'ferritina', 'epo'] },
  { titulo: 'Sinais vitais', ids: ['pas', 'pad', 'fc', 'temperatura'] },
  { titulo: 'Outros', ids: ['igf1', 'leptina', 'bnp'] },
];

/** Índices de 0 a 100+ (não são exames de laboratório). */
export const INDICES = ['sensibilidadeInsulina', 'saudeOssea', 'massaMuscular', 'imunidade', 'sono', 'humor', 'disposicao', 'apetite', 'retencao'];

export const NOMES_ORGAOS: Record<string, string> = {
  hipotalamo: 'Hipotálamo', hipofise: 'Hipófise', pineal: 'Pineal', tireoide: 'Tireoide', paratireoides: 'Paratireoides',
  timo: 'Timo', adrenais: 'Adrenais', pancreas: 'Pâncreas', ovarios: 'Ovários', cerebro: 'Cérebro', coracao: 'Coração',
  pulmoes: 'Pulmões', figado: 'Fígado', estomago: 'Estômago', intestinos: 'Intestinos', rins: 'Rins', baco: 'Baço',
  bexiga: 'Bexiga', utero: 'Útero', mamas: 'Mamas', vasos: 'Vasos', ossos: 'Ossos', musculos: 'Músculos', pele: 'Pele',
  gordura: 'Gordura', sangue: 'Sangue',
};

export const GLANDULAS = ['hipotalamo', 'hipofise', 'pineal', 'tireoide', 'paratireoides', 'timo', 'adrenais', 'pancreas', 'ovarios'];
