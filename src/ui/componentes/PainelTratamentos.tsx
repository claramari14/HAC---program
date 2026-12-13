import type { NivelInsulina, NivelTratamento, Tratamentos } from '../../engine';
import type { Simulador } from '../useSimulador';
import { GrupoTitulo } from './Sliders';

const NIVEIS: { id: NivelTratamento; rotulo: string }[] = [
  { id: 'ausente', rotulo: 'Não usa' },
  { id: 'insuficiente', rotulo: 'Insuficiente' },
  { id: 'adequada', rotulo: 'Adequada' },
  { id: 'excessiva', rotulo: 'Excessiva' },
];
const NIVEIS_INSULINA: { id: NivelInsulina; rotulo: string }[] = [
  { id: 'ausente', rotulo: 'Não usa' },
  { id: 'adequada', rotulo: 'Adequada' },
  { id: 'excessiva', rotulo: 'Excessiva' },
];

const REMEDIOS: { id: 'hidrocortisona' | 'fludrocortisona' | 'levotiroxina'; nome: string; texto: string }[] = [
  { id: 'hidrocortisona', nome: 'Hidrocortisona', texto: 'Repõe o cortisol (glicocorticoide). Usada na HAC e na insuficiência adrenal.' },
  { id: 'fludrocortisona', nome: 'Fludrocortisona', texto: 'Faz o papel da aldosterona: ajuda o rim a segurar sal e água.' },
  { id: 'levotiroxina', nome: 'Levotiroxina', texto: 'Repõe o T4 quando a tireoide produz pouco.' },
];

function Opcoes<T extends string>({ nome, opcoes, valor, onMudar }: { nome: string; opcoes: { id: T; rotulo: string }[]; valor: T; onMudar: (x: T) => void }) {
  return (
    <div role="radiogroup" aria-label={nome} className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
      {opcoes.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={valor === o.id} onClick={() => onMudar(o.id)}
          className={`opcao ${valor === o.id ? 'opcao-ativa' : ''}`}>{o.rotulo}</button>
      ))}
    </div>
  );
}

export function PainelTratamentos({ sim }: { sim: Simulador }) {
  const t = sim.entrada.tratamentos;
  const mudar = <K extends keyof Tratamentos>(k: K, x: Tratamentos[K]) => sim.mudarTratamento(k, x);
  return (
    <section aria-label="Tratamentos">
      <GrupoTitulo titulo="Tratamentos"
        descricao='O simulador só mostra o tratamento de forma qualitativa. "Adequada" é a reposição que o endocrinologista ajusta para cada pessoa. Nunca aparecem doses em miligramas.' />
      <div className="space-y-3">
        {REMEDIOS.map((r) => (
          <div key={r.id} className="rounded-2xl border border-borda bg-white p-3">
            <p className="text-[15px] font-medium text-tinta">{r.nome}</p>
            <p className="text-[13px] text-suave">{r.texto}</p>
            <Opcoes nome={r.nome} opcoes={NIVEIS} valor={t[r.id]} onMudar={(x) => mudar(r.id, x)} />
            {r.id === 'hidrocortisona' && t.hidrocortisona !== 'ausente' && (
              <label className="mt-3 flex cursor-pointer items-start gap-3 border-t border-borda pt-3">
                <input type="checkbox" className="interruptor mt-0.5" checked={t.doseEstresse} onChange={(e) => mudar('doseEstresse', e.target.checked)} />
                <span>
                  <span className="block text-[15px] font-medium text-tinta">Dose de estresse em dia de doença</span>
                  <span className="block text-[13px] text-suave">
                    Em febre, vômito, infecção ou cirurgia, a dose de estresse segue o plano escrito do endocrinologista.
                    Vômitos que impedem tomar o remédio exigem atendimento de emergência.
                  </span>
                </span>
              </label>
            )}
          </div>
        ))}
        <div className="rounded-2xl border border-borda bg-white p-3">
          <p className="text-[15px] font-medium text-tinta">Insulina</p>
          <p className="text-[13px] text-suave">Repõe a insulina quando o pâncreas não produz (diabetes tipo 1).</p>
          <Opcoes nome="Insulina" opcoes={NIVEIS_INSULINA} valor={t.insulina} onMudar={(x) => mudar('insulina', x)} />
        </div>
        <p className="px-1 text-[12px] leading-snug text-suave">
          Qualquer mudança de remédio é decidida só com o médico. Aqui você vê o efeito no corpo, para entender, não para ajustar o próprio tratamento.
        </p>
      </div>
    </section>
  );
}
