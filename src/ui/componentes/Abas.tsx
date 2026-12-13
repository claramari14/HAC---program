import { useRef } from 'react';

type Aba<T extends string> = { id: T; rotulo: string };

/** Abas acessíveis (setas do teclado trocam de aba). */
export function Abas<T extends string>({ abas, ativa, onMudar, rotulo, compacta }: { abas: Aba<T>[]; ativa: T; onMudar: (id: T) => void; rotulo: string; compacta?: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tecla = (e: React.KeyboardEvent, i: number) => {
    const n = abas.length;
    const j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : null;
    if (j === null) return;
    e.preventDefault();
    onMudar(abas[j].id);
    refs.current[j]?.focus();
  };
  return (
    <div role="tablist" aria-label={rotulo} className="flex gap-0.5 rounded-2xl bg-areia p-1">
      {abas.map((a, i) => (
        <button key={a.id} ref={(el) => { refs.current[i] = el; }} role="tab" type="button" aria-selected={ativa === a.id}
          tabIndex={ativa === a.id ? 0 : -1} onClick={() => onMudar(a.id)} onKeyDown={(e) => tecla(e, i)}
          className={`min-w-0 flex-1 whitespace-nowrap rounded-xl font-medium transition ${compacta ? 'px-1.5 py-1.5 text-[13px]' : 'px-3 py-2.5 text-sm'} ${ativa === a.id ? 'bg-white text-acento-700 shadow-sm' : 'text-suave hover:text-tinta'}`}>
          {a.rotulo}
        </button>
      ))}
    </div>
  );
}
