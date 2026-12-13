import { NOMES_FASE, faseDoDia, type PadraoCiclo, type Sangramento } from '../../engine';
import type { Simulador } from '../useSimulador';
import { GrupoTitulo } from './Sliders';

const PADROES: { id: 'auto' | PadraoCiclo; rotulo: string }[] = [
  { id: 'auto', rotulo: 'Calculado pelo corpo' },
  { id: 'regular', rotulo: 'Regular' },
  { id: 'irregular', rotulo: 'Irregular' },
  { id: 'longos', rotulo: 'Ciclos longos' },
  { id: 'curtos', rotulo: 'Ciclos curtos' },
  { id: 'anovulatorio', rotulo: 'Sem ovulação' },
  { id: 'ausente', rotulo: 'Ausente' },
];

const SANGRAMENTOS: { id: Sangramento; rotulo: string }[] = [
  { id: 'escasso', rotulo: 'Pouco' },
  { id: 'normal', rotulo: 'Normal' },
  { id: 'intenso', rotulo: 'Intenso' },
];

export function PainelCiclo({ sim }: { sim: Simulador }) {
  const c = sim.entrada.ciclo;
  const fase = NOMES_FASE[faseDoDia(c.dia, c.duracao)];
  return (
    <section aria-label="Ciclo menstrual">
      <GrupoTitulo titulo="Ciclo menstrual"
        descricao="O padrão do ciclo é calculado pelo corpo (estresse, energia, andrógenos, tireoide e prolactina mudam o ciclo). Você também pode fixá-lo." />
      <div className="space-y-3 rounded-2xl border border-borda bg-white p-3">
        <label className="block">
          <span className="flex justify-between text-[15px] font-medium text-tinta">
            <span>Dia do ciclo</span>
            <span className="tabular-nums text-suave">dia {c.dia} · {fase}</span>
          </span>
          <input type="range" className="slider slider-simples" min={1} max={c.duracao} step={1} value={c.dia}
            aria-valuetext={`dia ${c.dia}, ${fase}`} onChange={(e) => sim.mudarCiclo({ dia: Number(e.target.value) })} />
        </label>
        <label className="block">
          <span className="flex justify-between text-[15px] font-medium text-tinta">
            <span>Duração do ciclo</span>
            <span className="tabular-nums text-suave">{c.duracao} dias</span>
          </span>
          <input type="range" className="slider slider-simples" min={21} max={45} step={1} value={c.duracao}
            aria-valuetext={`${c.duracao} dias`} onChange={(e) => sim.mudarCiclo({ duracao: Number(e.target.value) })} />
        </label>
        <label className="block">
          <span className="text-[15px] font-medium text-tinta">Padrão do ciclo</span>
          <select className="campo mt-1" value={c.padrao} onChange={(e) => sim.mudarCiclo({ padrao: e.target.value as 'auto' | PadraoCiclo })}>
            {PADROES.map((p) => <option key={p.id} value={p.id}>{p.rotulo}</option>)}
          </select>
        </label>
        <fieldset>
          <legend className="text-[15px] font-medium text-tinta">Fluxo da menstruação</legend>
          <div className="mt-1 flex gap-1.5">
            {SANGRAMENTOS.map((s) => (
              <button key={s.id} type="button" aria-pressed={c.sangramento === s.id} onClick={() => sim.mudarCiclo({ sangramento: s.id })}
                className={`opcao flex-1 ${c.sangramento === s.id ? 'opcao-ativa' : ''}`}>{s.rotulo}</button>
            ))}
          </div>
        </fieldset>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" className="interruptor mt-0.5" checked={c.anticoncepcional} onChange={(e) => sim.mudarCiclo({ anticoncepcional: e.target.checked })} />
          <span>
            <span className="block text-[15px] font-medium text-tinta">Anticoncepcional hormonal combinado</span>
            <span className="block text-[13px] text-suave">Pílula com estrogênio e progestagênio. Ela suprime a ovulação.</span>
          </span>
        </label>
      </div>
    </section>
  );
}
