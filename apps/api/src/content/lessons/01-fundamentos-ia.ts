import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'fundamentos-ia',
  title: 'Como a IA generativa funciona',
  topic: 'Fundamentos de IA',
  objective:
    'Explicar em linguagem simples como a IA generativa produz textos e identificar onde ela ajuda e onde não deve decidir no recrutamento.',
  minutes: 12,
  levels: ['BEGINNER', 'INTERMEDIATE'],
  competencies: ['fundamentos'],
  explanation: `### O que é IA generativa

Inteligência artificial é o nome dado a sistemas que realizam tarefas que associamos à inteligência humana, como reconhecer padrões, interpretar textos e fazer previsões. A **IA generativa** é a parte da IA que **cria conteúdo novo**: textos, resumos, listas e imagens, a partir de uma instrução. ChatGPT, Gemini, Claude e Copilot são exemplos de ferramentas desse tipo.

### Como ela gera um texto

Por trás dessas ferramentas existe um **grande modelo de linguagem (LLM)**, treinado com enormes volumes de texto. Ele aprendeu padrões da língua e, a cada passo, calcula qual é a continuação mais provável para o texto que recebeu. Esse cálculo se repete até a resposta ficar pronta.

Três consequências práticas:

1. **Ela não conhece a sua empresa.** Usa apenas o que está no seu pedido (o prompt) e o que aprendeu no treinamento.
2. **Fluência não é garantia de verdade.** A resposta pode soar segura e conter dados inventados. Isso se chama **alucinação**.
3. **As respostas variam.** A mesma pergunta pode gerar textos diferentes.

### Onde ajuda e onde não deve decidir

| A IA ajuda bem | Exige cuidado ou não deve ser usada |
|---|---|
| Rascunhar vagas, e-mails e roteiros | Decidir quem é aprovado ou reprovado |
| Resumir anotações sem dados pessoais | Tirar conclusões sobre a personalidade de alguém |
| Revisar a linguagem de um texto | Informar números, leis ou salários sem fonte |

> Regra de ouro: use a IA para **acelerar o trabalho**, nunca para **terceirizar o julgamento**.`,
  beginnerNote: `### Um estagiário muito rápido

Pense na IA como um **estagiário que leu milhões de textos**, mas nunca trabalhou na sua empresa. Ele escreve bem, conhece vários formatos de documento e entrega em segundos. Mas não sabe nada sobre a empresa se você não contar, às vezes preenche lacunas chutando com confiança e sempre precisa de alguém que revise o trabalho.

Também ajuda lembrar do corretor do celular: quando você digita "Bom", ele sugere "dia". A IA faz algo parecido, só que em escala muito maior, construindo parágrafos inteiros a partir do que você escreveu.`,
  advancedNote: `### Tokens, contexto e temperatura

- O texto é processado em **tokens**, pedaços de palavras. Custos e limites de tamanho são medidos em tokens.
- A **janela de contexto** é tudo o que o modelo enxerga em uma conversa. O que ficou fora dela não existe para ele, e informações no meio de textos muito longos tendem a ser menos aproveitadas.
- A **temperatura** controla a variação. Valores baixos deixam a resposta mais previsível, o que ajuda a extrair dados. Valores altos ajudam a gerar alternativas.
- Muitos modelos têm **data de corte** de conhecimento e podem desconhecer mudanças recentes, como novas regras trabalhistas.
- Ferramentas corporativas podem combinar o modelo com documentos internos. Isso reduz, mas não elimina, respostas inventadas.`,
  example: `### O mesmo modelo, dois resultados

**Pedido sem contexto:**

~~~
Escreva perguntas para uma entrevista.
~~~

Resultado típico: perguntas genéricas como "Fale sobre você" e "Quais são seus pontos fortes?". Servem para qualquer vaga e, por isso, pouco ajudam na sua.

**Pedido com contexto:**

~~~
Sou recrutadora em uma empresa de logística fictícia. Preciso de
6 perguntas comportamentais para entrevistar candidaturas a
Supervisor(a) de Operações, com foco em gestão de equipes em
turnos e resolução de problemas sob pressão. Indique qual
competência cada pergunta avalia.
~~~

Resultado típico: perguntas sobre conflitos entre turnos, atrasos e decisões rápidas, já ligadas a competências.

A ferramenta é a mesma. O que mudou foi o **contexto** que ela recebeu. E nenhum dado pessoal de candidato foi necessário.`,
  caseStudy: `### A rotina de Rafael, recrutador da Aurora Alimentos (empresa fictícia)

Rafael cuida de 8 vagas ao mesmo tempo, de auxiliar de produção a coordenador de qualidade. Em uma semana típica ele:

- recebe anotações soltas dos gestores e precisa transformá-las em descrições de vaga
- responde dúvidas frequentes de candidatos sobre etapas, horários e benefícios
- prepara roteiros de entrevista, porque os gestores dizem que as entrevistas não seguem padrão
- envia retornos a candidatos não aprovados, muitas vezes com atraso
- monta toda sexta-feira um relatório com o status das vagas para a diretoria
- decide, junto com os gestores, quais finalistas recebem proposta.

O gerente de RH perguntou a Rafael onde a IA generativa poderia ajudar nessa rotina e onde ela não deveria entrar.`,
  exercise: {
    kind: 'ANSWER',
    task: `Com base na rotina de Rafael, responda:

1. Escolha **três tarefas** em que a IA generativa poderia ajudar. Para cada uma, diga o que a IA faria, qual seria o ganho e que revisão humana seria necessária.
2. Indique **uma tarefa** que não deve ser delegada à IA e explique por quê.
3. Cite **uma limitação** da IA que Rafael precisa ter em mente ao revisar os textos gerados.`,
    beginnerSteps: [
      'Liste as tarefas da rotina de Rafael.',
      'Marque as que envolvem principalmente escrever ou organizar texto.',
      'Para três delas, complete a frase: a IA faria X, o ganho seria Y, Rafael revisaria Z.',
      'Encontre a tarefa que envolve decidir sobre pessoas e explique por que ela fica com humanos.',
    ],
    advancedChallenge:
      'Proponha um indicador simples para medir se a IA trouxe ganho em uma das tarefas, como o tempo médio de resposta a candidatos, e um risco que precisaria ser monitorado junto com ele.',
    placeholder: 'Ex.: 1) Descrições de vaga: a IA transforma as anotações do gestor em um rascunho. Ganho: ... Revisão: ...',
    criteria: [
      {
        key: 'compreensao',
        name: 'Compreensão da IA generativa',
        description: 'Associa a IA a tarefas de produzir e organizar texto e cita uma limitação real, como alucinação ou falta de contexto.',
        weight: 2,
      },
      {
        key: 'aplicacao',
        name: 'Aplicação à rotina',
        description: 'Usa tarefas concretas da rotina de Rafael e explica o ganho de cada uma.',
        weight: 2,
      },
      {
        key: 'supervisao_humana',
        name: 'Supervisão humana',
        description: 'Indica a revisão necessária em cada uso e mantém a escolha dos finalistas com pessoas.',
        weight: 3,
      },
      {
        key: 'clareza',
        name: 'Clareza',
        description: 'Organiza a resposta por tarefa, com linguagem objetiva.',
        weight: 1,
      },
    ],
    reference: `**1. Descrições de vaga.** A IA transforma as anotações do gestor em um rascunho com responsabilidades e requisitos. Ganho: tempo e padronização. Revisão: validar os requisitos com o gestor, cortar exigências desnecessárias e checar a linguagem inclusiva.

**2. Dúvidas frequentes de candidatos.** A IA redige respostas modelo sobre etapas e horários. Ganho: respostas rápidas e consistentes. Revisão: conferir se as informações batem com a política real, porque a IA pode inventar benefícios.

**3. Roteiros de entrevista.** A IA sugere perguntas comportamentais ligadas a competências. Ganho: entrevistas padronizadas e mais justas. Revisão: checar se as perguntas são relevantes e não invadem a vida pessoal.

**Tarefa que não deve ser delegada:** escolher os finalistas que recebem proposta. É um julgamento sobre pessoas, com responsabilidade legal e ética. A IA pode, no máximo, organizar evidências já anonimizadas.

**Limitação a lembrar:** a IA gera o texto mais provável, não o verdadeiro. Ela pode inventar dados com tom confiante e não conhece a Aurora se Rafael não informar o contexto.`,
    keywords: ['descri', 'vaga', 'roteiro', 'entrevista', 'retorno', 'revis', 'humana', 'decis', 'finalista', 'ganho', 'tempo', 'alucina', 'invent', 'gestor', 'contexto'],
  },
};

export default lesson;
