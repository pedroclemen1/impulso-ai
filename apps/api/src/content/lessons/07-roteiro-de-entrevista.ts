import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'roteiro-de-entrevista',
  title: 'Preparação de entrevistas estruturadas',
  topic: 'Preparação de entrevistas',
  objective: 'Elaborar, com apoio da IA, um roteiro de entrevista estruturada com perguntas comportamentais e escala de avaliação.',
  minutes: 12,
  levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  competencies: ['recrutamento'],
  explanation: `### Por que estruturar a entrevista

Entrevistas sem roteiro dependem muito de impressões iniciais, afinidade e estereótipos. Na **entrevista estruturada**, todas as pessoas candidatas recebem as mesmas perguntas, na mesma ordem, e são avaliadas pelos mesmos critérios, definidos antes da conversa. O resultado é um processo mais justo e comparável.

### Do perfil da vaga às perguntas

1. **Escolha de 3 a 5 competências** essenciais para a vaga, validadas com o gestor.
2. **Escreva uma pergunta por competência.** Perguntas comportamentais pedem uma situação real ("Conte sobre uma vez em que..."). Perguntas situacionais pedem uma reação a um cenário ("O que você faria se...").
3. **Padronize os aprofundamentos**, como "Qual foi exatamente o seu papel?" e "Qual foi o resultado?".
4. **Crie uma escala de 1 a 5 com âncoras**, em que cada nota descreve um comportamento observável. Assim, a nota 3 significa a mesma coisa para todos os entrevistadores.

### Onde a IA ajuda

A IA é rápida para sugerir perguntas, aprofundamentos e descritores de escala a partir do perfil da vaga. O seu papel é **selecionar, ajustar e validar**: conferir se cada pergunta tem relação com a função e se nenhuma é inadequada.

### O que nunca perguntar

Idade, estado civil, filhos, gravidez, religião, orientação sexual, posição política, origem e saúde sem relação com a função. Coloque essa proibição no prompt e revise o resultado mesmo assim.`,
  beginnerNote: `### Perguntas que pedem histórias

Uma pergunta como "Você trabalha bem em equipe?" quase sempre recebe um "sim". Já "Conte sobre uma vez em que houve um conflito no seu time e o que você fez" pede uma **história real**, e histórias trazem evidências.

A IA é ótima para transformar competências em perguntas desse tipo. Seu trabalho é escolher as melhores, cortar as repetidas e garantir que todas sejam adequadas.`,
  advancedNote: `### Calibração e consistência

Um roteiro bem escrito ainda pode gerar notas diferentes entre entrevistadores. Antes de usar a escala, faça uma **sessão de calibração**: os entrevistadores avaliam duas ou três respostas fictícias (a IA pode gerá-las) e comparam as notas. Divergências grandes indicam descritores ambíguos.

Durante as entrevistas, cada pessoa registra a **evidência antes da nota** e avalia individualmente, antes de discutir com os demais. Isso reduz o **efeito halo** (uma boa resposta contamina as outras notas), o **efeito manada** e o **viés de contraste** (comparar com o candidato anterior em vez de com a escala).`,
  example: `### Um prompt para gerar o roteiro

~~~
Atue como especialista em seleção por competências.
Vaga fictícia: Analista de Planejamento de Produção Pleno em uma
indústria de alimentos.
Competências validadas com o gestor: planejamento, análise de
dados, comunicação com outras áreas e resolução de problemas.
Objetivo: para cada competência, crie 1 pergunta comportamental
e 2 perguntas de aprofundamento.
Restrições: nada sobre vida pessoal, idade, família, saúde ou
religião. Linguagem clara.
Formato: tabela Competência | Pergunta | Aprofundamentos.
~~~

**Revisão da recrutadora:** ela conferiu com o gestor se a pergunta de resolução de problemas refletia situações reais da fábrica, removeu duas perguntas parecidas e só então levou o roteiro para a entrevista.`,
  caseStudy: `### Vaga fictícia: Coordenador(a) de Atendimento

A **Clínica Vida Plena** (empresa fictícia) é uma rede de 8 clínicas médicas. A pessoa contratada vai coordenar **15 atendentes** de recepção e call center.

**Desafios atuais apontados pelo gerente de operações:**

- filas nos horários de pico
- reclamações de pacientes sobre o tempo de espera
- alta rotatividade da equipe de atendimento

**Competências que o gerente considera essenciais:** liderança de equipe, gestão de indicadores de atendimento e resolução de conflitos com pacientes.

As entrevistas terão 45 minutos e serão conduzidas pela recrutadora e pelo gerente de operações, que hoje fazem perguntas diferentes a cada candidato e têm dificuldade para comparar as pessoas no final.`,
  exercise: {
    kind: 'PROMPT',
    task: `Escreva o prompt que você enviaria a uma ferramenta de IA para gerar o **primeiro rascunho do roteiro de entrevista estruturada** da vaga do estudo de caso.

Seu prompt deve indicar o contexto da vaga, as competências, o tipo e a quantidade de perguntas, os aprofundamentos, uma escala de 1 a 5 com âncoras comportamentais e as restrições necessárias.`,
    beginnerSteps: [
      'Defina o papel que a IA deve assumir.',
      'Descreva a vaga, o tamanho da equipe e os desafios da clínica.',
      'Liste as três competências e peça uma pergunta comportamental e um aprofundamento para cada uma.',
      'Peça uma escala de 1 a 5 com âncoras para pelo menos uma competência.',
      'Proíba perguntas pessoais e indique o formato em tabela.',
    ],
    advancedChallenge:
      'Peça também duas respostas fictícias de candidatos (uma fraca e uma forte) para calibrar os entrevistadores, e inclua a orientação de registrar a evidência antes de atribuir a nota.',
    placeholder: 'Ex.: Atue como especialista em seleção por competências. Contexto: ...',
    criteria: [
      {
        key: 'contexto_vaga',
        name: 'Contexto da vaga',
        description: 'O prompt informa a vaga, o tamanho da equipe e os desafios da clínica.',
        weight: 2,
      },
      {
        key: 'competencias_perguntas',
        name: 'Competências e perguntas',
        description: 'Pede perguntas comportamentais com aprofundamento para competências ligadas aos desafios da vaga.',
        weight: 3,
      },
      {
        key: 'escala_formato',
        name: 'Escala e formato',
        description: 'Pede uma escala com âncoras comportamentais observáveis e um formato fácil de usar durante a entrevista.',
        weight: 2,
      },
      {
        key: 'perguntas_adequadas',
        name: 'Perguntas adequadas',
        description: 'Proíbe perguntas sobre vida pessoal e características protegidas e prevê a revisão humana do roteiro.',
        weight: 2,
      },
    ],
    reference: `~~~
Atue como especialista em seleção por competências.

Contexto: a Clínica Vida Plena (empresa fictícia) tem 8 unidades
e vai contratar um(a) Coordenador(a) de Atendimento para liderar
15 atendentes de recepção e call center. Desafios atuais: filas
nos horários de pico, reclamações sobre tempo de espera e alta
rotatividade da equipe. A entrevista dura 45 minutos.

Objetivo: criar um roteiro de entrevista estruturada para as
competências liderança de equipe, gestão de indicadores de
atendimento e resolução de conflitos com pacientes.

Para cada competência: 1 pergunta comportamental no formato
"Conte sobre uma situação em que..." e 2 perguntas de
aprofundamento sobre o papel da pessoa e o resultado obtido.
Para resolução de conflitos, crie uma escala de 1 a 5 com
descritores de comportamentos observáveis em cada nota.

Restrições: nenhuma pergunta sobre idade, estado civil, filhos,
gravidez, saúde, religião, origem ou vida pessoal. Não use
critérios subjetivos como postura ou energia. Linguagem clara.

Formato: tabela Competência | Pergunta | Aprofundamentos, seguida
da tabela Nota | Descritor.
~~~

Antes de usar, a recrutadora revisa as perguntas e valida a escala com o gerente de operações.`,
    keywords: [
      'competência',
      'comportamental',
      'aprofund',
      'escala',
      'âncora',
      'tabela',
      'liderança',
      'conflito',
      'indicador',
      'vida pessoal',
      'idade',
      'gestor',
      'revis',
      'evidência',
    ],
  },
};

export default lesson;
