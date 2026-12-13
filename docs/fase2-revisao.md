# Fase 2: interface básica

Simulador educativo. Ele não dá diagnóstico e não orienta tratamento.

## O que foi feito

- **No computador:** três colunas.
  - Ajustes, com busca e as abas Hormônios, Estilo de vida, Enzimas, Tratamentos e Cenários.
  - Corpo: por enquanto uma lista de órgãos com a cor do status e os sinais vitais. A ilustração chega na Fase 3.
  - Relatório.
- **No celular:** os sinais vitais e os órgãos alterados aparecem em cima. Embaixo ficam as abas Ajustar, Relatório e Cenários, com sliders grandes.
- **Sliders:**
  - O centro é sempre o valor padrão.
  - A faixa normal é verde, abaixo dela é azul e acima é laranja ou vermelho.
  - Cada slider mostra o valor na unidade real e a porcentagem do padrão.
  - Botões "Zerar (ausência)" e "Padrão", e um ícone de informação com função, efeitos, evidência e fontes.
  - Um cadeado marca o hormônio fixado.
  - Os hormônios calculados se movem sozinhos, com animação.
- **Ciclo:** dia, duração, padrão (calculado ou fixado), fluxo e anticoncepcional.
- **Tratamentos:** só qualitativos ("não usa", "insuficiente", "adequada", "excessiva") e dose de estresse. Nenhuma dose em mg aparece.
- **Efeito no tempo:** "Semanas" ou "Horas". O modo "Horas" vale só para doença aguda, jejum e desidratação.
- **Cenários:** os 20 cenários da especificação (25 botões, contando as variações). Você também pode salvar e excluir os seus próprios cenários, guardados no aparelho com proteção contra erro.
- **Relatório básico:**
  - faixa de emergência;
  - resumo em uma frase;
  - lembretes, incluindo os da HAC;
  - achados por gravidade, com o mecanismo;
  - ciclo;
  - exames simulados com setas ↑ e ↓;
  - índices do corpo;
  - quando procurar um médico;
  - nível de confiança.
- **Segurança:**
  - tela de boas-vindas na primeira abertura;
  - rodapé fixo "Simulador educativo. Não faz diagnóstico e não substitui consulta médica.".
- **Testes:** 63 testes passando. São os 55 do motor e mais 8 da interface: escala dos sliders, validação dos dados salvos e formatação.

## Revisão endocrinológica desta fase

| Ponto | Decisão | Evidência |
|---|---|---|
| Faixas de referência | São aproximadas para mulheres de 20 a 30 anos. Estradiol, progesterona, LH e FSH mudam conforme a fase do ciclo. O relatório avisa que cada laboratório tem as próprias faixas. | A |
| "Padrão" de cada hormônio | É o valor do corpo padrão no **mesmo dia do ciclo**. Assim, a progesterona do dia 21 não aparece como "alta". | A |
| Fixar cortisol, T4 ou insulina com remédio em uso | O valor fixado é a **produção própria** do corpo; o remédio soma por cima. O slider avisa isso. | Simplificação (C) |
| "Zerar" um hormônio | Simula a glândula sem produzir aquele hormônio, e o resto do corpo responde. Alguns zeros não existem isolados na vida real. Exemplo: T3 zerado com T4 normal. | Simplificação (C) |
| Hormônios sem exame comum (CRH, TRH, GnRH, GHRH, dopamina e outros) | Aparecem como "× o normal", não em unidade de laboratório. | Simplificação (C) |
| Índices de sono, humor, imunidade e outros | Aparecem como "% do esperado", separados dos exames. O texto avisa que não são exames de laboratório. | C |

## Limites desta fase

- A lista de órgãos ocupa o lugar do corpo até a Fase 3.
- O botão "por quê?" com a cadeia causal, a seção de alimentação, a comparação com o padrão e a exportação chegam na Fase 4.
- O modo escuro e as animações mais elaboradas chegam na Fase 5.
