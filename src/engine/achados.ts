import { mecanismoAuto, nomeDe, resumoCadeia, termosPrincipais } from './cadeia';
import type { Contexto } from './contexto';
import { comUnidade, fmt, referenciaAtual } from './contexto';
import { fatoresOvulacao } from './motor';
import { TERMOS } from './regras';
import type { Achado, Confianca, Gravidade, NivelEvidencia, Padrao, ResultadoCiclo, StatusOrgao } from './tipos';
import { HORMONIOS, VARIAVEIS } from './variaveis';

// ════════════════════════════════════════════════════════════════════════
// Frases de urgência
// ════════════════════════════════════════════════════════════════════════

export const URGENCIA = {
  emergencia: 'Isto exige atendimento de emergência agora.',
  grave: 'Procure atendimento médico ainda hoje.',
  moderada: 'Marque uma consulta médica nos próximos dias.',
  leve: 'Vale comentar na próxima consulta de rotina.',
} as const;

const ORDEM: Record<Gravidade, number> = { leve: 1, moderada: 2, grave: 3, emergencia: 4 };

type Detector = (ctx: Contexto) => Achado | Achado[] | null;

const achado = (a: Omit<Achado, 'quandoProcurar' | 'evidencia'> & { quandoProcurar?: string; evidencia?: NivelEvidencia }): Achado => ({
  quandoProcurar: URGENCIA[a.gravidade],
  evidencia: 'A',
  ...a,
});


// ════════════════════════════════════════════════════════════════════════
// Achados
// ════════════════════════════════════════════════════════════════════════

const DETECTORES: Detector[] = [
  // ─── Crise adrenal (emergência) ───
  (ctx) => {
    const { d } = ctx;
    const estFis = ctx.f('estresseFisico');
    const instavel = ctx.v.pas < 85 || ctx.v.sodio < 130 || ctx.v.potassio >= 6;
    const crise = (d.adeq < 0.6 && (estFis >= 4 || d.vom === 1)) || (d.adeq < 0.3 && instavel);
    if (!crise) return null;
    const motivo =
      d.vom === 1
        ? 'Com vômitos, o remédio tomado por boca não é absorvido. '
        : estFis >= 4 && ctx.e.tratamentos.hidrocortisona !== 'ausente' && !ctx.e.tratamentos.doseEstresse
          ? 'Na doença o corpo precisa de 2 a 3 vezes mais cortisol, e a dose de estresse não foi feita. '
          : '';
    return achado({
      id: 'criseAdrenal',
      texto: 'Risco de crise adrenal',
      gravidade: 'emergencia',
      mecanismo: `${motivo}O cortisol disponível (${fmt(d.adeq * 100, 0)}% do que o corpo precisa agora) não basta para manter a pressão, a glicose e o sódio. Sem tratamento rápido, isso pode evoluir para choque.`,
      variaveis: ['cortisol', 'pas', 'sodio', 'potassio', 'glicemia'],
      orgaos: ['adrenais', 'coracao', 'vasos', 'rins'],
      quandoProcurar: `${URGENCIA.emergencia} Siga o plano de emergência do seu endocrinologista.`,
    });
  },
  // ─── Cortisol insuficiente ───
  (ctx) => {
    const { d } = ctx;
    if (d.adeq >= 0.6) return null;
    const g: Gravidade = d.adeq < 0.3 ? 'grave' : 'moderada';
    return achado({
      id: 'cortisolInsuficiente',
      texto: 'Cortisol insuficiente para as necessidades do corpo',
      gravidade: g,
      mecanismo: `O cortisol está em ${comUnidade('cortisol', ctx)}. ${mecanismoAuto('cortisol', ctx, 'desce', 2)} Isso causa cansaço, tontura, náusea e deixa o corpo sem defesa em caso de doença.`,
      variaveis: ['cortisol', 'acth'],
      orgaos: ['adrenais'],
    });
  },
  // ─── Excesso de cortisol ───
  (ctx) => {
    const { d } = ctx;
    if (d.adeq <= 1.6 || ctx.f('estresseFisico') >= 3) return null;
    const g: Gravidade = d.adeq > 2.2 ? 'moderada' : 'leve';
    return achado({
      id: 'cortisolExcesso',
      texto: 'Excesso de cortisol',
      gravidade: g,
      mecanismo: `O cortisol está em ${comUnidade('cortisol', ctx)}. ${mecanismoAuto('cortisol', ctx, 'sobe', 2)} Por semanas, isso sobe a glicose e a pressão, acumula gordura na barriga e no rosto e enfraquece músculos e ossos.`,
      variaveis: ['cortisol'],
      orgaos: ['adrenais', 'musculos', 'ossos', 'pele'],
    });
  },
  // ─── Sódio ───
  (ctx) => {
    const na = ctx.v.sodio;
    if (na < 135) {
      const g = na < 120 ? 'emergencia' : na < 125 ? 'grave' : na < 130 ? 'moderada' : 'leve';
      return achado({
        id: 'hiponatremia', texto: 'Sódio baixo (hiponatremia)', gravidade: g,
        mecanismo: `Sódio em ${fmt(na, 0)} mEq/L. ${mecanismoAuto('sodio', ctx, 'desce', 2)}`,
        variaveis: ['sodio'], orgaos: ['rins', 'cerebro'],
      });
    }
    if (na > 145) {
      const g = na > 160 ? 'grave' : na > 150 ? 'moderada' : 'leve';
      return achado({
        id: 'hipernatremia', texto: 'Sódio alto (hipernatremia)', gravidade: g,
        mecanismo: `Sódio em ${fmt(na, 0)} mEq/L. ${mecanismoAuto('sodio', ctx, 'sobe', 2)} Isso costuma vir com muita sede.`,
        variaveis: ['sodio'], orgaos: ['rins', 'cerebro'],
      });
    }
    return null;
  },
  // ─── Potássio ───
  (ctx) => {
    const k = ctx.v.potassio;
    if (k > 5.0) {
      const g = k >= 6.5 ? 'emergencia' : k >= 6 ? 'grave' : k >= 5.5 ? 'moderada' : 'leve';
      return achado({
        id: 'hipercalemia', texto: 'Potássio alto (hipercalemia)', gravidade: g,
        mecanismo: `Potássio em ${fmt(k, 1)} mEq/L. ${mecanismoAuto('potassio', ctx, 'sobe', 2)} Potássio alto pode desregular o ritmo do coração.`,
        variaveis: ['potassio'], orgaos: ['coracao', 'rins'],
      });
    }
    if (k < 3.5) {
      const g = k < 2.5 ? 'grave' : k < 3 ? 'moderada' : 'leve';
      return achado({
        id: 'hipocalemia', texto: 'Potássio baixo (hipocalemia)', gravidade: g,
        mecanismo: `Potássio em ${fmt(k, 1)} mEq/L. ${mecanismoAuto('potassio', ctx, 'desce', 2)} Causa fraqueza, câimbras e pode afetar o coração.`,
        variaveis: ['potassio'], orgaos: ['coracao', 'musculos'],
      });
    }
    return null;
  },
  // ─── Glicose ───
  (ctx) => {
    const g = ctx.v.glicemia;
    if (g < 70) {
      const grav: Gravidade = g < 54 ? 'emergencia' : 'moderada';
      return achado({
        id: 'hipoglicemia', texto: g < 54 ? 'Hipoglicemia importante' : 'Glicose baixa (hipoglicemia)', gravidade: grav,
        mecanismo: `Glicemia em ${fmt(g, 0)} mg/dL. ${mecanismoAuto('glicemia', ctx, 'desce', 2)} Causa tremor, suor frio, fome súbita e confusão.`,
        variaveis: ['glicemia'], orgaos: ['pancreas', 'cerebro', 'figado'],
      });
    }
    if (g >= 100) {
      const cetose = ctx.s.insulina < 0.25 && g >= 250;
      const grav: Gravidade = cetose ? 'emergencia' : g >= 250 ? 'grave' : g >= 126 ? 'moderada' : 'leve';
      const texto = cetose
        ? 'Glicose muito alta com falta de insulina (risco de cetoacidose)'
        : g >= 126 ? 'Glicose de jejum na faixa de diabetes' : 'Glicose de jejum alterada (faixa de pré-diabetes)';
      return achado({
        id: 'hiperglicemia', texto, gravidade: grav,
        mecanismo: `Glicemia de jejum em ${fmt(g, 0)} mg/dL. ${mecanismoAuto('glicemia', ctx, 'sobe', 2)}${cetose ? ' Sem insulina, o corpo queima gordura sem controle e forma cetonas, que acidificam o sangue.' : ''}`,
        variaveis: ['glicemia', 'insulina'], orgaos: ['pancreas', 'figado'],
        quandoProcurar: cetose ? URGENCIA.emergencia : g >= 126 ? 'Procure um médico para confirmar com novos exames (um resultado isolado não fecha diagnóstico).' : URGENCIA.leve,
      });
    }
    return null;
  },
  (ctx) => {
    const S = ctx.v.sensibilidadeInsulina;
    const homa = (ctx.v.glicemia * ctx.v.insulina) / 405;
    if (homa <= 2.7 && !(S < 60 && ctx.s.insulina > 1.3)) return null;
    if (ctx.s.insulina < 0.3) return null; // sem insulina própria, o HOMA não se aplica
    return achado({
      id: 'resistenciaInsulina', texto: 'Resistência à insulina', gravidade: S < 45 ? 'moderada' : 'leve',
      mecanismo: `As células respondem a ${fmt(S, 0)}% do esperado à insulina (HOMA-IR estimado ${fmt(homa, 1)}; no Brasil, acima de cerca de 2,7 sugere resistência). ${mecanismoAuto('sensibilidadeInsulina', ctx, 'desce', 2)} O pâncreas compensa produzindo mais insulina.`,
      variaveis: ['sensibilidadeInsulina', 'insulina'], orgaos: ['pancreas', 'musculos', 'figado', 'gordura'],
      evidencia: 'B',
    });
  },
  // ─── Pressão ───
  (ctx) => {
    const { pas, pad } = ctx.v;
    if (pas < 90 || pad < 60) {
      const g: Gravidade = pas < 70 ? 'emergencia' : pas < 80 ? 'grave' : pas < 85 ? 'moderada' : 'leve';
      return achado({
        id: 'hipotensao', texto: 'Pressão baixa', gravidade: g,
        mecanismo: `Pressão em ${fmt(pas, 0)}/${fmt(pad, 0)} mmHg. ${mecanismoAuto('pas', ctx, 'desce', 2)} Pode causar tontura ao levantar e desmaio.`,
        variaveis: ['pas', 'pad'], orgaos: ['vasos', 'coracao'],
      });
    }
    if (pas >= 130 || pad >= 85) {
      const g: Gravidade = pas >= 180 || pad >= 120 ? 'emergencia' : pas >= 160 || pad >= 100 ? 'grave' : pas >= 140 || pad >= 90 ? 'moderada' : 'leve';
      return achado({
        id: 'hipertensao', texto: pas >= 140 || pad >= 90 ? 'Pressão alta' : 'Pressão limítrofe (pré-hipertensão)', gravidade: g,
        mecanismo: `Pressão em ${fmt(pas, 0)}/${fmt(pad, 0)} mmHg. ${mecanismoAuto('pas', ctx, 'sobe', 2)}`,
        variaveis: ['pas', 'pad'], orgaos: ['vasos', 'coracao', 'rins'],
      });
    }
    return null;
  },
  (ctx) => {
    const fc = ctx.v.fc;
    if (fc > 100) {
      return achado({
        id: 'taquicardia', texto: 'Coração acelerado', gravidade: fc > 130 ? 'grave' : fc > 115 ? 'moderada' : 'leve',
        mecanismo: `Frequência em ${fmt(fc, 0)} batimentos por minuto. ${mecanismoAuto('fc', ctx, 'sobe', 2)}`,
        variaveis: ['fc'], orgaos: ['coracao'],
      });
    }
    if (fc < 55) {
      return achado({
        id: 'bradicardia', texto: 'Coração lento', gravidade: fc < 45 ? 'moderada' : 'leve',
        mecanismo: `Frequência em ${fmt(fc, 0)} batimentos por minuto. ${mecanismoAuto('fc', ctx, 'desce', 2)}`,
        variaveis: ['fc'], orgaos: ['coracao'],
      });
    }
    return null;
  },
  (ctx) => {
    const t = ctx.v.temperatura;
    if (t >= 37.8) {
      return achado({
        id: 'febre', texto: 'Febre', gravidade: t >= 39.5 ? 'grave' : t >= 38.5 ? 'moderada' : 'leve',
        mecanismo: `Temperatura em ${fmt(t, 1)} °C. ${mecanismoAuto('temperatura', ctx, 'sobe', 1)}`,
        variaveis: ['temperatura'], orgaos: ['pele'],
        quandoProcurar: ctx.f('cyp21') < 60 || ctx.f('cortexAdrenal') < 60
          ? 'Quem tem insuficiência adrenal ou HAC deve seguir o plano de dia de doença do endocrinologista e procurar atendimento se não melhorar.'
          : undefined,
      });
    }
    return null;
  },
  // ─── Água ───
  (ctx) => {
    const h = ctx.v.hidratacao;
    if (h < 94) {
      const g: Gravidade = h < 80 ? 'emergencia' : h < 86 ? 'grave' : h < 90 ? 'moderada' : 'leve';
      return achado({
        id: 'desidratacao', texto: h < 86 ? 'Desidratação importante' : 'Volume de sangue baixo (desidratação)', gravidade: g,
        mecanismo: `O volume circulante está em cerca de ${fmt(h, 0)}% do normal. ${mecanismoAuto('hidratacao', ctx, 'desce', 2)}`,
        variaveis: ['hidratacao'], orgaos: ['rins', 'vasos'],
      });
    }
    if (h > 108) {
      return achado({
        id: 'retencaoVolume', texto: 'Retenção de sal e água', gravidade: 'leve',
        mecanismo: `O volume circulante está em cerca de ${fmt(h, 0)}% do normal. ${mecanismoAuto('hidratacao', ctx, 'sobe', 2)}`,
        variaveis: ['hidratacao'], orgaos: ['rins', 'vasos'], evidencia: 'B',
      });
    }
    return null;
  },
  (ctx) => {
    if (ctx.s.adh > 0.3) return null;
    return achado({
      id: 'poliuria', texto: 'Muita urina e muita sede', gravidade: 'moderada',
      mecanismo: 'Sem ADH, o rim não consegue concentrar a urina e perde água o dia todo. A sede aumenta para compensar; se a pessoa não conseguir beber, o sódio sobe rápido.',
      variaveis: ['adh', 'sodio', 'hidratacao'], orgaos: ['rins', 'bexiga', 'hipofise'],
    });
  },
  // ─── Cálcio ───
  (ctx) => {
    const ca = ctx.v.calcio;
    if (ca < 8.5) {
      return achado({
        id: 'hipocalcemia', texto: 'Cálcio baixo', gravidade: ca < 7 ? 'grave' : ca < 8 ? 'moderada' : 'leve',
        mecanismo: `Cálcio em ${fmt(ca, 1)} mg/dL. ${mecanismoAuto('calcio', ctx, 'desce', 2)} Causa formigamento ao redor da boca e nas mãos e câimbras.`,
        variaveis: ['calcio'], orgaos: ['paratireoides', 'ossos', 'musculos'],
      });
    }
    if (ca > 10.2) {
      return achado({
        id: 'hipercalcemia', texto: 'Cálcio alto', gravidade: ca > 14 ? 'emergencia' : ca > 12 ? 'grave' : ca > 11 ? 'moderada' : 'leve',
        mecanismo: `Cálcio em ${fmt(ca, 1)} mg/dL. ${mecanismoAuto('calcio', ctx, 'sobe', 2)} Pode causar sede, intestino preso, cansaço e pedras nos rins.`,
        variaveis: ['calcio'], orgaos: ['paratireoides', 'ossos', 'rins'],
      });
    }
    return null;
  },
  // ─── Sangue ───
  (ctx) => {
    const hb = ctx.v.hemoglobina;
    if (hb >= 12) return null;
    const semFerro = ctx.v.ferritina < 15;
    return achado({
      id: 'anemia', texto: semFerro ? 'Anemia por falta de ferro' : 'Anemia', gravidade: hb < 8 ? 'grave' : hb < 11 ? 'moderada' : 'leve',
      mecanismo: `Hemoglobina em ${fmt(hb, 1)} g/dL (anemia na mulher: abaixo de 12). ${mecanismoAuto('hemoglobina', ctx, 'desce', 1)}${semFerro ? ` A ferritina está em ${fmt(ctx.v.ferritina, 0)} ng/mL: o estoque de ferro acabou. ${mecanismoAuto('ferritina', ctx, 'desce', 1)}` : ''} Causa cansaço, falta de ar, palidez e queda de cabelo.`,
      variaveis: ['hemoglobina', 'ferritina'], orgaos: ['sangue', 'coracao'],
    });
  },
  (ctx) => {
    const fe = ctx.v.ferritina;
    if (fe >= 30 || ctx.v.hemoglobina < 12) return null;
    return achado({
      id: 'ferroBaixo', texto: fe < 15 ? 'Estoque de ferro esgotado' : 'Estoque de ferro baixo', gravidade: fe < 15 ? 'moderada' : 'leve',
      mecanismo: `Ferritina em ${fmt(fe, 0)} ng/mL. ${mecanismoAuto('ferritina', ctx, 'desce', 1)} A anemia ainda não apareceu, mas pode vir.`,
      variaveis: ['ferritina'], orgaos: ['sangue'],
    });
  },
  // ─── Ciclo ───
  (ctx) => {
    const c = ctx.ciclo;
    if (c.padrao === 'regular' || c.padrao === 'suprimido') return null;
    const nomes: Record<string, [string, Gravidade]> = {
      ausente: ['Menstruação ausente (amenorreia)', 'moderada'],
      anovulatorio: ['Ciclos sem ovulação', 'moderada'],
      longos: ['Ciclos longos (oligomenorreia)', 'leve'],
      irregular: ['Ciclo irregular', 'leve'],
      curtos: ['Ciclos curtos', 'leve'],
    };
    const [texto, g] = nomes[c.padrao];
    const fert = c.ovulacao < 0.5 ? ' Com pouca ovulação, fica mais difícil engravidar.' : '';
    return achado({
      id: 'cicloAlterado', texto, gravidade: g,
      mecanismo: `${c.explicacao}${fert}`,
      variaveis: ['estradiol', 'progesterona', 'lh', 'fsh'], orgaos: ['ovarios', 'utero', 'hipotalamo'],
      quandoProcurar: c.padrao === 'ausente'
        ? 'Procure um médico se a menstruação estiver ausente há mais de 3 meses (ou se houver chance de gravidez).'
        : 'Procure um médico se os ciclos ficarem muito irregulares por vários meses.',
      evidencia: 'B',
    });
  },
  (ctx) => {
    const { d } = ctx;
    if (d.coc || ctx.ciclo.ovulacao > 0.3 || d.E2rel < 0.7) return null;
    return achado({
      id: 'endometrioSemProgesterona', texto: 'Endométrio exposto ao estrogênio sem progesterona', gravidade: 'leve',
      mecanismo: 'Sem ovulação não se forma o corpo lúteo, então falta progesterona para equilibrar o estrogênio. Por meses, o endométrio pode engrossar demais e sangrar de forma irregular.',
      variaveis: ['progesterona', 'estradiol'], orgaos: ['utero'],
      quandoProcurar: 'Converse com o ginecologista: ficar muitos meses sem menstruar com estrogênio presente merece avaliação.',
      evidencia: 'A',
    });
  },
  (ctx) => {
    if (ctx.e.ciclo.sangramento !== 'intenso') return null;
    return achado({
      id: 'sangramentoIntenso', texto: 'Sangramento menstrual intenso', gravidade: 'moderada',
      mecanismo: 'Cada menstruação intensa gasta mais ferro do que a comida repõe. Com o tempo, o estoque de ferro (ferritina) acaba e a hemoglobina cai.',
      variaveis: ['ferritina', 'hemoglobina'], orgaos: ['utero', 'sangue'],
      quandoProcurar: 'Procure um ginecologista: sangramento intenso tem várias causas tratáveis. Se trocar o absorvente a cada hora ou tiver tontura, procure atendimento no mesmo dia.',
    });
  },
  (ctx) => {
    const est = ctx.d.estrogenico;
    if (est >= 0.65 || ctx.e.ciclo.anticoncepcional) return null;
    return achado({
      id: 'estrogenioBaixo', texto: 'Estrogênio baixo: alerta para os ossos', gravidade: 'moderada',
      mecanismo: `O estradiol está em ${comUnidade('estradiol', ctx)}. ${mecanismoAuto('estradiol', ctx, 'desce', 1)} Sem estrogênio por meses, o osso perde massa; na mulher jovem, isso reduz o pico de massa óssea para o resto da vida.`,
      variaveis: ['estradiol', 'saudeOssea'], orgaos: ['ossos', 'ovarios'],
    });
  },
  // ─── Tendências ───
  (ctx) => {
    const o = ctx.v.saudeOssea;
    if (o >= 92) return null;
    return achado({
      id: 'osso', texto: 'Tendência de perda óssea', gravidade: o < 75 ? 'grave' : o < 85 ? 'moderada' : 'leve',
      mecanismo: mecanismoAuto('saudeOssea', ctx, 'desce', 3), variaveis: ['saudeOssea'], orgaos: ['ossos'], evidencia: 'B',
    });
  },
  (ctx) => {
    const m = ctx.v.massaMuscular;
    if (m >= 92) return null;
    return achado({
      id: 'musculo', texto: 'Tendência de perda muscular', gravidade: m < 85 ? 'moderada' : 'leve',
      mecanismo: mecanismoAuto('massaMuscular', ctx, 'desce', 2), variaveis: ['massaMuscular'], orgaos: ['musculos'], evidencia: 'B',
    });
  },
  (ctx) => {
    const i = ctx.v.imunidade;
    if (i >= 88) return null;
    return achado({
      id: 'imunidade', texto: 'Defesas do corpo mais fracas', gravidade: i < 78 ? 'moderada' : 'leve',
      mecanismo: mecanismoAuto('imunidade', ctx, 'desce', 2), variaveis: ['imunidade'], orgaos: ['timo', 'baco'], evidencia: 'C',
    });
  },
  (ctx) => {
    const s = ctx.v.sono;
    if (s >= 85) return null;
    return achado({
      id: 'sono', texto: 'Sono pouco reparador', gravidade: s < 65 ? 'moderada' : 'leve',
      mecanismo: mecanismoAuto('sono', ctx, 'desce', 3), variaveis: ['sono'], orgaos: ['cerebro', 'pineal'], evidencia: 'B',
    });
  },
  (ctx) => {
    const h = ctx.v.humor;
    if (h >= 88) return null;
    return achado({
      id: 'humor', texto: 'Humor mais instável', gravidade: h < 75 ? 'moderada' : 'leve',
      mecanismo: `${mecanismoAuto('humor', ctx, 'desce', 1)}`, variaveis: ['humor'], orgaos: ['cerebro'], evidencia: 'C',
      quandoProcurar: 'Se a tristeza ou a ansiedade durarem mais de duas semanas ou atrapalharem a rotina, procure ajuda profissional.',
    });
  },
  (ctx) => {
    const x = ctx.v.disposicao;
    if (x >= 88) return null;
    return achado({
      id: 'cansaco', texto: 'Cansaço', gravidade: x < 72 ? 'moderada' : 'leve',
      mecanismo: mecanismoAuto('disposicao', ctx, 'desce', 1), variaveis: ['disposicao'], orgaos: ['musculos'], evidencia: 'C',
    });
  },
  (ctx) => {
    const a = ctx.v.apetite;
    if (a <= 115) return null;
    return achado({
      id: 'apetite', texto: 'Mais fome e vontade de doces', gravidade: 'leve',
      mecanismo: mecanismoAuto('apetite', ctx, 'sobe', 2), variaveis: ['apetite', 'grelina', 'leptina'], orgaos: ['estomago', 'cerebro'], evidencia: 'B',
    });
  },
  (ctx) => {
    const r = ctx.v.retencao;
    if (r <= 120) return null;
    return achado({
      id: 'inchaco', texto: 'Tendência a inchaço', gravidade: 'leve',
      mecanismo: mecanismoAuto('retencao', ctx, 'sobe', 1), variaveis: ['retencao'], orgaos: ['rins'], evidencia: 'C',
    });
  },
  // ─── Hormônios com sintomas próprios ───
  (ctx) => {
    const t = ctx.v.testosterona;
    const tl = ctx.v.testosteronaLivre;
    if (t <= 70 && tl <= 7) return null;
    const viril = t > 150;
    return achado({
      id: 'androgenos', texto: viril ? 'Andrógenos muito altos (risco de virilização)' : 'Andrógenos altos (hiperandrogenismo)',
      gravidade: viril ? 'moderada' : 'leve',
      mecanismo: `Testosterona total em ${fmt(t, 0)} ng/dL e livre em ${fmt(tl, 1)} pg/mL. ${mecanismoAuto('testosterona', ctx, 'sobe', 1) || mecanismoAuto('testosteronaLivre', ctx, 'sobe', 1)} Causa acne, oleosidade e pelos em excesso${viril ? '; em níveis assim, pode engrossar a voz e aumentar o clitóris' : ''}.`,
      variaveis: ['testosterona', 'testosteronaLivre', 'androstenediona'], orgaos: ['pele', 'ovarios', 'adrenais'],
    });
  },
  (ctx) => {
    if (ctx.v.prolactina <= 25) return null;
    return achado({
      id: 'galactorreia', texto: 'Prolactina alta: pode sair leite dos mamilos', gravidade: ctx.v.prolactina > 100 ? 'moderada' : 'leve',
      mecanismo: `Prolactina em ${fmt(ctx.v.prolactina, 0)} ng/mL. ${mecanismoAuto('prolactina', ctx, 'sobe', 1)}`,
      variaveis: ['prolactina'], orgaos: ['hipofise', 'mamas'],
    });
  },
  (ctx) => {
    if (ctx.v.acth <= 100) return null;
    return achado({
      id: 'pele', texto: 'ACTH alto: a pele pode escurecer', gravidade: 'leve',
      mecanismo: `ACTH em ${fmt(ctx.v.acth, 0)} pg/mL. O ACTH nasce da mesma molécula do hormônio que estimula os melanócitos; muito ACTH escurece dobras da pele, cicatrizes e gengivas.`,
      variaveis: ['acth'], orgaos: ['pele', 'hipofise'],
    });
  },
];

export function detectarAchados(ctx: Contexto): Achado[] {
  const lista: Achado[] = [];
  for (const det of DETECTORES) {
    const r = det(ctx);
    if (!r) continue;
    for (const a of Array.isArray(r) ? r : [r]) {
      a.mecanismo = a.mecanismo.replace(/\s+/g, ' ').trim();
      lista.push(a);
    }
  }
  return lista.sort((a, b) => ORDEM[b.gravidade] - ORDEM[a.gravidade]);
}

// ════════════════════════════════════════════════════════════════════════
// Ciclo: explicação da causa provável
// ════════════════════════════════════════════════════════════════════════

const FREIOS_GNRH: Record<string, string> = {
  'gnrh.prolactina': 'prolactina alta',
  'gnrh.crh': 'CRH alto, o hormônio do estresse no hipotálamo',
  'gnrh.cortisol': 'cortisol acima do necessário',
  'gnrh.leptina': 'leptina baixa, sinal de pouca energia guardada',
  'gnrh.energia': 'pouca energia disponível para o corpo',
  'gnrh.alcool': 'álcool em excesso',
  'gnrh.doenca': 'doença aguda',
  'gnrh.cicloFixado': 'ciclo fixado como ausente',
};

export function explicarCiclo(ctx: Omit<Contexto, 'ciclo'>, ciclo: Omit<ResultadoCiclo, 'causas' | 'explicacao'>): Pick<ResultadoCiclo, 'causas' | 'explicacao'> {
  const e = ctx.e;
  if (e.ciclo.anticoncepcional) {
    return {
      causas: [{ id: 'anticoncepcional', texto: 'O anticoncepcional hormonal suprime a ovulação e as variações naturais de LH, FSH e progesterona.', peso: 1 }],
      explicacao: 'Com o anticoncepcional hormonal não há ovulação: o sangramento que vem na pausa é de privação, não uma menstruação natural. LH, FSH e progesterona ficam baixos e mudam a leitura dos exames.',
    };
  }
  if (e.ciclo.padrao !== 'auto') {
    return {
      causas: [{ id: 'fixado', texto: 'Você fixou o padrão do ciclo.', peso: 1 }],
      explicacao: e.ciclo.padrao === 'ausente'
        ? 'Você fixou o ciclo como ausente. Sem ovulação não há progesterona, e o estradiol fica baixo (o simulador representa uma parada de origem hipotalâmica, a mais comum).'
        : `Você fixou o ciclo como "${e.ciclo.padrao}". O simulador mostra o que esse padrão causa no corpo.`,
    };
  }
  const { fG, fA, fP, fT, fE } = fatoresOvulacao(ctx.s, ctx.d);
  const causas: { id: string; texto: string; peso: number }[] = [];
  const add = (id: string, f: number, texto: string) => {
    if (f < 0.9) causas.push({ id, texto, peso: 1 - f });
  };
  if (fG < 0.9) {
    // Quem freou o GnRH?
    const freios = [
      ...new Set(
        termosPrincipais('gnrh', ctx as Contexto, 'desce', 3)
          .map((t) => FREIOS_GNRH[t.termo.id])
          .filter(Boolean),
      ),
    ];
    add('gnrh', fG, `o GnRH do hipotálamo está freado (${freios.join('; ') || 'vários fatores'})`);
  }
  add('androgenos', fA, 'os andrógenos altos atrapalham o amadurecimento do folículo');
  add('progesterona', fP, 'a progesterona produzida fora de hora pela adrenal bloqueia a ovulação');
  add('tireoide', fT, ctx.s.t3l < 1 ? 'a tireoide lenta desregula o ciclo' : 'o excesso de hormônio tireoidiano desregula o ciclo');
  add('ovario', fE, 'o ovário está produzindo pouco estradiol');
  causas.sort((a, b) => b.peso - a.peso);
  const nomePadrao: Record<string, string> = {
    regular: 'regular', irregular: 'irregular', longos: 'com ciclos longos', curtos: 'com ciclos curtos',
    ausente: 'ausente', anovulatorio: 'sem ovulação', suprimido: 'suprimido',
  };
  const explicacao =
    ciclo.padrao === 'regular'
      ? 'O ciclo está regular, com ovulação.'
      : `O ciclo ficou ${nomePadrao[ciclo.padrao]} porque ${causas.map((c) => c.texto).join(', e ') || 'vários fatores somados reduziram a ovulação'}.`;
  return { causas, explicacao: explicacao.replace(/\(\)/g, '') };
}

// ════════════════════════════════════════════════════════════════════════
// Padrões ("padrão compatível com…")
// ════════════════════════════════════════════════════════════════════════

const AVISOS_HAC = [
  'Em febre, vômito, infecção ou cirurgia, a dose de estresse segue o plano escrito do endocrinologista.',
  'Vômitos que impedem tomar o remédio exigem atendimento de emergência.',
  'Levar o cartão de emergência ajuda a equipe a agir rápido.',
];

const padrao = (p: Omit<Padrao, 'frase'> & { frase?: string }): Padrao => ({ frase: `Padrão compatível com ${p.nome}`, ...p });

export function detectarPadroes(ctx: Contexto): Padrao[] {
  const { v, s, d, e } = ctx;
  const P: Padrao[] = [];
  const cyp = ctx.f('cyp21');
  const cortex = ctx.f('cortexAdrenal');
  const tsh = v.tsh;
  const t4 = v.t4l;
  const t3 = v.t3l;
  const glic = v.glicemia;

  // ─── Emergência: crise adrenal ───
  const estFis = ctx.f('estresseFisico');
  const instavel = v.pas < 85 || v.sodio < 130 || v.potassio >= 6;
  if ((d.adeq < 0.6 && (estFis >= 4 || d.vom === 1)) || (d.adeq < 0.3 && instavel)) {
    P.push(padrao({
      id: 'criseAdrenal', nome: 'crise adrenal', gravidade: 'emergencia', evidencia: 'A',
      explicacao: 'O cortisol disponível não acompanha a necessidade do corpo. Pressão, sódio e glicose podem cair rapidamente.',
      variaveis: ['cortisol', 'pas', 'sodio', 'potassio'],
      avisos: ['Isto exige atendimento de emergência.', 'Siga o plano de emergência do seu endocrinologista.', ...AVISOS_HAC.slice(1)],
    }));
  }

  // ─── HAC ───
  if (cyp < 60) {
    const forma =
      cyp <= 1 ? 'HAC clássica perdedora de sal'
        : cyp <= 5 ? 'HAC clássica virilizante simples'
          : cyp < 20 ? 'HAC (forma intermediária entre a virilizante simples e a não clássica)'
            : 'HAC não clássica';
    const trat = e.tratamentos.hidrocortisona;
    const sufixo = trat === 'ausente' ? ' sem tratamento' : trat === 'adequada' ? ' com tratamento adequado' : trat === 'insuficiente' ? ' com tratamento insuficiente' : ' com excesso de glicocorticoide';
    const g: Gravidade = trat === 'ausente' ? (cyp <= 1 ? 'grave' : cyp <= 5 ? 'moderada' : 'leve') : trat === 'adequada' ? 'leve' : 'moderada';
    P.push(padrao({
      id: cyp <= 1 ? 'hacPerdedoraSal' : cyp <= 5 ? 'hacVirilizante' : cyp < 20 ? 'hacIntermediaria' : 'hacNaoClassica',
      nome: forma + sufixo, gravidade: g, evidencia: 'A',
      explicacao:
        trat === 'ausente'
          ? `Com a 21-hidroxilase em ${fmt(cyp, 1)}%, a adrenal não fabrica cortisol${cyp <= 1 ? ' nem aldosterona' : ''} suficientes. O ACTH sobe (${fmt(v.acth, 0)} pg/mL) tentando compensar e empurra os precursores para a via dos andrógenos: 17-OH-progesterona em ${fmt(v.ohp17, 1)} ng/mL e testosterona em ${fmt(v.testosterona, 0)} ng/dL.${cyp <= 1 ? ` Sem aldosterona, o rim perde sal: sódio ${fmt(v.sodio, 0)}, potássio ${fmt(v.potassio, 1)}, renina alta.` : ''}`
          : trat === 'adequada'
            ? `A reposição freia o ACTH (${fmt(v.acth, 0)} pg/mL) e, com ele, os andrógenos. Na HAC, o objetivo não é zerar a 17-OH-progesterona (agora em ${fmt(v.ohp17, 1)} ng/mL), e sim manter andrógenos, sódio e potássio no normal sem excesso de remédio.`
            : trat === 'excessiva'
              ? 'O glicocorticoide acima do necessário suprime o ACTH por completo, mas causa efeitos de excesso de cortisol (Cushing): ganho de peso, glicose e pressão mais altas, ossos mais fracos.'
              : 'A reposição está abaixo do necessário: o ACTH continua alto e os andrógenos seguem elevados.',
      variaveis: ['cyp21', 'ohp17', 'acth', 'cortisol', 'aldosterona', 'testosterona', 'renina'],
      avisos: cyp < 20 ? AVISOS_HAC : ['Na forma não clássica, nem sempre é preciso tratamento; isso é decidido com o endocrinologista.'],
    }));
  }

  // ─── Insuficiência adrenal ───
  if (d.adeq < 0.5 && cyp >= 60) {
    const primaria = v.acth > 60;
    const addison = primaria && (cortex < 60 || s.aldosterona < 0.4);
    P.push(padrao({
      id: addison ? 'addison' : 'insuficienciaAdrenal',
      nome: addison ? 'insuficiência adrenal primária (doença de Addison)' : primaria ? 'insuficiência adrenal primária' : 'insuficiência adrenal central (falta de ACTH)',
      gravidade: 'grave', evidencia: 'A',
      explicacao: primaria
        ? `O cortisol está baixo (${fmt(v.cortisol, 1)} µg/dL) e a hipófise responde com ACTH alto (${fmt(v.acth, 0)} pg/mL).${addison ? ' A aldosterona também falta, por isso o sódio cai, o potássio sobe e a renina dispara.' : ''}`
        : 'O cortisol está baixo sem que o ACTH suba: o problema está acima das adrenais (hipófise ou hipotálamo).',
      variaveis: ['cortisol', 'acth', 'aldosterona', 'renina'],
      avisos: ['Insuficiência adrenal exige acompanhamento com endocrinologista e plano para dias de doença.'],
    }));
  }

  // ─── Cushing ───
  if (d.adeq > 1.6 && estFis < 3) {
    const exo = e.tratamentos.hidrocortisona === 'excessiva';
    const nome = exo
      ? 'síndrome de Cushing por excesso de glicocorticoide (remédio)'
      : v.acth > 60 ? 'síndrome de Cushing dependente de ACTH'
        : v.acth < 10 ? 'síndrome de Cushing de origem adrenal' : 'excesso de cortisol (Cushing)';
    P.push(padrao({
      id: 'cushing', nome, gravidade: 'moderada', evidencia: 'A',
      explicacao: `Cortisol em ${fmt(v.cortisol, 1)} µg/dL de forma contínua. ${exo ? 'O ACTH fica suprimido porque o remédio já "avisa" a hipófise que há cortisol de sobra.' : ''}`,
      variaveis: ['cortisol', 'acth', 'glicemia', 'pas', 'saudeOssea'],
      avisos: exo ? ['Nunca reduza ou pare um corticoide por conta própria: a dose é ajustada só pelo médico.'] : [],
    }));
  }

  // ─── Tireoide ───
  if (tsh > 4.0 && t4 < 0.8) {
    P.push(padrao({ id: 'hipotireoidismo', nome: 'hipotireoidismo primário', gravidade: 'moderada', evidencia: 'A',
      explicacao: `A tireoide produz pouco T4 (${fmt(t4, 2)} ng/dL) e a hipófise aumenta o TSH (${fmt(tsh, 1)} mUI/L) tentando estimulá-la. ${ctx.f('iodo') < 70 ? 'A falta de iodo na dieta é a causa provável neste cenário.' : ''}`,
      variaveis: ['tsh', 't4l', 't3l'] }));
  } else if (tsh > 4.0 && t4 >= 0.8) {
    P.push(padrao({ id: 'hipotireoidismoSubclinico', nome: 'hipotireoidismo subclínico', gravidade: 'leve', evidencia: 'A',
      explicacao: `O TSH está alto (${fmt(tsh, 1)} mUI/L), mas o T4 ainda está normal: a tireoide precisa de mais estímulo para manter o mesmo nível.`,
      variaveis: ['tsh', 't4l'] }));
  } else if (t4 < 0.8 && tsh <= 4.0) {
    P.push(padrao({ id: 'hipotireoidismoCentral', nome: 'hipotireoidismo central', gravidade: 'moderada', evidencia: 'A',
      explicacao: 'O T4 está baixo e o TSH não sobe como deveria: o problema está na hipófise ou no hipotálamo.',
      variaveis: ['tsh', 't4l'] }));
  }
  if (tsh < 0.4 && (t4 > 1.8 || t3 > 4.2)) {
    const exo = e.tratamentos.levotiroxina === 'excessiva';
    P.push(padrao({ id: 'hipertireoidismo', nome: exo ? 'excesso de hormônio tireoidiano por levotiroxina' : 'hipertireoidismo', gravidade: 'moderada', evidencia: 'A',
      explicacao: `Há hormônio tireoidiano demais (T4 livre ${fmt(t4, 2)} ng/dL) e a hipófise "desliga" o TSH (${fmt(tsh, 2)} mUI/L). O metabolismo acelera: coração rápido, calor, perda de peso e de massa óssea.`,
      variaveis: ['tsh', 't4l', 't3l', 'fc'],
      avisos: exo ? ['Ajuste de dose é sempre feito pelo médico, com exames.'] : [] }));
  } else if (tsh < 0.4 && t4 <= 1.8) {
    P.push(padrao({ id: 'hipertireoidismoSubclinico', nome: 'hipertireoidismo subclínico', gravidade: 'leve', evidencia: 'A',
      explicacao: 'O TSH está suprimido, mas T4 e T3 ainda estão na faixa normal.', variaveis: ['tsh', 't4l'] }));
  }

  // ─── Glicose ───
  const tipo1 = s.insulina - d.ins < 0.25 && (('insulina' in e.fixados && e.fixados.insulina < 0.25) || glic >= 126);
  if (tipo1 && ('insulina' in e.fixados)) {
    const tratado = e.tratamentos.insulina !== 'ausente';
    P.push(padrao({
      id: 'diabetes1', nome: tratado ? 'diabetes tipo 1 com insulina' : 'diabetes tipo 1 (falta de insulina)',
      gravidade: tratado ? (glic < 70 ? 'grave' : 'leve') : 'grave', evidencia: 'A',
      explicacao: tratado
        ? e.tratamentos.insulina === 'excessiva'
          ? 'A insulina aplicada está acima do que o corpo precisa: a glicose cai abaixo do normal.'
          : 'O pâncreas não produz insulina, e a insulina aplicada faz esse papel, mantendo a glicose perto do normal.'
        : `Sem insulina, a glicose não entra nas células e sobe (${fmt(glic, 0)} mg/dL), enquanto o corpo queima gordura sem controle.`,
      variaveis: ['insulina', 'glicemia'],
    }));
  } else if (glic >= 126 || v.hba1c >= 6.5) {
    P.push(padrao({ id: 'diabetes', nome: 'diabetes (glicose de jejum na faixa de diabetes)', gravidade: 'moderada', evidencia: 'A',
      explicacao: `Glicemia de jejum de ${fmt(glic, 0)} mg/dL. O diagnóstico real exige confirmação com outro exame.`, variaveis: ['glicemia', 'insulina'] }));
  } else if (glic >= 100) {
    P.push(padrao({ id: 'prediabetes', nome: 'pré-diabetes (glicose de jejum alterada)', gravidade: 'leve', evidencia: 'A',
      explicacao: `Glicemia de jejum de ${fmt(glic, 0)} mg/dL (entre 100 e 125).`, variaveis: ['glicemia'] }));
  }
  const homa = (glic * v.insulina) / 405;
  if ((homa > 2.7 || (v.sensibilidadeInsulina < 60 && s.insulina > 1.3)) && s.insulina >= 0.3 && !tipo1) {
    P.push(padrao({ id: 'resistenciaInsulina', nome: 'resistência à insulina', gravidade: 'leve', evidencia: 'B',
      explicacao: `As células respondem menos à insulina e o pâncreas compensa produzindo mais (insulina de jejum ${fmt(v.insulina, 1)} µUI/mL, HOMA-IR ${fmt(homa, 1)}).`,
      variaveis: ['insulina', 'glicemia', 'sensibilidadeInsulina'] }));
  }
  if (glic < 70) {
    P.push(padrao({ id: 'hipoglicemia', nome: glic < 54 ? 'hipoglicemia importante' : 'hipoglicemia', gravidade: glic < 54 ? 'emergencia' : 'moderada', evidencia: 'A',
      explicacao: `Glicose em ${fmt(glic, 0)} mg/dL. ${mecanismoAuto('glicemia', ctx, 'desce', 1)}`, variaveis: ['glicemia'] }));
  }

  // ─── SOP ───
  const hiperandro = v.testosterona > 70 || v.testosteronaLivre > 7;
  const disfuncaoOvul = ctx.ciclo.ovulacao < 0.6 && !e.ciclo.anticoncepcional;
  if (hiperandro && disfuncaoOvul && cyp >= 60 && v.prolactina <= 25 && tsh >= 0.4 && tsh <= 4 && !P.some((p) => p.id === 'cushing')) {
    P.push(padrao({ id: 'sop', nome: 'síndrome dos ovários policísticos (SOP)', gravidade: 'moderada', evidencia: 'B',
      explicacao: 'Há excesso de andrógenos e pouca ovulação. Neste cenário, a insulina alta estimula o ovário a produzir andrógenos e reduz o SHBG, aumentando a testosterona livre.',
      variaveis: ['testosterona', 'testosteronaLivre', 'insulina', 'lh', 'shbg'],
      avisos: ['A HAC não clássica pode imitar a SOP; a 17-OH-progesterona ajuda a diferenciar.', 'O diagnóstico de SOP também considera a ecografia dos ovários e exclui outras causas.'] }));
  }

  // ─── Prolactina ───
  if (v.prolactina > 25) {
    const causa = 'prolactina' in e.fixados ? '' : tsh > 4 ? ' Aqui, a causa provável é o hipotireoidismo (o TRH alto estimula a prolactina).' : s.dopamina < 0.7 ? ' Aqui, a causa é a falta do freio da dopamina (como acontece com alguns remédios).' : '';
    P.push(padrao({ id: 'hiperprolactinemia', nome: 'hiperprolactinemia', gravidade: 'moderada', evidencia: 'A',
      explicacao: `Prolactina em ${fmt(v.prolactina, 0)} ng/mL. Ela freia o GnRH e, com isso, o ciclo menstrual.${causa}`,
      variaveis: ['prolactina', 'gnrh', 'estradiol'] }));
  }

  // ─── Água e sal ───
  if (s.adh < 0.3 && (v.sodio > 143 || v.hidratacao < 97)) {
    P.push(padrao({ id: 'diabetesInsipido', nome: 'diabetes insípido (deficiência de vasopressina)', gravidade: 'moderada', evidencia: 'A',
      explicacao: 'Sem ADH, o rim perde água: muita urina diluída e muita sede. Não tem relação com o açúcar do sangue.',
      variaveis: ['adh', 'sodio', 'hidratacao'] }));
  }
  if (s.adh > 2 && v.sodio < 135 && v.hidratacao >= 96) {
    P.push(padrao({ id: 'siadh', nome: 'secreção inapropriada de ADH', gravidade: 'moderada', evidencia: 'A',
      explicacao: 'O ADH está alto sem falta de volume: o rim segura água demais e dilui o sódio.', variaveis: ['adh', 'sodio'] }));
  }
  if (v.aldosterona > 16 && s.renina < 0.5) {
    P.push(padrao({ id: 'hiperaldosteronismo', nome: 'hiperaldosteronismo primário', gravidade: 'moderada', evidencia: 'A',
      explicacao: `A aldosterona está alta (${fmt(v.aldosterona, 1)} ng/dL) mesmo com a renina baixa: a adrenal produz aldosterona por conta própria. Isso sobe a pressão e baixa o potássio.`,
      variaveis: ['aldosterona', 'renina', 'potassio', 'pas'] }));
  } else if (v.aldosterona > 16 && s.renina > 2) {
    P.push(padrao({ id: 'hiperaldosteronismoSecundario', nome: 'aldosterona alta por resposta à perda de volume (hiperaldosteronismo secundário)', gravidade: 'leve', evidencia: 'A',
      explicacao: 'A renina alta está puxando a aldosterona: o corpo tenta segurar sal e água.', variaveis: ['aldosterona', 'renina'] }));
  }

  // ─── Cálcio ───
  if (v.pth > 65 && v.calcio > 10.2) {
    P.push(padrao({ id: 'hiperparatireoidismo', nome: 'hiperparatireoidismo primário', gravidade: 'moderada', evidencia: 'A',
      explicacao: 'O PTH está alto apesar do cálcio alto: a paratireoide está produzindo hormônio por conta própria.', variaveis: ['pth', 'calcio'] }));
  } else if (v.pth > 65 && v.calcio <= 10.2) {
    P.push(padrao({ id: 'hiperparatireoidismoSecundario', nome: 'hiperparatireoidismo secundário', gravidade: 'leve', evidencia: 'A',
      explicacao: 'O PTH sobe para compensar falta de cálcio ou de vitamina D, segurando o cálcio do sangue à custa do osso.', variaveis: ['pth', 'calcio', 'vitd'] }));
  }
  if (v.pth < 15 && v.calcio < 8.5) {
    P.push(padrao({ id: 'hipoparatireoidismo', nome: 'hipoparatireoidismo', gravidade: 'moderada', evidencia: 'A',
      explicacao: 'Sem PTH, o cálcio do sangue cai: formigamento, câimbras e, nos casos graves, convulsões.', variaveis: ['pth', 'calcio'] }));
  }
  if (v.vitd < 20) {
    P.push(padrao({ id: 'deficienciaVitD', nome: 'deficiência de vitamina D', gravidade: v.vitd < 12 ? 'moderada' : 'leve', evidencia: 'A',
      explicacao: `Vitamina D em ${fmt(v.vitd, 0)} ng/mL. Com pouca vitamina D o intestino absorve menos cálcio e o PTH sobe (agora ${fmt(v.pth, 0)} pg/mL) para segurar o cálcio, tirando-o do osso.`,
      variaveis: ['vitd', 'pth', 'calcio'], avisos: ['Suplemento só com exame e orientação médica.'] }));
  }

  // ─── Reprodutivo ───
  const cicloParado = ['ausente', 'anovulatorio', 'longos'].includes(ctx.ciclo.padrao);
  if (cicloParado && s.gnrh < 0.65 && v.prolactina <= 25 && tsh <= 4 && cyp >= 60) {
    P.push(padrao({ id: 'amenorreiaHipotalamica', nome: 'amenorreia hipotalâmica funcional', gravidade: 'moderada', evidencia: 'A',
      explicacao: `O hipotálamo "desligou" o ciclo para poupar energia: LH e FSH baixos ou normais, estradiol baixo. ${ctx.ciclo.explicacao}`,
      variaveis: ['gnrh', 'lh', 'fsh', 'estradiol', 'leptina'],
      avisos: ['Costuma melhorar quando a energia, o sono e o estresse se equilibram, mas precisa de avaliação médica para excluir outras causas.'] }));
  }
  if (v.fsh > 25 && d.E2rel < 0.5 && ctx.d.fase !== 'ovulacao' && !e.ciclo.anticoncepcional) {
    P.push(padrao({ id: 'insuficienciaOvariana', nome: 'insuficiência ovariana', gravidade: 'moderada', evidencia: 'A',
      explicacao: `O ovário produz pouco estradiol e a hipófise aumenta muito o FSH (${fmt(v.fsh, 0)} mUI/mL) tentando estimulá-lo.`,
      variaveis: ['fsh', 'estradiol'] }));
  }
  if (e.ciclo.anticoncepcional) {
    P.push(padrao({ id: 'anticoncepcional', nome: 'uso de anticoncepcional hormonal', frase: 'Efeito esperado do anticoncepcional hormonal', gravidade: 'leve', evidencia: 'A',
      explicacao: 'O anticoncepcional suprime LH, FSH e a ovulação. Ele também aumenta o SHBG (menos testosterona livre) e a proteína que carrega o cortisol, por isso o cortisol total do exame sobe sem excesso real.',
      variaveis: ['lh', 'fsh', 'progesterona', 'shbg', 'cortisol'] }));
  }

  // ─── Estilo de vida ───
  if (ctx.f('estresse') >= 7) {
    P.push(padrao({ id: 'estresseCronico', nome: 'estresse crônico', gravidade: 'leve', evidencia: 'B',
      explicacao: `O eixo do estresse fica ativado o tempo todo: cortisol em ${fmt(v.cortisol, 1)} µg/dL, sono menos reparador${ctx.ciclo.padrao !== 'regular' ? ' e ciclo alterado' : ''}.`,
      variaveis: ['cortisol', 'crh', 'sono'] }));
  }
  if (ctx.f('sonoHoras') <= 6 || v.sono < 70) {
    P.push(padrao({ id: 'privacaoSono', nome: 'privação de sono', gravidade: 'leve', evidencia: 'B',
      explicacao: 'Dormir pouco aumenta a grelina e reduz a leptina (mais fome), piora a resposta à insulina e deixa o cortisol mais alto à noite.',
      variaveis: ['sono', 'grelina', 'leptina', 'sensibilidadeInsulina'] }));
  }
  return P.sort((a, b) => ORDEM[b.gravidade] - ORDEM[a.gravidade]);
}

// ════════════════════════════════════════════════════════════════════════
// Status dos órgãos
// ════════════════════════════════════════════════════════════════════════

export const ORGAOS = [
  'hipotalamo', 'hipofise', 'pineal', 'tireoide', 'paratireoides', 'timo', 'adrenais', 'pancreas', 'ovarios',
  'cerebro', 'coracao', 'pulmoes', 'figado', 'estomago', 'intestinos', 'rins', 'baco', 'bexiga', 'utero', 'mamas',
  'vasos', 'ossos', 'musculos', 'pele', 'gordura', 'sangue',
] as const;

const NIVEL_STATUS: Record<StatusOrgao, number> = { normal: 0, atencao: 1, alterado: 2, critico: 3 };
const DE_GRAVIDADE: Record<Gravidade, StatusOrgao> = { leve: 'atencao', moderada: 'alterado', grave: 'critico', emergencia: 'critico' };

export function statusOrgaos(ctx: Contexto, achados: Achado[]): Record<string, StatusOrgao> {
  const st: Record<string, StatusOrgao> = Object.fromEntries(ORGAOS.map((o) => [o, 'normal' as StatusOrgao]));
  const subir = (o: string, s: StatusOrgao) => {
    if (!(o in st)) return;
    if (NIVEL_STATUS[s] > NIVEL_STATUS[st[o]]) st[o] = s;
  };
  // Hormônios fora da faixa marcam a glândula de origem.
  for (const h of HORMONIOS) {
    if (h.naoMedido || !h.orgaos?.length) continue;
    const ref = referenciaAtual(h.id, ctx.e);
    const x = ctx.v[h.id];
    if (x === undefined) continue;
    let razao = 1;
    if (x > ref.max) razao = x / ref.max;
    else if (x < ref.min) razao = ref.min / Math.max(x, ref.min / 20);
    const s: StatusOrgao = razao > 5 ? 'alterado' : razao > 1.05 ? 'atencao' : 'normal';
    subir(h.orgaos[0], s);
  }
  for (const a of achados) for (const o of a.orgaos) subir(o, DE_GRAVIDADE[a.gravidade]);
  return st;
}

// ════════════════════════════════════════════════════════════════════════
// Nível de confiança
// ════════════════════════════════════════════════════════════════════════

export function calcularConfianca(ctx: Contexto, achados: Achado[], padroes: Padrao[]): Confianca {
  const alvos = new Set<string>();
  for (const a of achados) a.variaveis.forEach((x) => alvos.add(x));
  for (const p of padroes) p.variaveis.forEach((x) => alvos.add(x));
  const peso: Record<NivelEvidencia, number> = { A: 0, B: 0, C: 0 };
  for (const alvo of alvos) {
    for (const [t, c] of Object.entries(ctx.contrib[alvo] ?? {})) {
      if (Math.abs(c) < 0.03) continue;
      peso[TERMOS[t].evidencia] += Math.abs(c);
    }
  }
  const total = peso.A + peso.B + peso.C;
  const prop: Record<NivelEvidencia, number> = total > 0
    ? { A: peso.A / total, B: peso.B / total, C: peso.C / total }
    : { A: 1, B: 0, C: 0 };
  const muitasMudancas = Object.keys(ctx.e.fixados).length + Object.keys(ctx.e.fatores).length > 6;
  let nivel: Confianca['nivel'] = prop.C > 0.3 ? 'baixa' : prop.A >= 0.6 ? 'alta' : 'moderada';
  if (muitasMudancas && nivel === 'alta') nivel = 'moderada';
  const pct = (x: number) => `${fmt(x * 100, 0)}%`;
  const explicacao =
    total === 0
      ? 'O corpo está no padrão: as regras usadas são de fisiologia consolidada.'
      : `${pct(prop.A)} do efeito vem de regras de fisiologia consolidada (nível A), ${pct(prop.B)} de regras com boa evidência mas intensidade variável (B) e ${pct(prop.C)} de simplificações do modelo (C). ` +
        (nivel === 'alta'
          ? 'A direção dos efeitos é confiável; os números exatos são aproximados.'
          : nivel === 'moderada'
            ? 'A direção é provável, mas a intensidade pode ser bem diferente na vida real.'
            : 'Boa parte do resultado depende de simplificações: use como ideia geral.') +
        (muitasMudancas ? ' Muitas mudanças ao mesmo tempo também tornam a combinação menos precisa.' : '');
  return { nivel, explicacao, proporcao: prop };
}

export { nomeDe, resumoCadeia };
export const ehHormonio = (id: string) => VARIAVEIS[id]?.categoria === 'hormonio';
