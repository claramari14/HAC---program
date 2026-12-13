// Resumo em texto de três cenários (Fase 1). Uso: npm run resumo [id1,id2,id3]
import {
  simular,
  cenario,
  contextoDe,
  resumoCadeia,
  referenciaAtual,
  normalizarEntrada,
  VARIAVEIS,
  NOMES_FASE,
} from '../src/engine/index';

const ids = (process.argv[2] ?? 'padrao,hacSemTratamento,hacTratada').split(',');

const EXAMES = [
  'acth', 'cortisol', 'aldosterona', 'renina', 'ohp17', 'androstenediona', 'testosterona', 'dheas',
  'tsh', 't4l', 'insulina', 'estradiol', 'progesterona', 'lh', 'fsh', 'prolactina',
  'glicemia', 'sodio', 'potassio', 'calcio', 'pas', 'pad', 'fc', 'hidratacao', 'hemoglobina',
];
const CADEIAS = ['potassio', 'testosterona', 'glicemia', 'cortisol'];

const fmt = (x: number) =>
  x.toLocaleString('pt-BR', { maximumFractionDigits: x >= 100 ? 0 : x >= 10 ? 1 : 2 });

for (const id of ids) {
  const c = cenario(id);
  if (!c) {
    console.log(`Cenário desconhecido: ${id}`);
    continue;
  }
  const r = simular(c.entrada);
  const e = normalizarEntrada(c.entrada);
  const ctx = contextoDe(c.entrada);

  console.log('\n' + '═'.repeat(72));
  console.log(`${c.nome.toUpperCase()}`);
  console.log(c.descricao);
  console.log('═'.repeat(72));

  if (r.emergencia) {
    console.log(`\n⚠ ${r.emergencia.titulo}`);
    for (const f of r.emergencia.frases) console.log(`  ${f}`);
  }

  console.log('\nExames (valor | referência):');
  for (const ex of EXAMES) {
    const v = VARIAVEIS[ex];
    const x = r.valores[ex];
    const ref = referenciaAtual(ex, e);
    const marca = x < ref.min ? '↓' : x > ref.max ? '↑' : ' ';
    console.log(`  ${marca} ${v.nome.padEnd(34)} ${fmt(x).padStart(7)} ${v.unidade.padEnd(8)} (${fmt(ref.min)}–${fmt(ref.max)})`);
  }

  const ci = r.ciclo;
  console.log(`\nCiclo: ${ci.padrao}, ${NOMES_FASE[ci.fase].toLowerCase()}, chance de ovulação ${Math.round(ci.ovulacao * 100)}%.`);
  if (ci.explicacao) console.log(`  ${ci.explicacao}`);

  console.log('\nPadrões:');
  if (!r.padroes.length) console.log('  Nenhum padrão alterado.');
  for (const p of r.padroes) console.log(`  • ${p.frase} (evidência ${p.evidencia})`);

  console.log('\nAchados:');
  if (!r.achados.length) console.log('  Nenhum achado.');
  for (const a of r.achados) console.log(`  • [${a.gravidade}] ${a.texto}: ${a.mecanismo}`);

  console.log('\nPor quê? (cadeias causais)');
  for (const alvo of CADEIAS) {
    const t = resumoCadeia(alvo, ctx);
    if (t) console.log(`  ${VARIAVEIS[alvo].nome}: ${t}`);
  }

  for (const a of c.avisos ?? []) console.log(`\nLembrete: ${a}`);
  console.log(`\nConfiança: ${r.confianca.nivel}. ${r.confianca.explicacao}`);
}
console.log('\nSimulador educativo: não faz diagnóstico e não orienta tratamento.');
