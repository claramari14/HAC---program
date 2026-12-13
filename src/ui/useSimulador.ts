import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  simular,
  normalizarEntrada,
  CENARIOS,
  VARIAVEIS,
  PADRAO_FATORES,
  type Entrada,
  type EntradaParcial,
  type Tratamentos,
  type EntradaCiclo,
  type Modo,
  type Resultado,
} from '../engine';
import { gravar, ler } from './armazenamento';
import { sanitizarEntrada } from './entrada';

const CHAVE_ENTRADA = 'entrada:v1';
const CHAVE_CENARIO = 'cenarioAtivo:v1';

export type Simulador = ReturnType<typeof useSimulador>;

export function useSimulador() {
  const [entrada, setEntrada] = useState<Entrada>(() => sanitizarEntrada(ler(CHAVE_ENTRADA, null)));
  const [cenarioAtivo, setCenarioAtivo] = useState<string | null>(() => {
    const id = ler<string | null>(CHAVE_CENARIO, null);
    return id && CENARIOS.some((c) => c.id === id) ? id : null;
  });

  // O cálculo usa um valor "adiado": enquanto o dedo arrasta, a interface
  // continua fluida e o relatório acompanha logo em seguida.
  const adiada = useDeferredValue(entrada);
  const resultado: Resultado = useMemo(() => simular(adiada), [adiada]);
  const calculando = adiada !== entrada;

  // Corpo padrão no mesmo dia do ciclo: é a referência do "% do padrão".
  const { dia, duracao } = entrada.ciclo;
  const padrao: Resultado = useMemo(() => simular({ ciclo: { dia, duracao } }), [dia, duracao]);

  useEffect(() => {
    const t = setTimeout(() => {
      gravar(CHAVE_ENTRADA, entrada);
      gravar(CHAVE_CENARIO, cenarioAtivo);
    }, 300);
    return () => clearTimeout(t);
  }, [entrada, cenarioAtivo]);

  const mudar = useCallback((f: (e: Entrada) => Entrada) => {
    setEntrada((e) => f(e));
    setCenarioAtivo(null);
  }, []);

  /** Fixa um hormônio no valor real dado (a usuária assume o controle dele). */
  const fixar = useCallback(
    (id: string, valorReal: number) => {
      const v = VARIAVEIS[id];
      const k = v.escala === 'relativa' ? v.referencia.centro : 1;
      mudar((e) => ({ ...e, fixados: { ...e.fixados, [id]: valorReal / k } }));
    },
    [mudar],
  );

  /** Solta um hormônio: o corpo volta a calculá-lo. */
  const soltar = useCallback(
    (id: string) =>
      mudar((e) => {
        const { [id]: _, ...resto } = e.fixados;
        return { ...e, fixados: resto };
      }),
    [mudar],
  );

  const mudarFator = useCallback(
    (id: string, x: number) => mudar((e) => ({ ...e, fatores: { ...e.fatores, [id]: x } })),
    [mudar],
  );

  const restaurarFator = useCallback(
    (id: string) =>
      mudar((e) => {
        const { [id]: _, ...resto } = e.fatores;
        return { ...e, fatores: resto };
      }),
    [mudar],
  );

  const mudarTratamento = useCallback(
    <K extends keyof Tratamentos>(k: K, x: Tratamentos[K]) => mudar((e) => ({ ...e, tratamentos: { ...e.tratamentos, [k]: x } })),
    [mudar],
  );

  const mudarCiclo = useCallback(
    (c: Partial<EntradaCiclo>) =>
      mudar((e) => {
        const ciclo = { ...e.ciclo, ...c };
        ciclo.dia = Math.min(ciclo.dia, ciclo.duracao);
        return { ...e, ciclo };
      }),
    [mudar],
  );

  const mudarModo = useCallback((modo: Modo) => mudar((e) => ({ ...e, modo })), [mudar]);

  const aplicar = useCallback((parcial: EntradaParcial, idCenario: string | null = null) => {
    setEntrada(sanitizarEntrada(normalizarEntrada(parcial)));
    setCenarioAtivo(idCenario);
  }, []);

  const voltarAoPadrao = useCallback(() => aplicar({}, null), [aplicar]);

  /** Valor do fator em uso (o padrão quando a usuária não mexeu). */
  const fator = useCallback((id: string) => entrada.fatores[id] ?? PADRAO_FATORES[id], [entrada.fatores]);

  return {
    entrada,
    resultado,
    padrao,
    calculando,
    cenarioAtivo,
    fator,
    fixar,
    soltar,
    mudarFator,
    restaurarFator,
    mudarTratamento,
    mudarCiclo,
    mudarModo,
    aplicar,
    voltarAoPadrao,
  };
}
