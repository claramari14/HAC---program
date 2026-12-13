import { fonte, referenciaAtual, type Entrada, type Variable } from '../../engine';
import { fmtComUnidade } from '../formato';
import { Dialogo } from './Dialogo';

const NOME_EVIDENCIA = {
  A: 'A: fisiologia consolidada',
  B: 'B: boa evidência, intensidade variável',
  C: 'C: simplificação do modelo ou evidência fraca',
} as const;

export function InfoVariavel({ variavel: v, entrada, onFechar }: { variavel: Variable | null; entrada: Entrada; onFechar: () => void }) {
  if (!v) return null;
  const ref = referenciaAtual(v.id, entrada);
  return (
    <Dialogo titulo={v.nome} aberto onFechar={onFechar}>
      <p className="text-sm text-suave">{v.glandula}</p>
      <p className="mt-3 leading-relaxed text-tinta">{v.funcao}</p>
      <dl className="mt-4 space-y-3 text-sm">
        {v.categoria !== 'tratamento' && (
          <div>
            <dt className="font-semibold text-tinta">Faixa de referência</dt>
            <dd className="text-suave">
              {v.unidade === 'relativo'
                ? 'Não é medido no laboratório comum. O simulador mostra o nível em relação ao normal (1× = normal).'
                : `${fmtComUnidade(ref.min, v.unidade)} a ${fmtComUnidade(ref.max, v.unidade)}`}
              {v.referenciaPorFase && ' (muda conforme a fase do ciclo)'}
            </dd>
          </div>
        )}
        {v.efeitoAlto.length > 0 && (
          <div>
            <dt className="font-semibold text-tinta">Quando está alto</dt>
            <dd><ul className="ml-4 list-disc text-suave">{v.efeitoAlto.map((t) => <li key={t}>{t}</li>)}</ul></dd>
          </div>
        )}
        {v.efeitoBaixo.length > 0 && (
          <div>
            <dt className="font-semibold text-tinta">Quando está baixo</dt>
            <dd><ul className="ml-4 list-disc text-suave">{v.efeitoBaixo.map((t) => <li key={t}>{t}</li>)}</ul></dd>
          </div>
        )}
        {v.explicacaoAusencia && (
          <div>
            <dt className="font-semibold text-tinta">Se estiver ausente</dt>
            <dd className="text-suave">{v.explicacaoAusencia}</dd>
          </div>
        )}
        <div>
          <dt className="font-semibold text-tinta">Nível de evidência</dt>
          <dd className="text-suave">{NOME_EVIDENCIA[v.nivelEvidencia]}</dd>
        </div>
        {v.fontes.length > 0 && (
          <div>
            <dt className="font-semibold text-tinta">Fontes</dt>
            <dd><ul className="ml-4 list-disc text-[13px] text-suave">{v.fontes.map((f) => <li key={f}>{fonte(f)}</li>)}</ul></dd>
          </div>
        )}
      </dl>
    </Dialogo>
  );
}
