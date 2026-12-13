import type { StatusOrgao } from '../../engine';
import { GLANDULAS, NOMES_ORGAOS } from '../grupos';
import type { Simulador } from '../useSimulador';

export const STATUS: Record<StatusOrgao, { nome: string; cor: string; fundo: string }> = {
  normal: { nome: 'Normal', cor: 'bg-emerald-500', fundo: 'bg-emerald-50 border-emerald-200' },
  atencao: { nome: 'Atenção', cor: 'bg-amber-400', fundo: 'bg-amber-50 border-amber-200' },
  alterado: { nome: 'Alterado', cor: 'bg-orange-500', fundo: 'bg-orange-50 border-orange-200' },
  critico: { nome: 'Crítico', cor: 'bg-red-600', fundo: 'bg-red-50 border-red-300' },
};
const MAX_CHIPS = 8;
const PESO: Record<StatusOrgao, number> = { critico: 0, alterado: 1, atencao: 2, normal: 3 };

const arred = (x: number, casas: number) => x.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

function Vitais({ sim, compacto }: { sim: Simulador; compacto?: boolean }) {
  const v = sim.resultado.valores;
  const itens = [
    { rotulo: 'Pressão', valor: `${arred(v.pas, 0)}/${arred(v.pad, 0)}`, unidade: 'mmHg' },
    { rotulo: 'Coração', valor: arred(v.fc, 0), unidade: 'bpm' },
    { rotulo: 'Glicose', valor: arred(v.glicemia, 0), unidade: 'mg/dL' },
    { rotulo: 'Sódio', valor: arred(v.sodio, 0), unidade: 'mEq/L' },
    { rotulo: 'Potássio', valor: arred(v.potassio, 1), unidade: 'mEq/L' },
    { rotulo: 'Temperatura', valor: arred(v.temperatura, 1), unidade: '°C' },
  ];
  return (
    <dl className={`grid grid-cols-3 ${compacto ? 'gap-1.5' : 'gap-2'}`}>
      {itens.map((i) => (
        <div key={i.rotulo} className={`rounded-2xl bg-white/80 text-center ${compacto ? 'px-1 py-1' : 'px-2 py-1.5'}`}>
          <dt className="text-[11px] leading-tight text-suave">{i.rotulo}</dt>
          <dd className={`whitespace-nowrap font-semibold tabular-nums text-tinta ${compacto ? 'text-[15px]' : ''}`}>
            {i.valor} <span className="text-[10px] font-normal text-suave">{i.unidade}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Fase 2: lista de órgãos com status. Na Fase 3 este espaço recebe a ilustração do corpo. */
export function PainelOrgaos({ sim, compacto }: { sim: Simulador; compacto?: boolean }) {
  const st = sim.resultado.orgaos;
  const ids = Object.keys(NOMES_ORGAOS).sort((a, b) => PESO[st[a]] - PESO[st[b]]);
  const alterados = ids.filter((o) => st[o] !== 'normal');

  if (compacto) {
    return (
      <div className="space-y-2">
        <Vitais sim={sim} compacto />
        <div className="flex flex-wrap gap-1.5" aria-label="Órgãos com alteração">
          {alterados.length === 0 ? (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[13px] text-emerald-800">Todos os órgãos no padrão</span>
          ) : (
            alterados.slice(0, MAX_CHIPS).map((o) => (
              <span key={o} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] text-tinta ${STATUS[st[o]].fundo}`}>
                <span className={`h-2 w-2 rounded-full ${STATUS[st[o]].cor}`} aria-hidden="true" />
                {NOMES_ORGAOS[o]} <span className="sr-only">: {STATUS[st[o]].nome}</span>
              </span>
            ))
          )}
          {alterados.length > MAX_CHIPS && (
            <span className="rounded-full bg-white/80 px-2.5 py-1 text-[12px] text-suave">+{alterados.length - MAX_CHIPS} com alteração</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Vitais sim={sim} />
      {[
        { titulo: 'Glândulas', lista: ids.filter((o) => GLANDULAS.includes(o)) },
        { titulo: 'Órgãos e tecidos', lista: ids.filter((o) => !GLANDULAS.includes(o)) },
      ].map((g) => (
        <section key={g.titulo}>
          <h3 className="mb-2 font-serif text-lg font-semibold text-tinta">{g.titulo}</h3>
          <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            {g.lista.map((o) => (
              <li key={o} className={`flex items-center gap-2 rounded-2xl border px-3 py-2 transition-colors ${STATUS[st[o]].fundo}`}>
                <span className={`h-3 w-3 shrink-0 rounded-full ${STATUS[st[o]].cor} ${st[o] !== 'normal' ? 'animate-pulso' : ''}`} aria-hidden="true" />
                <span className="text-[14px] text-tinta">{NOMES_ORGAOS[o]}</span>
                <span className="ml-auto text-[11px] text-suave">{STATUS[st[o]].nome}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-[12px] text-suave">A ilustração do corpo chega na Fase 3. Por enquanto, os órgãos aparecem em lista, com a cor do status.</p>
    </div>
  );
}
