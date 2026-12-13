import {
  diaEfetivo,
  estradiolNormal,
  faseDoDia,
  fshNormal,
  lhNormal,
  progesteronaOvarianaNormal,
  ESTRADIOL_SEM_OVULACAO,
  FSH_SEM_OVULACAO,
  LH_SEM_OVULACAO,
  PROGESTERONA_SEM_OVULACAO,
} from './ciclo';
import { clamp, estimulo, inibicao, lnSaturado, sigmoide } from './matematica';
import { TERMOS } from './regras';
import type { Entrada, FaseCiclo, NivelTratamento, PadraoCiclo, Tratamentos } from './tipos';
import { HORMONIOS, PADRAO_FATORES, SAIDAS, VARIAVEIS } from './variaveis';

// ════════════════════════════════════════════════════════════════════════
// Entradas padrão
// ════════════════════════════════════════════════════════════════════════

export const TRATAMENTOS_PADRAO: Tratamentos = {
  hidrocortisona: 'ausente',
  fludrocortisona: 'ausente',
  doseEstresse: false,
  levotiroxina: 'ausente',
  insulina: 'ausente',
};

export const ENTRADA_PADRAO: Entrada = {
  fixados: {},
  fatores: {},
  tratamentos: TRATAMENTOS_PADRAO,
  ciclo: { dia: 7, padrao: 'auto', duracao: 28, sangramento: 'normal', anticoncepcional: false },
  modo: 'cronico',
};

export type EntradaParcial = {
  fixados?: Record<string, number>;
  fatores?: Record<string, number>;
  tratamentos?: Partial<Tratamentos>;
  ciclo?: Partial<Entrada['ciclo']>;
  modo?: Entrada['modo'];
};

export function normalizarEntrada(p: EntradaParcial = {}): Entrada {
  return {
    fixados: { ...(p.fixados ?? {}) },
    fatores: { ...(p.fatores ?? {}) },
    tratamentos: { ...TRATAMENTOS_PADRAO, ...(p.tratamentos ?? {}) },
    ciclo: { ...ENTRADA_PADRAO.ciclo, ...(p.ciclo ?? {}) },
    modo: p.modo ?? 'cronico',
  };
}

/** Variáveis cuja produção própria pode ser somada a uma reposição de remédio. */
export const COM_REPOSICAO = ['cortisol', 't4l', 'insulina'] as const;

/** Fatores agudos: no modo "efeito agudo (horas)" só eles mudam o corpo rapidamente. */
export const FATORES_AGUDOS = ['estresseFisico', 'jejum', 'desidratacao', 'vomitos'];

/** Variáveis lentas: levam dias a meses para mudar e ficam paradas no modo agudo. */
export const VARIAVEIS_LENTAS = [
  't4l', 'igf1', 'dheas', 'vitd', 'saudeOssea', 'massaMuscular', 'hemoglobina', 'ferritina', '_ovul',
];

// ════════════════════════════════════════════════════════════════════════
// Acumulador de contribuições
// ════════════════════════════════════════════════════════════════════════

type Estado = Record<string, number>;
type Contrib = Record<string, number>;

class Calc {
  v: number;
  contrib: Contrib = {};
  constructor(
    base: number,
    private escala = 1,
  ) {
    this.v = base;
  }
  /** Multiplica pelo fator; registra ln(fator). */
  m(id: string, fator: number) {
    checarTermo(id);
    const f = Number.isFinite(fator) ? Math.max(0, fator) : 0;
    this.v *= f;
    this.contrib[id] = (this.contrib[id] ?? 0) + clamp(Math.log(Math.max(f, 1e-6)), -12, 12);
  }
  /** Soma um delta; registra delta normalizado pela escala do alvo. */
  a(id: string, delta: number) {
    checarTermo(id);
    const d = Number.isFinite(delta) ? delta : 0;
    this.v += d;
    this.contrib[id] = (this.contrib[id] ?? 0) + d / this.escala;
  }
  /** Soma de partes (ex.: testosterona = ovário + adrenal + periferia). */
  partes(itens: { id: string; valor: number; padrao: number }[]) {
    const total = itens.reduce((s, i) => s + Math.max(0, i.valor), 0);
    const totalPadrao = itens.reduce((s, i) => s + i.padrao, 0);
    const lnTotal = Math.log(Math.max(total, 1e-6) / totalPadrao);
    const desvio = itens.reduce((s, i) => s + Math.abs(i.valor - i.padrao), 0);
    for (const i of itens) {
      checarTermo(i.id);
      const peso = desvio > 1e-9 ? Math.abs(i.valor - i.padrao) / desvio : 0;
      const sinal = Math.sign(i.valor - i.padrao) === Math.sign(lnTotal) ? 1 : -1;
      this.contrib[i.id] = (this.contrib[i.id] ?? 0) + sinal * Math.abs(lnTotal) * peso;
    }
    this.v *= total / totalPadrao;
  }
}

function checarTermo(id: string) {
  if (!TERMOS[id]) throw new Error(`Termo de regra não registrado: ${id}`);
}

// ════════════════════════════════════════════════════════════════════════
// Grandezas derivadas, recalculadas a cada iteração
// ════════════════════════════════════════════════════════════════════════

export type Derivados = ReturnType<typeof derivar>;

const NIVEL_FATOR: Record<NivelTratamento, number> = { ausente: 0, insuficiente: 0.5, adequada: 1, excessiva: 1 };
function doseRelativa(nivel: NivelTratamento, necessidade: number, extra: number) {
  return NIVEL_FATOR[nivel] * necessidade + (nivel === 'excessiva' ? extra : 0);
}

/** Eficiência de uma etapa catalisada pela 21-hidroxilase com atividade a (0–1) e estímulo D. */
function produtoEnzima(a: number, D: number) {
  if (a <= 0 || D <= 0) return 0;
  return 1 / (1 / D + (1 / a - 1) / 30);
}

const fatorIodo = (iodo: number) => {
  const x = Math.max(0, iodo) / 150;
  const xn = Math.pow(x, 1.5);
  const base = (1.25 * xn) / (0.25 + xn);
  // Excesso muito grande de iodo pode reduzir a produção em pessoas predispostas (Wolff-Chaikoff). Evidência C.
  const excesso = 1 - 0.1 * clamp((iodo - 600) / 900, 0, 1);
  return base * excesso;
};

function derivar(s: Estado, e: Entrada, endo: Estado) {
  const f = (id: string) => e.fatores[id] ?? PADRAO_FATORES[id];
  const fix = e.fixados;
  const a = clamp(f('cyp21') / 100, 0, 1);
  const cortex = clamp(f('cortexAdrenal') / 100, 0, 1);
  const estFis = f('estresseFisico');
  const vom = f('vomitos') >= 0.5 ? 1 : 0;
  const coc = e.ciclo.anticoncepcional;

  // Adrenal
  const F = cortex * estimulo(s.acth, 4, 1);
  const prod = produtoEnzima(a, F);
  const excesso = Math.max(0, F - prod);
  const Padr = 0.05 * (F + 28.5 * excesso);
  const demanda = 1 + 0.25 * estFis + 0.3 * vom;
  const cortTot = s.cortisol;
  const adeq = cortTot / demanda;

  const fastFrac = 1 - Math.exp(-Math.max(0, f('jejum') - 12) / 24);
  const sonoDebt = Math.max(0, 7.5 - f('sonoHoras'));
  const ea = f('energia') / 100 - 0.0004 * Math.max(0, f('atividade') - 300);

  // Ciclo
  const dia = e.ciclo.dia;
  const duracao = clamp(Math.round(e.ciclo.duracao), 21, 45);
  const dEff = diaEfetivo(dia, duracao);
  const fase: FaseCiclo = faseDoDia(dia, duracao);
  const ovul = clamp(s._ovul, 0, 1);
  const e2Esp = ovul * estradiolNormal(dia, duracao) + (1 - ovul) * ESTRADIOL_SEM_OVULACAO;
  const lhEsp = ovul * lhNormal(dia, duracao) + (1 - ovul) * LH_SEM_OVULACAO;
  const fshEsp = ovul * fshNormal(dia, duracao) + (1 - ovul) * FSH_SEM_OVULACAO;
  const pNormal = progesteronaOvarianaNormal(dia, duracao);
  const E2rel = (s.estradiol * 60) / e2Esp;
  const lhRel = (s.lh * 6) / lhEsp;
  const fshRel = (s.fsh * 6) / fshEsp;
  const Ptot = s.progesterona * 0.5;
  const pOv = Math.max(0, Ptot - Padr);
  const pEff = clamp((Ptot - 0.5) / 11.5, 0, 1.3);
  const tpm = fase === 'lutea' && dEff >= duracao - 5 ? ovul : 0;
  const estrogenico = Math.min(1.3, clamp(E2rel * (ovul + (1 - ovul) * 0.75), 0, 1.5) + (coc ? 0.6 : 0));

  // Insulina e glicose
  const Itot = s.insulina;
  const S = Math.max(0.03, s.sensibilidadeInsulina / 100);
  const G = s.glicemia;
  const H =
    Math.pow(clamp(s.glucagon, 0.05, 10), 0.35) *
    Math.pow(clamp(s.adrenalina, 0.05, 10), 0.15) *
    Math.pow(clamp(s.gh, 0.1, 10), 0.08) *
    Math.pow(clamp(s.t3l, 0.2, 5), 0.1) *
    Math.pow(clamp(adeq, 0.02, 4), adeq < 1 ? 0.25 : 0.45) *
    Math.pow(clamp(cortTot, 0.02, 5), 0.05) *
    (1 - 0.2 * fastFrac) *
    (1 - 0.004 * f('alcool'));

  // Mineralocorticoide efetivo
  const capAldo = fix.aldosterona ?? produtoEnzima(a, cortex);
  const necFludro = Math.max(0, 1 - capAldo);
  let fludro = doseRelativa(e.tratamentos.fludrocortisona, necFludro, 1.5);
  if (vom) fludro *= 0.15;
  const spill = 0.12 * Math.pow(Math.max(0, cortTot - 1.5), 1.3);
  const Mraw = clamp(s.aldosterona + fludro + spill, 0.02, 10);
  const antag = 1 + 0.004 * Math.max(0, s.ohp17 - 1) + 0.025 * Math.max(0, Ptot - 0.45);
  const Meff = clamp(Mraw / antag, 0.02, 8);

  // Reposições (sempre qualitativas: "adequada" = ajustada para o que o corpo precisa)
  const capCort = fix.cortisol ?? produtoEnzima(a, cortex);
  const alvoHC = a < 0.6 ? 1.3 : 1; // na HAC, a reposição mira um pouco acima para frear o ACTH (Speiser 2018)
  const necHC = Math.max(0, alvoHC - capCort);
  let hc = doseRelativa(e.tratamentos.hidrocortisona, necHC, 1.5);
  if (e.tratamentos.doseEstresse && estFis > 0) hc *= demanda;
  if (vom) hc *= 0.15;

  const capT4 = fix.t4l ?? fatorIodo(f('iodo'));
  const necLevo = Math.max(0, 1 - capT4);
  const levo = doseRelativa(e.tratamentos.levotiroxina, necLevo, 1.2);

  // Insulina: "adequada" = titulada para uma glicemia perto de 95 mg/dL
  const Ut = (88 * H) / 95;
  const Inec = Math.pow(Math.max(0, Ut - 0.18) / 0.82, 1 / 0.7) / S;
  const endoIns = fix.insulina ?? endo.insulina ?? 1;
  const necIns = Math.max(0, Inec - endoIns);
  const ins =
    e.tratamentos.insulina === 'ausente' ? 0 : e.tratamentos.insulina === 'adequada' ? necIns : necIns + 5.0;

  // Andrógenos
  const ovA = estimulo(lhRel, 3, 1) * (0.3 + 0.7 * Math.min(3.5, Math.pow(clamp(Itot, 0, 20), 0.8)));
  const adrA = cortex * estimulo(s.acth, 2, 1) + 3.1 * excesso;
  const fai = s.testosteronaLivre;

  const vol = s.hidratacao / 100;
  const adhEff = estimulo(s.adh, 3, 1);
  const thyFb = Math.pow(Math.max(1e-3, s.t4l), 0.6) * Math.pow(Math.max(1e-3, s.t3l), 0.4);

  return {
    f, a, cortex, fai, estFis, vom, coc, F, prod, excesso, Padr, demanda, cortTot, adeq, fastFrac, sonoDebt, ea,
    dia, duracao, dEff, fase, ovul, e2Esp, lhEsp, fshEsp, pNormal, E2rel, lhRel, fshRel, Ptot, pOv, pEff, tpm,
    estrogenico, Itot, S, G, H, Meff, Mraw, antag, fludro, hc, levo, ins, ovA, adrA, vol, adhEff, thyFb, spill,
  };
}

// ════════════════════════════════════════════════════════════════════════
// Ovulação (ciclo calculado ou fixado)
// ════════════════════════════════════════════════════════════════════════

const OVUL_FIXADO: Record<PadraoCiclo, number> = {
  regular: 1,
  irregular: 0.6,
  longos: 0.35,
  curtos: 0.85,
  ausente: 0,
  anovulatorio: 0,
};

export function fatoresOvulacao(s: Estado, d: Derivados) {
  const fG = Math.min(1, sigmoide(s.gnrh, 0.6, 10) / sigmoide(1, 0.6, 10));
  const fA = Math.min(1, sigmoide(s.testosteronaLivre, 2.2, -4) / sigmoide(1, 2.2, -4));
  const fP = Math.min(1, (1 / (1 + Math.pow(d.Padr / 1.2, 2))) * (1 + Math.pow(0.05 / 1.2, 2)));
  const fT = Math.exp(-Math.pow(Math.log(clamp(s.t3l, 0.05, 20)) / 0.55, 2));
  const fE = Math.min(1, sigmoide(d.E2rel, 0.45, 10) / sigmoide(1, 0.45, 10));
  return { fG, fA, fP, fT, fE };
}

function alvoOvulacao(s: Estado, d: Derivados, e: Entrada): number {
  if (e.ciclo.anticoncepcional) return 0;
  if (e.ciclo.padrao !== 'auto') return OVUL_FIXADO[e.ciclo.padrao];
  const { fG, fA, fP, fT, fE } = fatoresOvulacao(s, d);
  return clamp(fG * fA * fP * fT * fE, 0, 1);
}

export function classificarCiclo(ovul: number, E2rel: number, e: Entrada): PadraoCiclo | 'suprimido' {
  if (e.ciclo.anticoncepcional) return 'suprimido';
  if (e.ciclo.padrao !== 'auto') return e.ciclo.padrao;
  if (ovul >= 0.8) {
    if (e.ciclo.duracao < 21) return 'curtos';
    if (e.ciclo.duracao > 35) return 'longos';
    return 'regular';
  }
  if (ovul >= 0.45) return 'irregular';
  if (ovul >= 0.15) return 'longos';
  return E2rel < 0.55 ? 'ausente' : 'anovulatorio';
}

// ════════════════════════════════════════════════════════════════════════
// Equações (uma por variável calculada)
// ════════════════════════════════════════════════════════════════════════

type Eq = (s: Estado, d: Derivados, e: Entrada) => Calc;
const pw = Math.pow;

const EQUACOES: [string, Eq][] = [
  // ─── Fatores que dependem pouco do resto ───
  ['vitd', (_s, d) => {
    const c = new Calc(1);
    const sol = d.f('sol');
    c.m('vitd.sol', 0.25 + (0.75 * (1 - Math.exp(-sol / 15))) / (1 - Math.exp(-20 / 15)));
    c.m('vitd.imc', pw(d.f('imc') / 22, -0.6));
    return c;
  }],
  ['melatonina', (_s, d) => {
    const c = new Calc(1);
    c.m('melatonina.luz', clamp(1 - 0.055 * (d.f('telaNoite') - 2), 0.35, 1.15));
    c.m('melatonina.outros',
      pw(clamp(d.f('sonoHoras') / 8, 0.4, 1.25), 0.3) * (1 - 0.0003 * (d.f('cafeina') - 100)) * (1 - 0.008 * d.f('alcool')));
    return c;
  }],
  ['leptina', (s, d) => {
    const c = new Calc(1);
    c.m('leptina.gordura', pw(d.f('imc') / 22, 2.5));
    c.m('leptina.energia', clamp(d.f('energia') / 100, 0.4, 1.6) * (1 - 0.25 * d.fastFrac) * (1 - 0.035 * d.sonoDebt));
    c.m('leptina.hormonios', pw(clamp(s.insulina, 0.1, 5), 0.15) * pw(clamp(d.adeq, 0.1, 4), 0.1));
    return c;
  }],
  ['grelina', (_s, d) => {
    const c = new Calc(1);
    c.m('grelina.energia', pw(clamp(d.f('energia') / 100, 0.4, 1.6), -0.8) * pw(d.f('imc') / 22, -0.8) * (1 + 0.4 * d.fastFrac));
    c.m('grelina.sono', 1 + 0.07 * d.sonoDebt);
    return c;
  }],
  ['glp1', (_s, d) => {
    const c = new Calc(1);
    c.m('glp1.refeicao',
      pw(clamp(d.f('energia') / 100, 0.4, 1.6), 0.5) * pw(d.f('imc') / 22, -0.3) * (1 - 0.3 * d.fastFrac) *
      (1 + 0.05 * Math.tanh((d.f('atividade') - 150) / 150)));
    return c;
  }],

  // ─── Eixo HPA ───
  ['crh', (s, d) => {
    const c = new Calc(1);
    const est = 1 + 0.06 * (d.f('estresse') - 2);
    const hipo = (G: number) => 1 + 2 / (1 + Math.exp((G - 60) / 5));
    const hipoF = hipo(d.G) / hipo(88);
    const ocit = 1 / (1 + 0.1 * (s.ocitocina - 1));
    const X = d.demanda * est * (1 + 0.03 * d.sonoDebt) * hipoF * (1 + 0.1 * d.fastFrac) * ocit;
    c.m('crh.estresse', pw(est, 0.7));
    c.m('crh.estresseFisico', pw(d.demanda, 0.7));
    c.m('crh.sono', pw(1 + 0.03 * d.sonoDebt, 0.7));
    c.m('crh.hipoglicemia', pw(hipoF, 0.7));
    c.m('crh.jejum', pw(1 + 0.1 * d.fastFrac, 0.7));
    c.m('crh.ocitocina', pw(ocit, 0.7));
    c.m('crh.feedback', inibicao(d.cortTot / X, 2, 1.5));
    return c;
  }],
  ['acth', (s, d) => {
    const c = new Calc(1);
    const est = 1 + 0.06 * (d.f('estresse') - 2);
    const hipo = (G: number) => 1 + 2 / (1 + Math.exp((G - 60) / 5));
    const ocit = 1 / (1 + 0.1 * (s.ocitocina - 1));
    const X = d.demanda * est * (1 + 0.03 * d.sonoDebt) * (hipo(d.G) / hipo(88)) * (1 + 0.1 * d.fastFrac) * ocit;
    c.m('acth.crh', estimulo(s.crh, 8, 1.5));
    c.m('acth.feedback', inibicao(d.cortTot / X, 6, 1.5));
    c.m('acth.vasopressina', 1 + 0.1 * d.estFis);
    return c;
  }],
  ['cortisol', (s, d) => {
    // Produção própria (a reposição e a depuração são somadas no laço principal)
    const c = new Calc(1);
    const F0 = estimulo(s.acth, 4, 1);
    const F = d.cortex * F0;
    c.m('cortisol.acth', F0);
    c.m('cortisol.cortex', d.cortex);
    c.m('cortisol.cyp21', F > 1e-6 ? produtoEnzima(d.a, F) / F : 1);
    return c;
  }],

  // ─── Esteroidogênese adrenal ───
  ['ohp17', (s, d) => {
    const c = new Calc(1);
    const F = d.cortex * estimulo(s.acth, 4, 1);
    const exc = Math.max(0, F - produtoEnzima(d.a, F));
    const adrenal = 0.75 * (F + 28.5 * exc);
    const ovario = 0.1 * d.pOv;
    c.partes([
      { id: 'ohp17.acth', valor: 0.75 * F, padrao: 0.75 },
      { id: 'ohp17.cyp21', valor: adrenal - 0.75 * F, padrao: 0 },
      { id: 'ohp17.ovario', valor: ovario, padrao: 0.05 },
    ]);
    return c;
  }],
  ['androstenediona', (_s, d) => {
    const c = new Calc(1);
    c.partes([
      { id: 'androstenediona.adrenal', valor: 0.5 * d.adrA, padrao: 0.5 },
      { id: 'androstenediona.ovario', valor: 0.5 * d.ovA, padrao: 0.5 },
    ]);
    return c;
  }],
  ['testosterona', (s, d) => {
    const c = new Calc(1);
    c.partes([
      { id: 'testosterona.ovario', valor: 0.3 * d.ovA, padrao: 0.3 },
      { id: 'testosterona.adrenal', valor: 0.2 * d.adrA, padrao: 0.2 },
      { id: 'testosterona.periferia', valor: 0.5 * s.androstenediona, padrao: 0.5 },
    ]);
    return c;
  }],
  ['shbg', (s, d) => {
    const c = new Calc(1);
    c.m('shbg.metabolico', pw(clamp(s.insulina, 0.2, 10), -0.35) * pw(d.f('imc') / 22, -0.8));
    c.m('shbg.hormonios',
      (d.coc ? 2.5 : pw(clamp(d.E2rel, 0.3, 3), 0.2)) * pw(clamp(s.t3l, 0.2, 5), 0.5) * pw(clamp(s.testosterona, 0.2, 20), -0.15));
    return c;
  }],
  ['testosteronaLivre', (s) => {
    const c = new Calc(1);
    c.m('testosteronaLivre.total', Math.max(0, s.testosterona));
    c.m('testosteronaLivre.shbg', pw(clamp(s.shbg, 0.1, 10), -0.8));
    return c;
  }],
  ['dheas', (s, d) => {
    const c = new Calc(1);
    c.m('dheas.acth', d.cortex * estimulo(s.acth, 2, 1));
    c.m('dheas.cyp21', 1 + 0.05 * d.excesso);
    return c;
  }],

  // ─── Medula adrenal e simpático ───
  ['adrenalina', (_s, d, e) => {
    const c = new Calc(1);
    const hipo = (G: number) => 1 + 4 / (1 + Math.exp((G - 62) / 6));
    c.m('adrenalina.estresse', (1 + 0.08 * (d.f('estresse') - 2)) * (1 + 0.25 * d.estFis));
    c.m('adrenalina.hipoglicemia', hipo(d.G) / hipo(88));
    c.m('adrenalina.volume', 1 + 3 * Math.max(0, 1 - d.vol));
    c.m('adrenalina.cafeina', 1 + 0.0008 * (d.f('cafeina') - 100));
    c.m('adrenalina.sono', 1 + 0.04 * d.sonoDebt);
    // Cortisol local da adrenal (produção própria, não a reposição) + displasia medular na HAC clássica
    const cortLocal = e.fixados.cortisol ?? produtoEnzima(d.a, d.F);
    const medula = 0.55 + 0.45 * Math.min(1, d.a / 0.05);
    c.m('adrenalina.cortisolLocal', (0.25 + 0.75 * estimulo(cortLocal, 1.5, 1)) * medula);
    return c;
  }],
  ['noradrenalina', (s, d) => {
    const c = new Calc(1);
    const hipo = (G: number) => 1 + 1.5 / (1 + Math.exp((G - 62) / 6));
    c.m('noradrenalina.estresse', (1 + 0.06 * (d.f('estresse') - 2)) * (1 + 0.15 * d.estFis));
    c.m('noradrenalina.volume', 1 + 4 * Math.max(0, 1 - d.vol));
    c.m('noradrenalina.metabolico', pw(d.f('imc') / 22, 0.5) * pw(clamp(s.insulina, 0.3, 6), 0.15));
    c.m('noradrenalina.outros', (1 + 0.0005 * (d.f('cafeina') - 100)) * (1 + 0.03 * d.sonoDebt) * (hipo(d.G) / hipo(88)));
    return c;
  }],

  // ─── Tireoide ───
  ['trh', (_s, d) => {
    const c = new Calc(1);
    c.m('trh.feedback', inibicao(d.thyFb, 3, 2));
    c.m('trh.cortisol', d.adeq > 1 ? pw(d.adeq, -0.15) : 1);
    return c;
  }],
  ['tsh', (s, d) => {
    const c = new Calc(1);
    c.m('tsh.trh', estimulo(s.trh, 3, 1));
    c.m('tsh.feedback', inibicao(d.thyFb, 50, 4));
    c.m('tsh.cortisol', d.adeq > 1 ? pw(d.adeq, -0.3) : 1);
    c.m('tsh.outros', pw(clamp(s.dopamina, 0.2, 5), -0.1) * pw(clamp(d.ea, 0.4, 1.2), 0.3) * (1 - 0.03 * d.estFis));
    return c;
  }],
  ['t4l', (s, d) => {
    const c = new Calc(1);
    c.m('t4l.tsh', estimulo(s.tsh, 4, 1));
    c.m('t4l.iodo', fatorIodo(d.f('iodo')));
    return c;
  }],
  ['t3l', (s, d) => {
    const c = new Calc(1);
    c.m('t3l.t4', pw(Math.max(0, s.t4l), 0.85) * pw(clamp(s.tsh, 0.2, 5), 0.08));
    c.m('t3l.conversao',
      (d.adeq > 1 ? pw(d.adeq, -0.15) : 1) * pw(clamp(d.ea, 0.4, 1.2), 0.5) * (1 - 0.25 * d.fastFrac) * (1 - 0.03 * d.estFis));
    return c;
  }],

  // ─── Prolactina ───
  ['prolactina', (s, d) => {
    const c = new Calc(1);
    c.m('prolactina.dopamina', inibicao(s.dopamina, 8, 1));
    c.m('prolactina.trh', estimulo(s.trh, 3, 1));
    c.m('prolactina.estrogeno', pw(clamp(d.E2rel, 0.5, 2), 0.3) * (d.coc ? 1.15 : 1));
    c.m('prolactina.estresse', clamp(1 + 0.04 * (d.f('estresse') - 2), 0.9, 1.4) * (1 + 0.05 * d.estFis));
    return c;
  }],
  ['dopamina', (s) => {
    const c = new Calc(1);
    c.m('dopamina.prolactina', pw(Math.max(0, s.prolactina), 0.3));
    return c;
  }],

  // ─── Eixo reprodutivo ───
  ['gnrh', (s, d, e) => {
    const c = new Calc(1);
    c.m('gnrh.prolactina', 1 / (1 + 0.25 * pw(Math.max(0, s.prolactina - 1.5), 1.3)));
    c.m('gnrh.crh', 1 / (1 + 0.9 * Math.min(1, Math.max(0, s.crh - 1))));
    c.m('gnrh.cortisol', 1 / (1 + 0.5 * Math.max(0, d.adeq - 1.1)));
    c.m('gnrh.leptina', Math.min(1.05, estimulo(s.leptina, 1.3, 2)));
    c.m('gnrh.energia', Math.min(1.02, sigmoide(d.ea, 0.72, 12) / sigmoide(1, 0.72, 12)));
    c.m('gnrh.alcool', 1 - 0.005 * Math.max(0, d.f('alcool') - 7));
    c.m('gnrh.doenca', 1 / (1 + 0.06 * d.estFis));
    if (e.ciclo.padrao === 'ausente') c.m('gnrh.cicloFixado', 0.3);
    return c;
  }],
  ['lh', (s, d) => {
    const c = new Calc(1);
    c.m('lh.gnrh', estimulo(s.gnrh, 4, 2));
    c.m('lh.feedback', inibicao(d.E2rel, 15, 2));
    c.m('lh.androgenos', 1 + 0.4 * Math.max(0, d.fai - 1.2));
    c.m('lh.progesteronaAdrenal', 1 / (1 + 0.15 * Math.max(0, d.Padr - 0.5)));
    if (d.coc) c.m('lh.anticoncepcional', 0.3);
    c.m('lh.ciclo', d.lhEsp / 6);
    return c;
  }],
  ['fsh', (s, d) => {
    const c = new Calc(1);
    c.m('fsh.gnrh', estimulo(s.gnrh, 3, 1.5));
    c.m('fsh.feedback', inibicao(d.E2rel, 15, 2));
    if (d.coc) c.m('fsh.anticoncepcional', 0.4);
    c.m('fsh.ciclo', d.fshEsp / 6);
    return c;
  }],
  ['estradiol', (_s, d) => {
    const c = new Calc(1);
    c.m('estradiol.gonadotrofinas', estimulo(Math.sqrt(Math.max(0, d.fshRel * d.lhRel)), 2.5, 1.5));
    c.m('estradiol.ciclo', d.e2Esp / 60);
    return c;
  }],
  ['progesterona', (_s, d, e) => {
    const c = new Calc(1);
    const lutealQ = Math.min(1.15, estimulo(d.lhRel, 1.5, 1)) * (e.ciclo.padrao === 'curtos' ? 0.6 : 1);
    const pOv = d.ovul * d.pNormal * lutealQ + (1 - d.ovul) * PROGESTERONA_SEM_OVULACAO;
    c.partes([
      { id: 'progesterona.ovulacao', valor: pOv / 0.5, padrao: d.pNormal / 0.5 },
      { id: 'progesterona.adrenal', valor: d.Padr / 0.5, padrao: 0.1 },
    ]);
    // c.v está relativo ao padrão do dia; converte para o nível em relação ao centro (0,5 ng/mL)
    c.v *= (d.pNormal + 0.05) / 0.5;
    return c;
  }],

  // ─── GH / IGF-1 ───
  ['ghrh', (s) => {
    const c = new Calc(1);
    c.m('ghrh.feedback', inibicao(s.igf1, 1.5, 1));
    return c;
  }],
  ['gh', (s, d) => {
    const c = new Calc(1);
    c.m('gh.ghrh', estimulo(s.ghrh, 4, 1));
    c.m('gh.feedback', inibicao(s.igf1, 3, 1));
    c.m('gh.sono', pw(clamp(d.f('sonoHoras') / 8, 0.3, 1.25), 0.5) * pw(clamp(d.f('sonoQualidade') / 8, 0.1, 1.25), 0.4));
    c.m('gh.jejum', 1 + 1.5 * d.fastFrac);
    c.m('gh.glicose', pw(clamp(88 / d.G, 0.4, 3), 0.6));
    c.m('gh.imc', pw(d.f('imc') / 22, -1.2));
    c.m('gh.outros',
      (1 + 0.1 * Math.tanh((d.f('atividade') - 150) / 150)) * (d.adeq > 1 ? pw(d.adeq, -0.3) : 1) *
      pw(clamp(d.E2rel, 0.3, 2), 0.15) * (1 + 0.05 * d.estFis));
    return c;
  }],
  ['igf1', (s, d) => {
    const c = new Calc(1);
    c.m('igf1.gh', estimulo(s.gh, 3, 1));
    c.m('igf1.nutricao', pw(clamp(d.f('energia') / 100, 0.4, 1.5), 0.8) * (1 - 0.35 * d.fastFrac));
    c.m('igf1.outros',
      pw(clamp(s.t3l, 0.3, 3), 0.25) * pw(clamp(s.insulina, 0.1, 5), 0.1) * (d.coc ? 0.8 : 1) * (d.adeq > 1 ? pw(d.adeq, -0.1) : 1));
    return c;
  }],

  // ─── Glicose e insulina ───
  ['sensibilidadeInsulina', (s, d) => {
    const c = new Calc(100);
    const at = d.f('atividade');
    c.m('sensibilidadeInsulina.imc', pw(d.f('imc') / 22, -1.6));
    c.m('sensibilidadeInsulina.atividade', 0.75 + 0.25 * Math.min(2.2, at / 150));
    c.m('sensibilidadeInsulina.sono', 1 - 0.05 * d.sonoDebt);
    c.m('sensibilidadeInsulina.cortisol',
      (1 / (1 + 0.35 * pw(Math.max(0, d.cortTot - 1), 1.3))) * pw(clamp(s.gh, 0.2, 5), -0.1));
    c.m('sensibilidadeInsulina.dieta',
      (1 - 0.025 * Math.max(0, d.f('acucar') - 3)) * (d.f('energia') > 100 ? pw(d.f('energia') / 100, -0.6) : 1) *
      (1 - 0.004 * Math.max(0, d.f('alcool') - 7)));
    c.m('sensibilidadeInsulina.hormonios',
      (d.fai > 1.3 ? 1 / (1 + 0.1 * (d.fai - 1.3)) : 1) * (s.t3l > 1 ? pw(s.t3l, -0.15) : 1));
    return c;
  }],
  ['insulina', (s, d) => {
    // Produção própria (a reposição é somada no laço principal)
    const c = new Calc(1);
    c.m('insulina.glicose', estimulo(d.G / 88, 6, 4));
    c.m('insulina.compensacao', Math.min(2, pw(d.S, -0.8)));
    c.m('insulina.outros',
      pw(clamp(s.glp1, 0.2, 5), 0.2) * inibicao(s.adrenalina, 1.5, 1) * (1 - 0.3 * d.fastFrac) * (d.adeq > 1 ? pw(d.adeq, -0.25) : 1));
    return c;
  }],
  ['glucagon', (s, d, e) => {
    const c = new Calc(1);
    const Iendo = e.fixados.insulina ?? Math.max(0, s.insulina - d.ins);
    const sinal = (d.G / 88) * pw(Math.max(0, 0.6 * Iendo + 0.4 * s.insulina), 0.25);
    c.m('glucagon.glicose', inibicao(sinal, 3, 2));
    c.m('glucagon.outros', pw(clamp(s.adrenalina, 0.1, 10), 0.3) * (1 + 0.4 * d.fastFrac) * (d.adeq > 1 ? pw(Math.min(d.adeq, 4), 0.3) : 1));
    return c;
  }],
  ['glicemia', (s, d) => {
    const c = new Calc(88);
    c.m('glicemia.figado',
      pw(clamp(s.glucagon, 0.05, 10), 0.35) * pw(clamp(s.adrenalina, 0.05, 10), 0.15) *
      pw(clamp(s.gh, 0.1, 10), 0.08) * pw(clamp(s.t3l, 0.2, 5), 0.1));
    c.m('glicemia.cortisol', pw(clamp(d.adeq, 0.02, 4), d.adeq < 1 ? 0.25 : 0.45) * pw(clamp(d.cortTot, 0.02, 5), 0.05));
    c.m('glicemia.jejum', (1 - 0.2 * d.fastFrac) * (1 - 0.004 * d.f('alcool')));
    const U = 0.18 + 0.82 * pw(Math.max(0, s.insulina * d.S), 0.7);
    c.m('glicemia.insulina', 1 / U);
    // Limiar renal: acima de ~180 mg/dL a glicose passa para a urina
    if (c.v > 180) c.m('glicemia.rim', (180 + (c.v - 180) * 0.45) / c.v);
    c.v = clamp(c.v, 20, 900);
    return c;
  }],
  ['hba1c', (s) => {
    const c = new Calc(4.69, 0.5);
    c.a('hba1c.glicose', (s.glicemia + 46.7) / 28.7 - 4.69);
    return c;
  }],

  // ─── Sal, água e pressão ───
  ['renina', (s, d) => {
    const c = new Calc(1);
    c.m('renina.volume', Math.exp(-12 * (d.vol - 1)));
    c.m('renina.pressao', Math.exp(-0.015 * (s.pas - 110)));
    c.m('renina.simpatico', pw(clamp(s.noradrenalina, 0.2, 10), 0.3));
    c.v = clamp(c.v, 0.02, 40);
    return c;
  }],
  ['aldosterona', (s, d) => {
    const c = new Calc(1);
    const r = estimulo(s.renina, 5, 1);
    const k = clamp(Math.exp(0.9 * (s.potassio - 4.2)), 0.2, 6);
    const n = inibicao(s.bnp, 1.5, 1);
    const D = r * k * n;
    c.m('aldosterona.renina', r);
    c.m('aldosterona.potassio', k);
    c.m('aldosterona.natriureticos', n);
    c.m('aldosterona.cortex', d.cortex);
    c.m('aldosterona.cyp21', D * d.cortex > 1e-6 ? produtoEnzima(d.a, D * d.cortex) / (D * d.cortex) : 1);
    return c;
  }],
  ['hidratacao', (_s, d) => {
    const c = new Calc(100, 10);
    c.a('hidratacao.sal', (100 * Math.log(clamp(d.f('sal'), 0.5, 30) / 5)) / 15);
    c.a('hidratacao.mineralocorticoide', (100 * Math.log(d.Mraw)) / 15);
    c.a('hidratacao.antagonismo', (-100 * Math.log(d.antag)) / 15);
    c.a('hidratacao.desidratacao', -2 * d.f('desidratacao') - 6 * d.vom);
    c.a('hidratacao.adh', 3 * Math.log(clamp(d.adhEff, 0.05, 3)));
    c.v = clamp(c.v, 55, 130);
    return c;
  }],
  ['adh', (s, d) => {
    const c = new Calc(1);
    c.m('adh.osmolalidade', Math.exp(0.08 * (s.osmolalidade - 289.9)));
    c.m('adh.volume', Math.exp(7 * Math.max(0, 1 - d.vol)));
    c.m('adh.cortisol', inibicao(Math.min(d.adeq, 1.5), 2.5, 2));
    c.m('adh.nausea', (1 + 2 * d.vom) * (1 + 0.05 * d.estFis));
    c.m('adh.alcool', 1 / (1 + 0.015 * d.f('alcool')));
    c.v = clamp(c.v, 0, 30);
    return c;
  }],
  ['sodio', (s, d) => {
    const c = new Calc(140, 3);
    c.a('sodio.mineralocorticoide', 3 * clamp(Math.log(d.Meff), -3.5, 1.2));
    c.a('sodio.adh', -8 * (d.adhEff - 1));
    c.a('sodio.desidratacao', 1.3 * d.f('desidratacao'));
    c.a('sodio.glicose', (-1.6 * Math.max(0, s.glicemia - 100)) / 100);
    c.v = clamp(c.v, 105, 175);
    return c;
  }],
  ['potassio', (s, d) => {
    const c = new Calc(4.2, 0.4);
    c.a('potassio.mineralocorticoide', -0.55 * clamp(Math.log(d.Meff), -3.5, 2));
    c.a('potassio.insulina', -0.2 * Math.log(clamp(s.insulina, 0.05, 10)));
    c.a('potassio.adrenalina', -0.15 * Math.log(clamp(s.adrenalina, 0.1, 10)));
    c.a('potassio.vomitos', -0.4 * d.vom + 0.05 * d.f('desidratacao'));
    c.v = clamp(c.v, 2, 8.5);
    return c;
  }],
  ['osmolalidade', (s) => new Calc(2 * s.sodio + s.glicemia / 18 + 5, 5)],
  ['bnp', (s, d) => {
    const c = new Calc(1);
    c.m('bnp.volume', Math.exp(5 * (d.vol - 1)) * clamp(s.pas / 110, 0.4, 2));
    return c;
  }],

  // ─── Cálcio ───
  ['pth', (s) => {
    const c = new Calc(1);
    c.m('pth.calcio', inibicao(s.calcio / 9.4, 8, 12));
    c.m('pth.calcitriol', inibicao(s.calcitriol, 2, 1));
    return c;
  }],
  ['calcitriol', (s) => {
    const c = new Calc(1);
    c.m('calcitriol.pth', estimulo(s.pth, 2.5, 1));
    c.m('calcitriol.vitd', estimulo(s.vitd, 1.4, 1));
    return c;
  }],
  ['calcio', (s, d) => {
    const c = new Calc(9.4, 0.4);
    c.a('calcio.pth', 1.3 * lnSaturado(s.pth, 0.7));
    c.a('calcio.calcitriol',
      1.4 * lnSaturado(s.calcitriol, 0.7) + 0.25 * Math.tanh(Math.log(d.f('calcioDieta') / 1000)) * Math.min(1, s.calcitriol));
    c.a('calcio.outros', 0.3 * Math.max(0, Math.log(clamp(s.t3l, 0.3, 4))) - 0.1 * Math.max(0, Math.log(Math.max(d.adeq, 0.01))));
    c.v = clamp(c.v, 5, 15);
    return c;
  }],
  ['calcitonina', (s) => {
    const c = new Calc(1);
    c.m('calcitonina.calcio', Math.exp(1.5 * (s.calcio - 9.4)));
    return c;
  }],

  // ─── Sangue ───
  ['ferritina', (s, d, e) => {
    const c = new Calc(50);
    const fluxo = { escasso: 1.3, normal: 1, intenso: 0.22 }[e.ciclo.sangramento];
    const padrao = classificarCiclo(d.ovul, d.E2rel, e);
    const semMenstruar = padrao === 'ausente' ? 1.6 : padrao === 'anovulatorio' || padrao === 'longos' ? 1.2 : 1;
    c.m('ferritina.sangramento', fluxo * semMenstruar);
    c.m('ferritina.outros', (d.coc ? 1.25 : 1) * (s.t3l < 0.7 ? 0.85 : 1) * (1 + 0.08 * d.estFis) * (1 + 0.01 * d.f('alcool')));
    return c;
  }],
  ['epo', (s) => {
    const c = new Calc(1);
    c.m('epo.hemoglobina', clamp(Math.exp(-4 * (s.hemoglobina / 13.5 - 1)), 0.2, 40));
    return c;
  }],
  ['hemoglobina', (s, d) => {
    const c = new Calc(13.5);
    const ferro = Math.min(1, pw(Math.max(0.01, s.ferritina) / 50, 0.18));
    c.m('hemoglobina.ferro', ferro);
    c.m('hemoglobina.hormonios',
      pw(clamp(s.epo, 0.2, 20), 0.08 * ferro * ferro) * pw(clamp(s.testosterona, 0.2, 10), 0.05) * pw(clamp(s.t3l, 0.3, 3), 0.05));
    c.m('hemoglobina.concentracao', pw(d.vol, -0.6));
    return c;
  }],

  // ─── Pressão, coração e temperatura ───
  ['pas', (s, d) => {
    const c = new Calc(110, 10);
    for (const [id, v] of componentesPressao(s, d)) c.a(id, v);
    c.a('pas.tireoide', 6 * Math.log(clamp(s.t3l, 0.2, 5)));
    c.v = clamp(c.v, 45, 230);
    return c;
  }],
  ['pad', (s, d) => {
    const c = new Calc(70, 8);
    const soma = componentesPressao(s, d).reduce((t, [, v]) => t + v, 0);
    c.a('pad.componentes', 0.6 * soma);
    c.a('pad.tireoide', -4 * Math.log(clamp(s.t3l, 0.2, 5)));
    c.v = clamp(c.v, 25, 140);
    return c;
  }],
  ['fc', (s, d) => {
    const c = new Calc(72, 10);
    const t3 = clamp(s.t3l, 0.2, 5);
    c.a('fc.tireoide', t3 < 1 ? 15 * Math.log(t3) : 40 * Math.log(t3));
    c.a('fc.catecolaminas', 8 * Math.log(clamp(s.adrenalina, 0.1, 10)) + 5 * Math.log(clamp(s.noradrenalina, 0.2, 10)));
    c.a('fc.volume', 80 * Math.max(0, 1 - d.vol));
    c.a('fc.febre', 1.5 * d.estFis);
    c.a('fc.anemia', 3 * Math.max(0, 13.5 - s.hemoglobina));
    c.a('fc.condicionamento', 5 * (1 - Math.min(2, d.f('atividade') / 150)));
    c.a('fc.outros', 0.01 * (d.f('cafeina') - 100) + d.sonoDebt + 2 * Math.min(1, d.pEff));
    c.v = clamp(c.v, 35, 200);
    return c;
  }],
  ['temperatura', (s, d) => {
    const c = new Calc(36.5, 0.3);
    c.a('temperatura.progesterona', 0.3 * Math.min(1, d.pEff));
    c.a('temperatura.tireoide', 0.35 * Math.log(clamp(s.t3l, 0.3, 4)));
    c.a('temperatura.febre', 0.15 * d.estFis);
    return c;
  }],

  // ─── Tendências do corpo ───
  ['saudeOssea', (s, d) => {
    const c = new Calc(100);
    const at = d.f('atividade');
    c.m('saudeOssea.estrogeno', Math.exp(0.15 * Math.log(clamp(d.estrogenico, 0.05, 1.3))));
    c.m('saudeOssea.cortisol', Math.exp(-0.18 * Math.log(Math.max(1, d.adeq))));
    c.m('saudeOssea.hormonios', Math.exp(
      -0.15 * Math.log(Math.max(1, s.t3l)) - 0.08 * Math.log(Math.max(1, s.pth)) + 0.05 * Math.tanh(Math.log(Math.max(0.05, s.calcitriol)))));
    c.m('saudeOssea.habitos', Math.exp(
      0.04 * Math.tanh(Math.log(d.f('calcioDieta') / 1000)) + 0.05 * Math.tanh((at - 150) / 150) -
      0.15 * Math.max(0, (18.5 - d.f('imc')) / 3.5) - 0.003 * d.f('alcool') - 0.3 * Math.max(0, 0.85 - d.ea)));
    return c;
  }],
  ['massaMuscular', (s, d) => {
    const c = new Calc(100);
    c.m('massaMuscular.hormonios', Math.exp(
      -0.2 * Math.log(Math.max(1, d.adeq)) - 0.15 * Math.log(Math.max(1, s.t3l)) +
      0.06 * Math.log(clamp(s.igf1, 0.2, 5)) + 0.04 * Math.log(clamp(s.testosterona, 0.2, 10))));
    c.m('massaMuscular.habitos', Math.exp(0.06 * Math.tanh((d.f('atividade') - 150) / 150) - 0.3 * Math.max(0, 0.85 - d.ea)));
    return c;
  }],
  ['imunidade', (s, d) => {
    const c = new Calc(100);
    c.m('imunidade.cortisol', Math.exp(-0.2 * Math.log(Math.max(1, d.adeq))));
    c.m('imunidade.habitos', Math.exp(
      -0.04 * d.sonoDebt - 0.02 * Math.max(0, d.f('estresse') - 2) + 0.06 * Math.tanh(Math.log(clamp(s.vitd, 0.05, 5))) -
      0.2 * Math.max(0, 0.85 - d.ea) - 0.004 * d.f('alcool')));
    return c;
  }],
  ['apetite', (s, d) => {
    const c = new Calc(100);
    const sinalLeptina = clamp(s.leptina / pw(d.f('imc') / 22, 2.5), 0.1, 5);
    c.m('apetite.hormonios', pw(clamp(s.grelina, 0.1, 10), 0.4) * pw(sinalLeptina, -0.25) * pw(clamp(s.glp1, 0.1, 10), -0.3));
    c.m('apetite.outros',
      pw(clamp(d.adeq, 0.1, 4), 0.15) * pw(clamp(s.t3l, 0.2, 5), 0.3) * (1 + 0.08 * Math.min(1, d.pEff)) *
      (1 + 0.03 * d.sonoDebt) * pw(clamp(88 / d.G, 0.5, 2), 0.5) * (1 + 0.02 * (d.f('estresse') - 2)));
    return c;
  }],
  ['sono', (s, d) => {
    const c = new Calc(100);
    c.m('sono.duracao', pw(clamp(d.f('sonoHoras') / 8, 0.3, 1.1), 0.8) * pw(clamp(d.f('sonoQualidade') / 8, 0.05, 1.25), 0.6));
    c.m('sono.hormonios',
      pw(clamp(s.melatonina, 0.2, 2), 0.25) * (d.adeq > 1 ? pw(d.adeq, -0.15) : 1) * pw(clamp(s.adrenalina, 0.2, 10), -0.08) *
      (s.t3l > 1 ? pw(s.t3l, -0.2) : 1));
    c.m('sono.habitos', (1 - 0.0004 * (d.f('cafeina') - 100)) * (1 - 0.006 * d.f('alcool')) * (1 - 0.025 * (d.f('estresse') - 2)));
    c.m('sono.ciclo', (1 - 0.05 * d.tpm) * (d.E2rel < 0.5 && !d.coc ? 0.92 : 1));
    return c;
  }],
  ['humor', (s, d) => {
    const c = new Calc(100);
    c.m('humor.fatores',
      (1 - 0.03 * (d.f('estresse') - 2)) * pw(clamp(s.sono / 100, 0.1, 1.5), 0.3) * Math.exp(-0.4 * Math.abs(Math.log(clamp(s.t3l, 0.1, 10)))) *
      (d.estrogenico < 0.6 ? 0.9 : 1) * (1 - 0.07 * d.tpm) * (d.adeq > 1.5 ? pw(d.adeq / 1.5, -0.15) : 1) *
      (d.adeq < 0.7 ? pw(Math.max(d.adeq, 0.02) / 0.7, 0.15) : 1) * (d.G < 65 ? 0.85 : 1));
    return c;
  }],
  ['disposicao', (s, d) => {
    const c = new Calc(100);
    c.m('disposicao.fatores',
      pw(clamp(s.sono / 100, 0.1, 1.5), 0.4) * pw(clamp(s.t3l, 0.2, 1.3), 0.35) * pw(Math.min(1.05, s.hemoglobina / 13.5), 1.2) *
      (d.adeq < 1 ? pw(Math.max(d.adeq, 0.02), 0.3) : 1) * (d.G > 130 ? pw(d.G / 130, -0.3) : 1) *
      (s.sodio < 133 ? pw(s.sodio / 133, 3) : 1) * pw(clamp(d.ea, 0.4, 1.1), 0.5));
    return c;
  }],
  ['retencao', (s, d) => {
    const c = new Calc(100);
    c.m('retencao.fatores',
      (1 + 0.15 * d.tpm) * pw(clamp(d.Meff, 0.1, 5), 0.15) * pw(clamp(d.E2rel, 0.2, 3), 0.1) * pw(clamp(d.f('sal') / 5, 0.2, 4), 0.1) *
      (s.t3l < 1 ? pw(Math.max(s.t3l, 0.1), -0.2) : 1) * (d.adeq > 1 ? pw(d.adeq, 0.1) : 1));
    return c;
  }],
];

function componentesPressao(s: Estado, d: Derivados): [string, number][] {
  const at = d.f('atividade');
  return [
    ['pas.volume', 100 * (d.vol - 1)],
    ['pas.cortisol', d.adeq < 1 ? -24 * (1 - Math.sqrt(Math.max(0, d.adeq))) : 8 * Math.log(Math.min(d.adeq, 4))],
    ['pas.catecolaminas', 5 * Math.log(clamp(s.noradrenalina, 0.2, 10)) + 3 * Math.log(clamp(s.adrenalina, 0.1, 10))],
    ['pas.imc', 0.8 * (d.f('imc') - 22)],
    ['pas.alcool', 0.35 * d.f('alcool')],
    ['pas.cafeina', 0.005 * (d.f('cafeina') - 100)],
    ['pas.atividade', 4 * (1 - Math.min(2, at / 150))],
    ['pas.sono', 1.2 * d.sonoDebt],
    ['pas.insulina', 3 * Math.max(0, Math.log(clamp(s.insulina, 0.2, 6)))],
    ['pas.anticoncepcional', d.coc ? 2 : 0],
  ];
}

// ════════════════════════════════════════════════════════════════════════
// Iteração até o equilíbrio
// ════════════════════════════════════════════════════════════════════════

export const IDS_CALCULADOS = [...EQUACOES.map(([id]) => id), 'ocitocina', '_ovul'];

function estadoInicial(e: Entrada): Estado {
  const s: Estado = {};
  for (const v of HORMONIOS) s[v.id] = 1;
  for (const v of SAIDAS) s[v.id] = v.referencia.centro;
  s.hidratacao = 100;
  s._ovul = 1;
  const { dia, duracao } = e.ciclo;
  s.estradiol = estradiolNormal(dia, duracao) / 60;
  s.lh = lhNormal(dia, duracao) / 6;
  s.fsh = fshNormal(dia, duracao) / 6;
  s.progesterona = (progesteronaOvarianaNormal(dia, duracao) + 0.05) / 0.5;
  s.glicemia = 88;
  s.ohp17 = 0.98;
  return s;
}

const EPS = 0.005;
const transf = (x: number) => Math.log(Math.max(0, x) + EPS);
const destransf = (y: number) => Math.max(0, Math.exp(y) - EPS);

type ResultadoIteracao = {
  s: Estado;
  endo: Estado;
  contrib: Record<string, Contrib>;
  d: Derivados;
  iteracoes: number;
  convergiu: boolean;
};

export function iterar(e: Entrada, segurar: Estado = {}): ResultadoIteracao {
  const s = estadoInicial(e);
  const endo: Estado = {};
  for (const [id, v] of Object.entries(e.fixados)) if (id in s) s[id] = v;
  for (const [id, v] of Object.entries(segurar)) s[id] = v;

  const alfa: Record<string, number> = {};
  const ultimoDelta: Record<string, number> = {};
  let contrib: Record<string, Contrib> = {};
  let d = derivar(s, e, endo);
  let iteracoes = 0;
  let convergiu = false;
  const MAX = 1500;

  for (iteracoes = 1; iteracoes <= MAX; iteracoes++) {
    d = derivar(s, e, endo);
    const novoContrib: Record<string, Contrib> = {};
    let maxMudanca = 0;

    const atualizar = (id: string, alvo: number) => {
      if (!Number.isFinite(alvo)) alvo = s[id];
      const v = VARIAVEIS[id];
      const relativo = !v || v.escala === 'relativa';
      const velho = s[id];
      const a = alfa[id] ?? 0.5;
      let novo: number;
      let delta: number;
      if (relativo && id !== '_ovul') {
        const y0 = transf(velho);
        const y1 = transf(alvo);
        const y = y0 + a * (y1 - y0);
        novo = destransf(y);
        delta = y - y0;
        maxMudanca = Math.max(maxMudanca, Math.abs(y1 - y0));
      } else {
        const escala = v ? Math.max(1e-6, v.referencia.max - v.referencia.min) : 1;
        novo = velho + a * (alvo - velho);
        delta = (novo - velho) / escala;
        maxMudanca = Math.max(maxMudanca, Math.abs(alvo - velho) / escala);
      }
      // Amortecimento adaptativo: se a variável oscila, o passo diminui.
      const ant = ultimoDelta[id] ?? 0;
      if (ant * delta < 0) alfa[id] = Math.max(0.03, a * 0.7);
      else alfa[id] = Math.min(0.6, a * 1.03);
      ultimoDelta[id] = delta;
      // Limites fisiológicos de cada variável (no estado relativo ou absoluto).
      if (v) {
        const k = relativo ? v.referencia.centro : 1;
        novo = clamp(novo, v.limites.min / k, v.limites.max / k);
      }
      s[id] = novo;
    };

    for (const [id, eq] of EQUACOES) {
      if (id in segurar) continue;
      const temRepos = (COM_REPOSICAO as readonly string[]).includes(id);
      if (id in e.fixados && !temRepos) continue;

      if (temRepos) {
        const c = id in e.fixados ? null : eq(s, d, e);
        const endoV = id in e.fixados ? e.fixados[id] : c!.v;
        const exo = id === 'cortisol' ? d.hc : id === 't4l' ? d.levo : d.ins;
        const depur = id === 'cortisol' ? 1 + 0.02 * d.estFis : 1;
        const total = (endoV + exo) * depur;
        const cc = c?.contrib ?? {};
        const repo = id === 'cortisol' ? 'cortisol.reposicao' : id === 't4l' ? 't4l.reposicao' : 'insulina.reposicao';
        if (exo > 1e-6) cc[repo] = clamp(Math.log((endoV + exo) / Math.max(endoV, 0.01)), 0, 8);
        if (depur !== 1) cc['cortisol.depuracao'] = Math.log(depur);
        endo[id] = endoV;
        novoContrib[id] = cc;
        atualizar(id, total);
        continue;
      }

      const c = eq(s, d, e);
      novoContrib[id] = c.contrib;
      atualizar(id, c.v);
    }

    // Ovulação (estado interno do ciclo)
    if (!('_ovul' in segurar)) atualizar('_ovul', alvoOvulacao(s, d, e));

    contrib = novoContrib;
    if (iteracoes > 5 && maxMudanca < 2e-5) {
      convergiu = true;
      break;
    }
  }

  d = derivar(s, e, endo);
  return { s, endo, contrib, d, iteracoes: Math.min(iteracoes, MAX), convergiu };
}

/** Roda o motor nos modos crônico ou agudo. */
export function calcularEquilibrio(e: Entrada): ResultadoIteracao {
  if (e.modo !== 'agudo') return iterar(e);
  // Modo agudo: primeiro o corpo "de base", sem os fatores agudos; depois o efeito em horas,
  // com as variáveis lentas paradas no valor de base.
  const base: Entrada = { ...e, fatores: { ...e.fatores } };
  for (const id of FATORES_AGUDOS) delete base.fatores[id];
  const r0 = iterar(base);
  const segurar: Estado = {};
  for (const id of VARIAVEIS_LENTAS) if (!(id in e.fixados)) segurar[id] = r0.s[id];
  return iterar(e, segurar);
}
