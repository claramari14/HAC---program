import { useEffect, useRef, type ReactNode } from 'react';
import { IconeFechar } from './Icones';

type Props = { titulo: string; aberto: boolean; onFechar: () => void; children: ReactNode; largo?: boolean };

/** Janela modal acessível: fecha com Esc ou tocando fora, e devolve o foco ao fechar. */
export function Dialogo({ titulo, aberto, onFechar, children, largo }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const anterior = document.activeElement as HTMLElement | null;
    caixa.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onFechar();
    document.addEventListener('keydown', tecla);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', tecla);
      document.body.style.overflow = overflow;
      anterior?.focus?.();
    };
  }, [aberto, onFechar]);

  if (!aberto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div ref={caixa} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}
        className={`max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl bg-creme p-5 shadow-xl outline-none sm:rounded-3xl ${largo ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold text-tinta">{titulo}</h2>
          <button type="button" className="botao-icone" onClick={onFechar} aria-label="Fechar">
            <IconeFechar />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
