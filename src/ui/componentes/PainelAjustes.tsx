import { useMemo, useState } from 'react';
import { VARIAVEIS, type Variable } from '../../engine';
import { normalizar } from '../formato';
import { GRUPO_AGUDO, GRUPO_ENZIMAS, GRUPOS_ESTILO, GRUPOS_HORMONIOS } from '../grupos';
import type { Simulador } from '../useSimulador';
import { Abas } from './Abas';
import { IconeBusca, IconeFechar } from './Icones';
import { InfoVariavel } from './InfoVariavel';
import { PainelCenarios } from './PainelCenarios';
import { PainelCiclo } from './PainelCiclo';
import { PainelTratamentos } from './PainelTratamentos';
import { GrupoTitulo, SliderFator, SliderHormonio } from './Sliders';

type AbaId = 'hormonios' | 'estilo' | 'enzimas' | 'tratamentos' | 'cenarios';

const ehFator = (v: Variable) => v.categoria === 'fator' || v.categoria === 'enzima';

export function PainelAjustes({ sim, comCenarios }: { sim: Simulador; comCenarios: boolean }) {
  const [aba, setAba] = useState<AbaId>('hormonios');
  const [busca, setBusca] = useState('');
  const [info, setInfo] = useState<Variable | null>(null);

  const abas = [
    { id: 'hormonios' as const, rotulo: 'Hormônios' },
    { id: 'estilo' as const, rotulo: 'Estilo de vida' },
    { id: 'enzimas' as const, rotulo: 'Enzimas' },
    { id: 'tratamentos' as const, rotulo: 'Tratamentos' },
    ...(comCenarios ? [{ id: 'cenarios' as const, rotulo: 'Cenários' }] : []),
  ];

  const resultadosBusca = useMemo(() => {
    const q = normalizar(busca.trim());
    if (q.length < 2) return null;
    // Ordena por relevância: nome que começa com a busca, nome que contém, glândula e, por último, a descrição.
    const pontos = (v: Variable) => {
      const nome = normalizar(`${v.nome} ${v.id}`);
      if (nome.startsWith(q)) return 0;
      if (nome.includes(q)) return 1;
      if (normalizar(v.glandula).includes(q)) return 2;
      if (normalizar(v.funcao).includes(q)) return 3;
      return -1;
    };
    return Object.values(VARIAVEIS)
      .filter((v) => v.fixavel && v.categoria !== 'saida')
      .map((v) => ({ v, p: pontos(v) }))
      .filter((x) => x.p >= 0)
      .sort((a, b) => a.p - b.p)
      .map((x) => x.v);
  }, [busca]);

  const slider = (id: string) =>
    ehFator(VARIAVEIS[id]) ? <SliderFator key={id} id={id} sim={sim} onInfo={setInfo} /> : <SliderHormonio key={id} id={id} sim={sim} onInfo={setInfo} />;

  const fixados = Object.keys(sim.entrada.fixados);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <IconeBusca className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave" />
        <label htmlFor="busca" className="sr-only">Buscar hormônio ou fator</label>
        <input id="busca" type="search" className="campo pl-10" placeholder="Buscar: cortisol, sono, sal…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {busca && (
          <button type="button" className="botao-icone absolute right-1 top-1/2 -translate-y-1/2" onClick={() => setBusca('')} aria-label="Limpar busca">
            <IconeFechar />
          </button>
        )}
      </div>

      {resultadosBusca ? (
        <div className="space-y-2" aria-live="polite">
          <p className="text-[13px] text-suave">{resultadosBusca.length ? `${resultadosBusca.length} resultado(s)` : 'Nada encontrado.'}</p>
          {resultadosBusca.map((v) => slider(v.id))}
        </div>
      ) : (
        <>
          <Abas abas={abas} ativa={aba} onMudar={setAba} rotulo="Tipo de ajuste" compacta />
          <div role="tabpanel" aria-label={abas.find((a) => a.id === aba)?.rotulo}>
            {aba === 'hormonios' && (
              <>
                <p className="mb-1 text-[13px] leading-snug text-suave">
                  Os hormônios se movem sozinhos quando o corpo responde. Ao arrastar um deles, você o <strong>fixa</strong> (cadeado) e o corpo reage a ele.
                  "Zerar" simula a glândula sem produzir aquele hormônio.
                </p>
                {fixados.length > 0 && (
                  <div className="mb-2 rounded-2xl bg-acento-50 p-2.5 text-[13px] text-acento-800">
                    Fixados por você: {fixados.map((id) => VARIAVEIS[id]?.nome).join(', ')}.
                  </div>
                )}
                {GRUPOS_HORMONIOS.map((g) => (
                  <div key={g.titulo}>
                    <GrupoTitulo titulo={g.titulo} descricao={g.descricao} />
                    <div className="space-y-2">{g.ids.map(slider)}</div>
                  </div>
                ))}
              </>
            )}
            {aba === 'estilo' && (
              <>
                {GRUPOS_ESTILO.map((g) => (
                  <div key={g.titulo}>
                    <GrupoTitulo titulo={g.titulo} descricao={g.descricao} />
                    <div className="space-y-2">{g.ids.map(slider)}</div>
                  </div>
                ))}
                <PainelCiclo sim={sim} />
                <GrupoTitulo titulo={GRUPO_AGUDO.titulo} descricao={GRUPO_AGUDO.descricao} />
                <div className="space-y-2">{GRUPO_AGUDO.ids.map(slider)}</div>
              </>
            )}
            {aba === 'enzimas' && (
              <>
                <GrupoTitulo titulo={GRUPO_ENZIMAS.titulo} descricao={GRUPO_ENZIMAS.descricao} />
                <div className="space-y-2">{GRUPO_ENZIMAS.ids.map(slider)}</div>
                <p className="mt-3 text-[13px] leading-snug text-suave">
                  Na HAC, a atividade da 21-hidroxilase define a forma: 0 a 1% perdedora de sal, 1 a 5% virilizante simples, 20 a 50% não clássica.
                </p>
              </>
            )}
            {aba === 'tratamentos' && <PainelTratamentos sim={sim} />}
            {aba === 'cenarios' && <PainelCenarios sim={sim} />}
          </div>
        </>
      )}
      <InfoVariavel variavel={info} entrada={sim.entrada} onFechar={() => setInfo(null)} />
    </div>
  );
}
