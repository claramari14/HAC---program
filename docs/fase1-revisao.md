# Fase 1: motor e dados. Revisão endocrinológica

Simulador educativo. Ele não dá diagnóstico e não orienta tratamento.

## O que foi feito

- **Motor fisiológico** em `src/engine/`, em TypeScript puro e sem dependência da interface:
  - 45 hormônios, 21 saídas (exames e sinais) e 20 fatores de estilo de vida e de doença.
  - 197 regras, cada uma com texto em português, nível de evidência e fonte.
  - Das 197 regras, 145 são nível A, 45 nível B e 7 nível C.
- **Cálculo**: relaxação iterativa com amortecimento adaptativo.
  - Todos os 25 cenários convergem, em 34 a 90 iterações.
  - Cada valor fica dentro dos limites fisiológicos da sua variável.
- **Ciclo menstrual** com perfis por dia (referência: Stricker 2006).
  - A chance de ovulação é calculada a partir de cinco influências: GnRH, andrógenos, progesterona da adrenal, tireoide e estradiol.
- **Saídas do motor**:
  - "Por quê?": a cadeia causal de cada variável.
  - Achados, com mecanismo e com quando procurar atendimento.
  - Padrões, sempre na forma "padrão compatível com…".
  - Faixa de emergência.
  - Estado de cada órgão.
  - Nível de confiança.
- **Testes**: 55 testes com Vitest, todos passando (`npm test`). Eles cobrem toda a seção 10 e mais:
  - extremos de todos os fatores e de todos os hormônios;
  - existência de todas as regras usadas;
  - segurança do texto: nada de mg, nada de "você tem" e nada de "pare ou mude o remédio".
- **Resumo em texto** de três cenários: `npm run resumo`, gravado em `docs/fase1-resumo-cenarios.txt`.

## Regras incertas (nível C)

| Regra | Por que é incerta |
|---|---|
| Ocitocina acalma o eixo do estresse (`crh.ocitocina`) | Os dados em humanos são fracos. O efeito no modelo é pequeno. |
| Álcool pesado freia o GnRH (`gnrh.alcool`) | A direção é plausível, mas não se sabe a intensidade. |
| Ciclo fixado como "ausente" é tratado como parada hipotalâmica (`gnrh.cicloFixado`) | É uma simplificação: escolhemos a causa mais comum. |
| Índices de sono, humor, imunidade e inchaço | São índices de 0 a 100 criados para fins didáticos. Não existe exame de laboratório para eles. |
| Excesso de iodo reduz um pouco o T4 (efeito Wolff-Chaikoff) | Em pessoas saudáveis o efeito costuma ser passageiro. Aqui ele é modelado como leve e contínuo. |
| Intensidades em geral | A direção de cada efeito segue a literatura. Os números exatos são aproximados e foram calibrados para dar valores realistas nos cenários clássicos. |

Algumas regras de nível B merecem atenção na revisão:

- Na HAC clássica, a medula adrenal é menor e produz menos adrenalina.
- A progesterona e a 17-OH-progesterona disputam o receptor com a aldosterona no rim, o que aumenta a perda de sal.
- Muito açúcar leva a resistência à insulina.
- O sono afeta a glicose, a pressão e o apetite.
- Freios do GnRH por CRH, cortisol e leptina.

## Acréscimos em relação à especificação

1. **Função do córtex adrenal (fator "cortexAdrenal")**. Sem ela, a doença de Addison só poderia ser simulada fixando o cortisol em 0. Nesse caso os andrógenos da adrenal subiriam, o que não é realista.
2. **SHBG e testosterona livre**. Sem elas, a SOP e o efeito do anticoncepcional nos andrógenos não ficam realistas.
3. **Limiar renal da glicose (cerca de 180 mg/dL)**. Acima dele a glicose sai na urina. Isso evita valores absurdos no diabetes tipo 1 sem insulina.
4. **"Tratamento adequado" significa ajustado à necessidade**.
   - A hidrocortisona adequada na HAC é um pouco acima da produção normal, porque precisa frear o ACTH.
   - A fludrocortisona e a levotiroxina adequadas repõem o que falta.
   - A insulina adequada leva a glicose para perto de 95 mg/dL.
   - Nenhuma dose em mg aparece.
5. **Anticoncepcional mostra o cortisol total cerca de 1,6 vez maior**. O estrogênio sobe a CBG, a proteína que transporta o cortisol. O cortisol livre não muda.

## Limites conhecidos

- Excesso de insulina leva a glicose só até cerca de 60 mg/dL. A hipoglicemia grave por excesso de insulina fica subestimada.
- Na HAC com excesso de glicocorticoide, a glicose de jejum fica quase normal. Os ossos, os músculos e o ciclo já mostram o efeito.
- Na HAC tratada de forma adequada, o ciclo ainda aparece irregular (chance de ovulação de cerca de 58%). Isso combina com a literatura, mas o grau é aproximado.
- O modelo mostra um estado de equilíbrio. Ele não simula a evolução hora a hora, nem o ritmo do cortisol ao longo do dia.
