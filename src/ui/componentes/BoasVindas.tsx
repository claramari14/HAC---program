import { Dialogo } from './Dialogo';

export function BoasVindas({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  return (
    <Dialogo titulo="Boas-vindas ao Simulador Endócrino" aberto={aberto} onFechar={onFechar} largo>
      <div className="space-y-4 text-[15px] leading-relaxed text-tinta">
        <p>
          Aqui você explora como os hormônios conversam entre si no corpo de uma <strong>mulher de 24 anos</strong>.
          Mexa num hormônio, num hábito ou numa enzima e veja o que acontece com o resto do corpo, e por quê.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-emerald-50 p-3">
            <p className="mb-1 font-semibold text-emerald-900">O que ele faz</p>
            <ul className="ml-4 list-disc space-y-1 text-[14px] text-emerald-950">
              <li>Mostra como uma mudança se espalha pelo corpo.</li>
              <li>Explica o mecanismo em linguagem simples.</li>
              <li>Mostra com que quadro o padrão se parece.</li>
              <li>Mostra sinais de alerta e quando procurar um médico.</li>
            </ul>
          </div>
          <div className="rounded-2xl bg-rose-50 p-3">
            <p className="mb-1 font-semibold text-rose-900">O que ele não faz</p>
            <ul className="ml-4 list-disc space-y-1 text-[14px] text-rose-950">
              <li>Não faz diagnóstico.</li>
              <li>Não sugere dose de remédio.</li>
              <li>Não sugere parar ou mudar um tratamento.</li>
              <li>Não substitui a consulta médica.</li>
            </ul>
          </div>
        </div>
        <p className="text-[14px] text-suave">
          Os números são aproximados: a direção dos efeitos vem da fisiologia consolidada, mas a intensidade varia de pessoa para pessoa.
        </p>
        <button type="button" className="botao-primario w-full justify-center py-3 text-base" onClick={onFechar}>
          Entendi, quero começar
        </button>
      </div>
    </Dialogo>
  );
}
