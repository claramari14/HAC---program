import { useEffect, useId, useRef, useState } from 'react';
import type { Faixa, Variable } from '../../engine';
import { arredondar, criarEscala, faixaNoTrilho, paraPosicao, paraValor, PASSOS } from '../escala';
import { fmtComUnidade, fmtPct } from '../formato';
import { IconeCadeado, IconeInfo } from './Icones';

type Props = {
  variavel: Variable;
  /** Valor real mostrado (calculado pelo motor, ou o fixado pela usuária). */
  valor: number;
  /** Valor real do corpo padrão: fica no centro do slider. */
  padrao: number;
  referencia: Faixa;
  /** Hormônio fixado pela usuária (cadeado). Fatores não usam cadeado. */
  fixado?: boolean;
  /** O fator foi alterado pela usuária. */
  alterado?: boolean;
  tipo: 'hormonio' | 'fator';
  nota?: string;
  onChange: (valorReal: number) => void;
  onZerar: () => void;
  onPadrao: () => void;
  onInfo: () => void;
};

/** Anima a posição do slider quando o motor recalcula um valor (efeito em cadeia). */
function useAnimacao(alvo: number, animar: boolean, ms = 450) {
  const [pos, setPos] = useState(alvo);
  const atual = useRef(alvo);
  useEffect(() => {
    const reduzir = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!animar || reduzir || Math.abs(alvo - atual.current) < 0.5) {
      atual.current = alvo;
      setPos(alvo);
      return;
    }
    const de = atual.current;
    const t0 = performance.now();
    let raf = 0;
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const suave = 1 - Math.pow(1 - k, 3);
      atual.current = de + (alvo - de) * suave;
      setPos(atual.current);
      if (k < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [alvo, animar, ms]);
  return pos;
}

function rotuloDe(v: Variable, x: number): string | null {
  if (!v.rotulos?.length) return null;
  let r: string | null = null;
  for (const rot of v.rotulos) if (x >= rot.valor - 1e-9) r = rot.texto;
  return r;
}

export function SliderVariavel(p: Props) {
  const { variavel: v, valor, padrao, referencia, fixado, alterado, tipo } = p;
  const idRotulo = useId();
  const [arrastando, setArrastando] = useState(false);

  const minimo = v.limites.min;
  const maximo = v.limites.max;
  const escala = criarEscala(minimo, maximo, padrao, { hormonio: tipo === 'hormonio', enzima: v.categoria === 'enzima' });
  const alvo = paraPosicao(valor, escala);
  const pos = useAnimacao(alvo, !fixado && !arrastando && tipo === 'hormonio');
  const { ini, fim } = faixaNoTrilho(referencia.min, referencia.max, escala);
  const posPadrao = (100 * paraPosicao(padrao, escala)) / PASSOS;

  // Trilho: azul abaixo do normal, verde no normal, laranja e vermelho acima.
  const trilho = `linear-gradient(to right,
    #bfdbfe 0%, #dbeafe ${ini}%,
    #bbf7d0 ${ini}%, #bbf7d0 ${fim}%,
    #fed7aa ${fim}%, #fecaca 100%)`;

  // Teclado: cada seta anda 1% do trilho (Page Up/Down, 10%), sempre mudando pelo menos um passo.
  const teclado = (ev: React.KeyboardEvent<HTMLInputElement>) => {
    const dir = ['ArrowRight', 'ArrowUp', 'PageUp'].includes(ev.key) ? 1 : ['ArrowLeft', 'ArrowDown', 'PageDown'].includes(ev.key) ? -1 : 0;
    if (ev.key === 'Home' || ev.key === 'End') {
      ev.preventDefault();
      p.onChange(ev.key === 'Home' ? minimo : maximo);
      return;
    }
    if (!dir) return;
    ev.preventDefault();
    const salto = ev.key.startsWith('Page') ? PASSOS / 10 : PASSOS / 100;
    let novo = arredondar(paraValor(alvo + dir * salto, escala), v.passo, escala);
    if (Math.abs(novo - valor) < 1e-9 && v.passo) novo = arredondar(valor + dir * v.passo, v.passo, escala);
    p.onChange(novo);
  };

  const pct = padrao > 0 ? (100 * valor) / padrao : null;
  const rotulo = rotuloDe(v, valor);
  const textoValor = fmtComUnidade(valor, v.unidade);
  const complemento = rotulo ?? (pct !== null && tipo === 'hormonio' ? `${fmtPct(pct)} do padrão` : pct !== null && Math.abs(pct - 100) > 0.5 ? `${fmtPct(pct)} do padrão` : null);
  const fora = valor < referencia.min - 1e-9 ? 'abaixo' : valor > referencia.max + 1e-9 ? 'acima' : null;

  return (
    <div className={`rounded-2xl border px-3 pb-2 pt-2.5 transition-colors ${fixado ? 'border-acento-300 bg-acento-50/70' : 'border-borda bg-white'}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span id={idRotulo} className="truncate text-[15px] font-medium text-tinta">{v.nome}</span>
            {fixado && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-acento-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white" title="Você fixou este valor: o corpo não o recalcula.">
                <IconeCadeado tamanho={11} /> fixado
              </span>
            )}
          </div>
          <div className="text-[13px] text-suave">
            <span className={`font-semibold tabular-nums ${fora === 'abaixo' ? 'text-sky-700' : fora === 'acima' ? 'text-orange-700' : 'text-tinta'}`}>{textoValor}</span>
            {complemento && <span> · {complemento}</span>}
            {fora && <span className="sr-only"> ({fora} da faixa normal)</span>}
          </div>
        </div>
        <button type="button" onClick={p.onInfo} className="botao-icone" aria-label={`O que é ${v.nome}?`} title="O que é?">
          <IconeInfo />
        </button>
      </div>

      {v.unidade === 'sim/não' ? (
        <label className="mt-2 flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="interruptor" checked={valor >= 0.5}
            onChange={(ev) => p.onChange(ev.target.checked ? 1 : 0)} aria-labelledby={idRotulo} />
          <span className="text-sm text-suave">{valor >= 0.5 ? 'Sim' : 'Não'}</span>
        </label>
      ) : (
        <div className="relative mt-1">
          <input
            type="range"
            className="slider"
            min={0}
            max={PASSOS}
            step={1}
            value={pos}
            style={{ ['--trilho' as string]: trilho }}
            aria-labelledby={idRotulo}
            aria-valuetext={`${textoValor}${complemento ? ', ' + complemento : ''}${fora ? `, ${fora} da faixa normal` : ''}`}
            onPointerDown={() => setArrastando(true)}
            onPointerUp={() => setArrastando(false)}
            onBlur={() => setArrastando(false)}
            onChange={(ev) => p.onChange(arredondar(paraValor(Number(ev.target.value), escala), v.passo, escala))}
            onKeyDown={teclado}
          />
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded bg-tinta/30" style={{ left: `calc(${posPadrao}% + ${(0.5 - posPadrao / 100) * 26}px)` }} />
        </div>
      )}

      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        {v.unidade !== 'sim/não' && minimo === 0 && (
          <button type="button" className="botao-mini" onClick={p.onZerar}>
            Zerar (ausência)
          </button>
        )}
        <button type="button" className="botao-mini" onClick={p.onPadrao} disabled={tipo === 'hormonio' ? !fixado : !alterado}
          title={tipo === 'hormonio' ? 'Solta o valor: o corpo volta a calcular este hormônio.' : 'Volta ao valor padrão.'}>
          Padrão
        </button>
        {p.nota && <span className="text-[12px] text-suave">{p.nota}</span>}
      </div>
    </div>
  );
}
