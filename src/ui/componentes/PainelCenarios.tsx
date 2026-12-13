import { useState } from 'react';
import { CENARIOS, type Entrada } from '../../engine';
import { gravar, ler } from '../armazenamento';
import { sanitizarEntrada } from '../entrada';
import type { Simulador } from '../useSimulador';
import { IconeLixo, IconeSalvar } from './Icones';
import { GrupoTitulo } from './Sliders';

type Salvo = { id: string; nome: string; criadoEm: string; entrada: Entrada };
const CHAVE = 'cenariosSalvos:v1';

function lerSalvos(): Salvo[] {
  const bruto = ler<unknown>(CHAVE, []);
  if (!Array.isArray(bruto)) return [];
  return bruto
    .filter((s): s is Salvo => !!s && typeof s === 'object' && typeof (s as Salvo).nome === 'string' && typeof (s as Salvo).id === 'string')
    .map((s) => ({ ...s, entrada: sanitizarEntrada(s.entrada) }));
}

export function PainelCenarios({ sim, onAplicado }: { sim: Simulador; onAplicado?: () => void }) {
  const [salvos, setSalvos] = useState<Salvo[]>(lerSalvos);
  const [nome, setNome] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);

  const salvar = () => {
    const n = nome.trim() || `Meu cenário ${salvos.length + 1}`;
    const novo: Salvo = { id: `${Date.now()}`, nome: n.slice(0, 60), criadoEm: new Date().toISOString(), entrada: sim.entrada };
    const lista = [novo, ...salvos].slice(0, 30);
    setSalvos(lista);
    setNome('');
    setAviso(gravar(CHAVE, lista) ? `"${novo.nome}" foi salvo neste aparelho.` : 'Não foi possível salvar neste navegador (o armazenamento está bloqueado ou cheio).');
  };
  const excluir = (id: string) => {
    const lista = salvos.filter((s) => s.id !== id);
    setSalvos(lista);
    gravar(CHAVE, lista);
  };

  return (
    <section aria-label="Cenários">
      <GrupoTitulo titulo="Cenários prontos" descricao="Cada cenário posiciona os controles e mostra uma explicação curta. Depois, você pode mexer à vontade." />
      <ul className="space-y-2">
        {CENARIOS.map((c) => {
          const ativo = sim.cenarioAtivo === c.id;
          return (
            <li key={c.id}>
              <button type="button" onClick={() => { sim.aplicar(c.entrada, c.id); onAplicado?.(); }} aria-pressed={ativo}
                className={`w-full rounded-2xl border p-3 text-left transition ${ativo ? 'border-acento-400 bg-acento-50 shadow-sm' : 'border-borda bg-white hover:border-acento-200'}`}>
                <span className="flex items-baseline gap-2">
                  <span className="text-[12px] font-semibold tabular-nums text-acento-600">{c.grupo}</span>
                  <span className="text-[15px] font-medium text-tinta">{c.nome}</span>
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-suave">{c.descricao}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <GrupoTitulo titulo="Meus cenários" descricao="Salve a combinação atual para voltar a ela depois. Fica guardado só neste aparelho." />
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="nome-cenario">Nome do cenário</label>
        <input id="nome-cenario" className="campo flex-1" placeholder="Nome do cenário" value={nome} maxLength={60}
          onChange={(e) => setNome(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && salvar()} />
        <button type="button" className="botao-primario" onClick={salvar}><IconeSalvar /> Salvar</button>
      </div>
      {aviso && <p className="mt-2 text-[13px] text-suave" role="status">{aviso}</p>}
      {salvos.length > 0 && (
        <ul className="mt-3 space-y-2">
          {salvos.map((s) => (
            <li key={s.id} className="flex items-center gap-2 rounded-2xl border border-borda bg-white p-2 pl-3">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { sim.aplicar(s.entrada); onAplicado?.(); }}>
                <span className="block truncate text-[15px] font-medium text-tinta">{s.nome}</span>
                <span className="block text-[12px] text-suave">{new Date(s.criadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </button>
              <button type="button" className="botao-icone" onClick={() => excluir(s.id)} aria-label={`Excluir ${s.nome}`}><IconeLixo /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
