import { CENARIOS, VARIAVEIS, referenciaAtual, type Achado, type Gravidade, type Resultado } from '../../engine';
import { fmtComUnidade, fmtNum } from '../formato';
import { GRUPOS_EXAMES, INDICES } from '../grupos';
import type { Simulador } from '../useSimulador';
import { IconeAlerta } from './Icones';

export const GRAVIDADE: Record<Gravidade, { nome: string; classe: string; ponto: string }> = {
  emergencia: { nome: 'Emergência', classe: 'bg-red-100 text-red-800 border-red-300', ponto: 'bg-red-600' },
  grave: { nome: 'Grave', classe: 'bg-red-50 text-red-700 border-red-200', ponto: 'bg-red-500' },
  moderada: { nome: 'Moderada', classe: 'bg-orange-50 text-orange-800 border-orange-200', ponto: 'bg-orange-500' },
  leve: { nome: 'Leve', classe: 'bg-amber-50 text-amber-800 border-amber-200', ponto: 'bg-amber-400' },
};
const INTEIROS = ['pas', 'pad', 'fc', 'glicemia', 'sodio', 'osmolalidade'];
const ORDEM: Gravidade[] = ['emergencia', 'grave', 'moderada', 'leve'];

function Cartao({ titulo, children, id }: { titulo: string; children: React.ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className="rounded-3xl border border-borda bg-white p-4 shadow-leve">
      <h3 id={id} className="mb-2 font-serif text-lg font-semibold text-tinta">{titulo}</h3>
      {children}
    </section>
  );
}

function FaixaEmergencia({ r }: { r: Resultado }) {
  if (!r.emergencia) return null;
  return (
    <section role="alert" className="rounded-3xl border-2 border-red-400 bg-red-50 p-4 text-red-900">
      <p className="flex items-center gap-2 font-serif text-lg font-semibold"><IconeAlerta tamanho={22} /> {r.emergencia.titulo}</p>
      {r.emergencia.sinais.length > 0 && (
        <ul className="ml-5 mt-2 list-disc text-sm">{r.emergencia.sinais.map((s) => <li key={s}>{s}</li>)}</ul>
      )}
      <div className="mt-2 space-y-0.5 font-semibold">{r.emergencia.frases.map((f) => <p key={f}>{f}</p>)}</div>
    </section>
  );
}

function resumo(r: Resultado): string {
  if (r.padroes.length) {
    const p = [...r.padroes].sort((a, b) => ORDEM.indexOf(a.gravidade) - ORDEM.indexOf(b.gravidade))[0];
    return `Este padrão é compatível com ${p.nome}.`;
  }
  if (r.achados.length) return 'O corpo mostra alterações, mas elas não formam um padrão clínico típico.';
  return 'O corpo está em equilíbrio, no padrão de referência de uma mulher de 24 anos.';
}

function ItemAchado({ a }: { a: Achado }) {
  const g = GRAVIDADE[a.gravidade];
  return (
    <li className="rounded-2xl border border-borda p-3">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${g.ponto}`} aria-hidden="true" />
        <span className="font-medium text-tinta">{a.texto}</span>
        <span className={`ml-auto shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${g.classe}`}>{g.nome}</span>
      </div>
      <p className="mt-1.5 text-[14px] leading-relaxed text-suave">{a.mecanismo}</p>
    </li>
  );
}

function TabelaExames({ r, sim }: { r: Resultado; sim: Simulador }) {
  return (
    <div className="space-y-4">
      {GRUPOS_EXAMES.map((g) => (
        <div key={g.titulo}>
          <h4 className="mb-1 text-[13px] font-semibold uppercase tracking-wide text-suave">{g.titulo}</h4>
          <table className="w-full text-[14px]">
            <caption className="sr-only">{g.titulo}</caption>
            <thead className="sr-only"><tr><th>Exame</th><th>Valor</th><th>Referência</th></tr></thead>
            <tbody>
              {g.ids.map((id) => {
                const v = VARIAVEIS[id];
                const x = r.valores[id];
                if (!v || x === undefined) return null;
                const ref = referenciaAtual(id, sim.entrada);
                const dir = x < ref.min - 1e-9 ? 'baixo' : x > ref.max + 1e-9 ? 'alto' : null;
                const fixado = id in sim.entrada.fixados;
                return (
                  <tr key={id} className="border-b border-borda/60 last:border-0">
                    <th scope="row" className="py-1.5 pr-2 text-left font-normal text-tinta">
                      {v.nome}{fixado && <span className="ml-1 text-[11px] text-acento-600">(fixado)</span>}
                    </th>
                    <td className={`whitespace-nowrap py-1.5 pr-2 text-right font-semibold tabular-nums ${dir === 'baixo' ? 'text-sky-700' : dir === 'alto' ? 'text-orange-700' : 'text-tinta'}`}>
                      {fmtComUnidade(INTEIROS.includes(id) ? Math.round(x) : x, v.unidade)}
                      <span className="inline-block w-4 text-center" aria-label={dir ? (dir === 'alto' ? 'acima da referência' : 'abaixo da referência') : undefined}>
                        {dir === 'alto' ? '↑' : dir === 'baixo' ? '↓' : ''}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-1.5 text-right text-[12px] tabular-nums text-suave">
                      {v.unidade === 'relativo' ? `${fmtNum(ref.min)}–${fmtNum(ref.max)}×` : `${fmtNum(ref.min)}–${fmtNum(ref.max)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
      <p className="text-[12px] text-suave">Faixas aproximadas para mulheres de 20 a 30 anos. Cada laboratório tem as próprias faixas.</p>
    </div>
  );
}

function Indices({ r }: { r: Resultado }) {
  return (
    <ul className="space-y-2">
      {INDICES.map((id) => {
        const v = VARIAVEIS[id];
        const x = r.valores[id];
        const ref = v.referencia;
        const largura = Math.min(100, (x / 150) * 100);
        const cor = x < ref.min ? 'bg-sky-400' : x > ref.max ? 'bg-orange-400' : 'bg-emerald-400';
        return (
          <li key={id}>
            <div className="flex justify-between text-[14px]">
              <span className="text-tinta">{v.nome}</span>
              <span className="tabular-nums text-suave">{fmtNum(x)}%</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-areia" role="presentation">
              <div className={`h-full rounded-full transition-all duration-500 ${cor}`} style={{ width: `${largura}%` }} />
            </div>
          </li>
        );
      })}
      <li className="pt-1 text-[12px] text-suave">100% = como no corpo padrão. São índices didáticos, não exames de laboratório.</li>
    </ul>
  );
}

export function Relatorio({ sim }: { sim: Simulador }) {
  const r = sim.resultado;
  const cenario = CENARIOS.find((c) => c.id === sim.cenarioAtivo);
  const avisos = [...new Set([...(cenario?.avisos ?? []), ...r.padroes.flatMap((p) => p.avisos ?? [])])].filter(
    (a) => !r.emergencia?.frases.includes(a),
  );
  const porGravidade = ORDEM.map((g) => ({ g, itens: r.achados.filter((a) => a.gravidade === g) })).filter((x) => x.itens.length);

  return (
    <div className={`space-y-3 transition-opacity ${sim.calculando ? 'opacity-80' : ''}`} aria-busy={sim.calculando}>
      <FaixaEmergencia r={r} />

      {cenario && (
        <section className="rounded-3xl border border-acento-200 bg-acento-50 p-4">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-acento-700">Cenário {cenario.grupo}</p>
          <p className="font-serif text-lg font-semibold text-tinta">{cenario.nome}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-tinta/80">{cenario.descricao}</p>
        </section>
      )}

      <section aria-live="polite" className="rounded-3xl border border-borda bg-white p-4 shadow-leve">
        <h3 className="sr-only">Resumo</h3>
        <p className="font-serif text-[19px] leading-snug text-tinta">{resumo(r)}</p>
        {r.padroes.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {r.padroes.map((p) => (
              <li key={p.id} className={`rounded-full border px-2.5 py-1 text-[12px] ${GRAVIDADE[p.gravidade].classe}`} title={p.explicacao}>{p.frase}</li>
            ))}
          </ul>
        )}
        {r.padroes.length > 0 && (
          <p className="mt-3 text-[12px] text-suave">"Compatível com" quer dizer que os números lembram esse quadro. Não é diagnóstico.</p>
        )}
      </section>

      {avisos.length > 0 && (
        <section className="rounded-3xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <h3 className="mb-1 font-semibold">Lembretes importantes</h3>
          <ul className="ml-5 list-disc space-y-1 text-[14px]">{avisos.map((a) => <li key={a}>{a}</li>)}</ul>
        </section>
      )}

      <Cartao titulo="O que mudou no corpo" id="t-achados">
        {porGravidade.length === 0 ? (
          <p className="text-[14px] text-suave">Nenhuma alteração importante.</p>
        ) : (
          porGravidade.map(({ g, itens }) => (
            <div key={g} className="mb-3 last:mb-0">
              <h4 className="mb-1.5 text-[13px] font-semibold uppercase tracking-wide text-suave">{GRAVIDADE[g].nome}</h4>
              <ul className="space-y-2">{itens.map((a) => <ItemAchado key={a.id} a={a} />)}</ul>
            </div>
          ))
        )}
      </Cartao>

      <Cartao titulo="Ciclo menstrual" id="t-ciclo">
        <p className="text-[14px] text-tinta">
          <strong className="font-semibold">{r.ciclo.duracaoEstimada.charAt(0).toUpperCase() + r.ciclo.duracaoEstimada.slice(1)}</strong>
          {!r.ciclo.anticoncepcional && <> · chance de ovulação de cerca de {Math.round(r.ciclo.ovulacao * 100)}%</>}
        </p>
        <p className="mt-1 text-[14px] leading-relaxed text-suave">{r.ciclo.explicacao}</p>
      </Cartao>

      <Cartao titulo="Exames simulados" id="t-exames">
        <TabelaExames r={r} sim={sim} />
      </Cartao>

      <Cartao titulo="Como o corpo está" id="t-indices">
        <Indices r={r} />
      </Cartao>

      {r.achados.length > 0 && (
        <Cartao titulo="Quando procurar um médico" id="t-medico">
          <ul className="space-y-1.5 text-[14px]">
            {r.achados.map((a) => (
              <li key={a.id}><span className="font-medium text-tinta">{a.texto}:</span> <span className="text-suave">{a.quandoProcurar}</span></li>
            ))}
          </ul>
        </Cartao>
      )}

      <Cartao titulo={`Confiança: ${r.confianca.nivel}`} id="t-confianca">
        <p className="text-[14px] leading-relaxed text-suave">{r.confianca.explicacao}</p>
      </Cartao>
    </div>
  );
}
