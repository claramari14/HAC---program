import { PADRAO_FATORES, VARIAVEIS, referenciaAtual, type Variable } from '../../engine';
import type { Simulador } from '../useSimulador';
import { SliderVariavel } from './SliderVariavel';

const REPOSICAO: Record<string, 'hidrocortisona' | 'levotiroxina' | 'insulina'> = {
  cortisol: 'hidrocortisona',
  t4l: 'levotiroxina',
  insulina: 'insulina',
};

export function SliderHormonio({ id, sim, onInfo }: { id: string; sim: Simulador; onInfo: (v: Variable) => void }) {
  const v = VARIAVEIS[id];
  const { entrada, resultado, padrao } = sim;
  const k = v.escala === 'relativa' ? v.referencia.centro : 1;
  const fixado = id in entrada.fixados;
  const valor = fixado ? entrada.fixados[id] * k : resultado.valores[id];
  const remedio = REPOSICAO[id] && entrada.tratamentos[REPOSICAO[id]] !== 'ausente' ? REPOSICAO[id] : null;
  const nota = remedio
    ? fixado
      ? `Produção própria do corpo; a ${remedio} soma por cima.`
      : `Inclui a ${remedio}.`
    : undefined;
  return (
    <SliderVariavel
      variavel={v}
      tipo="hormonio"
      valor={valor}
      padrao={padrao.valores[id]}
      referencia={referenciaAtual(id, entrada)}
      fixado={fixado}
      nota={nota}
      onChange={(x) => sim.fixar(id, x)}
      onZerar={() => sim.fixar(id, 0)}
      onPadrao={() => sim.soltar(id)}
      onInfo={() => onInfo(v)}
    />
  );
}

export function SliderFator({ id, sim, onInfo }: { id: string; sim: Simulador; onInfo: (v: Variable) => void }) {
  const v = VARIAVEIS[id];
  const valor = sim.fator(id);
  const p = PADRAO_FATORES[id];
  return (
    <SliderVariavel
      variavel={v}
      tipo="fator"
      valor={valor}
      padrao={p}
      referencia={v.referencia}
      alterado={Math.abs(valor - p) > 1e-9}
      onChange={(x) => sim.mudarFator(id, x)}
      onZerar={() => sim.mudarFator(id, v.limites.min)}
      onPadrao={() => sim.restaurarFator(id)}
      onInfo={() => onInfo(v)}
    />
  );
}

export function GrupoTitulo({ titulo, descricao }: { titulo: string; descricao?: string }) {
  return (
    <div className="mb-2 mt-5 first:mt-1">
      <h3 className="font-serif text-[17px] font-semibold text-tinta">{titulo}</h3>
      {descricao && <p className="text-[13px] leading-snug text-suave">{descricao}</p>}
    </div>
  );
}
