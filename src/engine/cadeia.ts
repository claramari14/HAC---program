import type { Contexto } from './contexto';
import { direcao } from './contexto';
import { TERMOS } from './regras';
import type { PassoCadeia } from './tipos';
import { PADRAO_FATORES, VARIAVEIS } from './variaveis';
import { TRATAMENTOS_PADRAO } from './motor';

// Explicação causal: a partir das contribuições de cada regra no equilíbrio,
// reconstrói o caminho "o que mudou → o que isso causou → …" até um achado.

const ESCALA_SOMA: Record<string, number> = {};

/** Termos que empurraram a variável na direção em que ela se moveu, do mais forte ao mais fraco. */
export function termosPrincipais(id: string, ctx: Contexto, dir: 'sobe' | 'desce', limite = 3) {
  const contrib = ctx.contrib[id] ?? {};
  const sinal = dir === 'sobe' ? 1 : -1;
  return Object.entries(contrib)
    .filter(([, c]) => Math.sign(c) === sinal && Math.abs(c) > (ESCALA_SOMA[id] ?? 0.03))
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, limite)
    .map(([t, c]) => ({ termo: TERMOS[t], peso: Math.abs(c) }));
}

/** Texto de mecanismo em 1 a 3 frases, montado a partir das regras mais fortes. */
export function mecanismoAuto(id: string, ctx: Contexto, dir?: 'sobe' | 'desce', limite = 2): string {
  const direc = dir ?? (direcao(id, ctx).dir === 'desce' ? 'desce' : 'sobe');
  const termos = termosPrincipais(id, ctx, direc, limite);
  return termos.map((t) => t.termo.texto).join(' ');
}

const ENTRADAS_ESPECIAIS: Record<string, string> = {
  hidrocortisona: 'Reposição de hidrocortisona',
  fludrocortisona: 'Reposição de fludrocortisona',
  doseEstresse: 'Dose de estresse',
  levotiroxina: 'Levotiroxina',
  tratInsulina: 'Insulina (remédio)',
  anticoncepcional: 'Anticoncepcional hormonal',
  sangramento: 'Volume da menstruação',
  ciclo: 'Fase e padrão do ciclo',
};

export function nomeDe(id: string): string {
  return VARIAVEIS[id]?.nome ?? ENTRADAS_ESPECIAIS[id] ?? id;
}

/** A entrada (fator, tratamento ou ciclo) está diferente do padrão? */
function entradaAlterada(id: string, ctx: Contexto): boolean {
  const e = ctx.e;
  if (id in e.fixados) return true;
  if (id in PADRAO_FATORES) return Math.abs((e.fatores[id] ?? PADRAO_FATORES[id]) - PADRAO_FATORES[id]) > 1e-9;
  if (id === 'tratInsulina') return e.tratamentos.insulina !== TRATAMENTOS_PADRAO.insulina;
  if (id in TRATAMENTOS_PADRAO)
    return e.tratamentos[id as keyof typeof TRATAMENTOS_PADRAO] !== TRATAMENTOS_PADRAO[id as keyof typeof TRATAMENTOS_PADRAO];
  if (id === 'anticoncepcional') return e.ciclo.anticoncepcional;
  if (id === 'sangramento') return e.ciclo.sangramento !== 'normal';
  if (id === 'ciclo') return true;
  return false;
}

function ehEntrada(id: string, ctx: Contexto): boolean {
  if (id in ctx.e.fixados) return true;
  if (id in PADRAO_FATORES) return true;
  return id in ENTRADAS_ESPECIAIS;
}

/**
 * Cadeia causal que leva a uma variável. Devolve os passos das causas de origem até o alvo.
 * Exemplo: Estresse → CRH ↑ → ACTH ↑ → Cortisol ↑ → Glicemia ↑.
 */
export function cadeiaCausal(alvo: string, ctx: Contexto, profundidadeMax = 6): (PassoCadeia & { profundidade: number })[] {
  const passos: (PassoCadeia & { profundidade: number })[] = [];
  const visitados = new Set<string>();

  const visitar = (id: string, dir: 'sobe' | 'desce', prof: number) => {
    if (visitados.has(id) || prof > profundidadeMax) return;
    visitados.add(id);
    if (ehEntrada(id, ctx)) return;
    for (const { termo } of termosPrincipais(id, ctx, dir, 3)) {
      for (const fonte of termo.de) {
        if (fonte === id) continue;
        if (ehEntrada(fonte, ctx)) {
          if (!entradaAlterada(fonte, ctx)) continue;
          passos.push({
            de: fonte, para: id, termo: termo.id, texto: termo.texto, direcaoDe: 'entrada', direcaoPara: dir,
            evidencia: termo.evidencia, profundidade: prof,
          });
          continue;
        }
        const { dir: dFonte } = direcao(fonte, ctx);
        if (dFonte === 'estavel') continue;
        // A direção da fonte tem de combinar com o sinal da regra.
        const esperado = termo.sinal === '+' ? dir : termo.sinal === '-' ? (dir === 'sobe' ? 'desce' : 'sobe') : dFonte;
        if (dFonte !== esperado) continue;
        passos.push({
          de: fonte, para: id, termo: termo.id, texto: termo.texto, direcaoDe: dFonte, direcaoPara: dir,
          evidencia: termo.evidencia, profundidade: prof,
        });
        visitar(fonte, dFonte, prof + 1);
      }
    }
  };

  const { dir } = direcao(alvo, ctx);
  if (dir === 'estavel') return [];
  visitar(alvo, dir, 0);
  // Ordena das causas mais distantes para o alvo.
  return passos.sort((a, b) => b.profundidade - a.profundidade);
}

/** Resumo curto da cadeia em uma linha: "Estresse emocional → CRH ↑ → ACTH ↑ → Cortisol ↑". */
export function resumoCadeia(alvo: string, ctx: Contexto): string {
  const passos = cadeiaCausal(alvo, ctx);
  if (!passos.length) return '';
  // Segue o caminho mais forte de trás para frente.
  const seta = (d: string) => (d === 'sobe' ? '↑' : d === 'desce' ? '↓' : '');
  const caminho: string[] = [];
  let atual = alvo;
  const usados = new Set<string>();
  caminho.unshift(`${nomeDe(alvo)} ${seta(direcao(alvo, ctx).dir)}`);
  for (let i = 0; i < 8; i++) {
    const p = passos.filter((x) => x.para === atual && !usados.has(x.de)).sort((a, b) => a.profundidade - b.profundidade)[0];
    if (!p) break;
    usados.add(p.de);
    caminho.unshift(p.direcaoDe === 'entrada' ? nomeDe(p.de) : `${nomeDe(p.de)} ${seta(p.direcaoDe)}`);
    if (p.direcaoDe === 'entrada') break;
    atual = p.de;
  }
  return caminho.join(' → ');
}
