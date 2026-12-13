import { useCallback, useState } from 'react';
import { gravar, ler } from './ui/armazenamento';
import { contarMudancas } from './ui/entrada';
import { Abas } from './ui/componentes/Abas';
import { BoasVindas } from './ui/componentes/BoasVindas';
import { IconeVoltar } from './ui/componentes/Icones';
import { PainelAjustes } from './ui/componentes/PainelAjustes';
import { PainelCenarios } from './ui/componentes/PainelCenarios';
import { PainelOrgaos } from './ui/componentes/PainelOrgaos';
import { Relatorio } from './ui/componentes/Relatorio';
import { useMidia } from './ui/useMidia';
import { useSimulador, type Simulador } from './ui/useSimulador';
import type { Modo } from './engine';

type AbaMovel = 'ajustar' | 'relatorio' | 'cenarios';

function SeletorModo({ sim }: { sim: Simulador }) {
  const opcoes: { id: Modo; rotulo: string; dica: string }[] = [
    { id: 'cronico', rotulo: 'Semanas', dica: 'Equilíbrio depois de semanas da mudança' },
    { id: 'agudo', rotulo: 'Horas', dica: 'Efeito agudo de doença, jejum e desidratação' },
  ];
  return (
    <div role="radiogroup" aria-label="Tempo do efeito" className="flex items-center gap-1 rounded-full bg-areia p-1 text-[13px]">
      <span className="hidden pl-2 pr-1 text-suave sm:inline">Efeito em</span>
      {opcoes.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={sim.entrada.modo === o.id} title={o.dica}
          onClick={() => sim.mudarModo(o.id)}
          className={`rounded-full px-3 py-1 font-medium transition ${sim.entrada.modo === o.id ? 'bg-white text-acento-700 shadow-sm' : 'text-suave hover:text-tinta'}`}>
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

function Cabecalho({ sim, onSobre }: { sim: Simulador; onSobre: () => void }) {
  const n = contarMudancas(sim.entrada);
  return (
    <header className="z-30 border-b lg:sticky lg:top-0 border-borda bg-creme/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
        <div className="mr-auto min-w-0">
          <h1 className="font-serif text-xl font-semibold leading-tight text-tinta">Simulador Endócrino</h1>
          <p className="text-[12px] text-suave">Corpo de referência: mulher de 24 anos</p>
        </div>
        <SeletorModo sim={sim} />
        <button type="button" className="botao-secundario" onClick={sim.voltarAoPadrao} disabled={n === 0}>
          <IconeVoltar /> <span className="hidden sm:inline">Voltar tudo ao padrão</span><span className="sm:hidden">Padrão</span>
        </button>
        <button type="button" className="botao-secundario" onClick={onSobre}>Sobre</button>
      </div>
    </header>
  );
}

export default function App() {
  const sim = useSimulador();
  const desktop = useMidia('(min-width: 1024px)');
  const [aba, setAba] = useState<AbaMovel>('ajustar');
  const [boasVindas, setBoasVindas] = useState(() => !ler('boasVindasVista', false));
  const fecharBoasVindas = useCallback(() => {
    setBoasVindas(false);
    gravar('boasVindasVista', true);
  }, []);

  return (
    <div className="min-h-dvh bg-creme pb-12 font-sans text-tinta">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:p-2">Ir para o conteúdo</a>
      <Cabecalho sim={sim} onSobre={() => setBoasVindas(true)} />

      {desktop ? (
        <main id="conteudo" className="mx-auto grid max-w-[1600px] grid-cols-[minmax(320px,390px)_minmax(0,1fr)_minmax(360px,460px)] gap-4 px-4 pt-4">
          <aside aria-label="Ajustes" className="coluna">
            <PainelAjustes sim={sim} comCenarios />
          </aside>
          <section aria-label="Corpo" className="coluna">
            <PainelOrgaos sim={sim} />
          </section>
          <aside aria-label="Relatório" className="coluna">
            <Relatorio sim={sim} />
          </aside>
        </main>
      ) : (
        <main id="conteudo" className="px-3">
          <section aria-label="Corpo" className="mt-3 rounded-3xl border border-borda bg-areia/60 p-3">
            <PainelOrgaos sim={sim} compacto />
          </section>
          <div className="sticky top-0 z-20 -mx-3 mt-3 bg-creme/95 px-3 py-2 backdrop-blur">
            <Abas abas={[{ id: 'ajustar', rotulo: 'Ajustar' }, { id: 'relatorio', rotulo: 'Relatório' }, { id: 'cenarios', rotulo: 'Cenários' }]}
              ativa={aba} onMudar={setAba} rotulo="Seções" />
          </div>
          <div role="tabpanel" className="pt-1">
            {aba === 'ajustar' && <PainelAjustes sim={sim} comCenarios={false} />}
            {aba === 'relatorio' && <Relatorio sim={sim} />}
            {aba === 'cenarios' && <PainelCenarios sim={sim} onAplicado={() => { setAba('relatorio'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
          </div>
        </main>
      )}

      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-creme/95 px-4 py-2 text-center text-[12px] text-suave backdrop-blur">
        Simulador educativo. Não faz diagnóstico e não substitui consulta médica.
      </footer>
      <BoasVindas aberto={boasVindas} onFechar={fecharBoasVindas} />
    </div>
  );
}
