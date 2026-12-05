import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'anatomia-do-prompt',
  title: 'Anatomia de um bom prompt',
  topic: 'Elaboração de prompts',
  objective: 'Estruturar um prompt com papel, contexto, objetivo, restrições e formato de saída para tarefas de RH.',
  minutes: 12,
  levels: ['BEGINNER', 'INTERMEDIATE'],
  competencies: ['prompts'],
  explanation: `### Um prompt é um briefing

A IA responde apenas com base no que recebe. Um prompt bem construído funciona como um bom briefing para alguém competente que não conhece a sua empresa.

### Os elementos de um bom prompt

| Elemento | Pergunta que responde | Exemplo |
|---|---|---|
| **Papel** | Quem a IA deve ser? | "Atue como especialista em treinamento corporativo." |
| **Contexto** | Qual é a situação? | "Rede fictícia de farmácias, 30 lojas, expansão no Nordeste." |
| **Objetivo** | O que você quer e para quê? | "Criar um plano de integração da primeira semana." |
| **Restrições** | O que deve ou não acontecer? | "Até 300 palavras, sem inventar benefícios." |
| **Formato** | Como a resposta deve vir? | "Tabela com dia, atividade e responsável." |

Nem todo pedido precisa dos cinco, mas **contexto** e **objetivo** quase sempre fazem diferença.

### Contexto não é dado pessoal

Contexto é o que a IA não tem como adivinhar: segmento e porte da empresa, cargo e senioridade, público que vai ler, ferramentas usadas e tom de comunicação. Para isso você não precisa de nomes, CPF ou currículos.

### Restrições que valem quase sempre

- **Tamanho**: "até 200 palavras", "no máximo 6 itens".
- **Tom**: "acolhedor e profissional".
- **Fidelidade**: "use apenas as informações abaixo e escreva a confirmar quando faltar algo".
- **Conteúdo proibido**: "não mencione idade, gênero ou aparência".

### Uma fórmula para começar

> **Papel + Contexto + Objetivo + Restrições + Formato**

Use a fórmula como ponto de partida, não como regra rígida. A pergunta que resume tudo é: **se eu entregasse este pedido a uma pessoa competente de fora da empresa, ela teria o que precisa?**`,
  beginnerNote: `### Como um pedido a um colega novo

Quando um gestor pede "preciso de alguém para o time", você faz perguntas antes de abrir a vaga: qual cargo, qual nível, presencial ou remoto? Com a IA é igual, só que **ela não faz essas perguntas sozinha**. Antes de escrever, responda mentalmente:

1. **O que** eu quero que seja produzido?
2. **Para quem** é esse conteúdo?
3. **O que** a IA precisa saber sobre a situação?
4. **Como** quero receber a resposta?

Se o seu pedido responde a essas quatro perguntas, você já escreve prompts melhores do que a maioria das pessoas.`,
  advancedNote: `### Separe instruções de dados

Em prompts mais longos, organize três blocos: **instruções** (papel, regras e tom), **tarefa** (o que fazer agora) e **dados de entrada** (o material a ser processado). Delimite os dados com marcadores, como "### ANOTAÇÕES DO GESTOR ###". Isso reduz o risco de a IA confundir dados com instruções, inclusive quando um texto colado contém comandos maliciosos, problema conhecido como *prompt injection*.

Outra prática útil é declarar o **critério de qualidade**: "o plano deve permitir que a pessoa saiba exatamente o que fará em cada dia". Quando a IA conhece o critério, tende a orientar a resposta para ele.`,
  example: `### Antes e depois

**Prompt fraco:**

~~~
Faça um comunicado sobre a pesquisa de clima.
~~~

Não diz para quem, com que objetivo, em que tom nem em que tamanho.

**Prompt estruturado:**

~~~
Papel: atue como analista de comunicação interna.
Contexto: somos uma indústria fictícia de embalagens com 400
colaboradores, muitos sem acesso a computador. A pesquisa de
clima anual vai de 10 a 21 de março, é anônima e pode ser
respondida pelo celular.
Objetivo: escrever um comunicado que incentive a participação.
Restrições: até 120 palavras, linguagem simples, reforçar o
anonimato, não prometer mudanças específicas.
Formato: título curto, dois parágrafos e uma chamada final.
~~~

**Resultado esperado:** um texto curto, que fala com o público certo e não promete o que a empresa ainda não decidiu. A restrição "não prometer mudanças" protege o RH de expectativas que a IA poderia inventar.`,
  caseStudy: `### O plano de integração da Farmácia Ponto Verde (empresa fictícia)

A Ponto Verde é uma rede fictícia de 30 farmácias no Nordeste. Na próxima segunda-feira, uma nova **Assistente de RH Júnior** começa no escritório central, em Recife. Ela vai apoiar o recrutamento de atendentes e as rotinas de admissão.

Informações confirmadas pela coordenação:

- jornada das 8h às 17h, presencial
- primeiro dia: acolhimento com a coordenadora e entrega de equipamentos
- treinamentos obrigatórios: sistema de admissão, LGPD e normas internas
- na quarta-feira, visita a uma loja para conhecer a rotina dos atendentes
- na sexta-feira, conversa de feedback sobre a primeira semana
- os benefícios serão apresentados pelo Departamento Pessoal

Um colega tentou usar IA com o pedido abaixo e recebeu um plano genérico, com atividades que não existem na empresa:

~~~
Faça um plano de integração para uma pessoa nova.
~~~`,
  exercise: {
    kind: 'PROMPT',
    task: `Reescreva o prompt do colega para que a IA gere um **plano de integração da primeira semana** da nova Assistente de RH Júnior. Use as informações confirmadas no estudo de caso e inclua papel, contexto, objetivo, restrições e formato de saída. Não use o nome de ninguém.`,
    beginnerSteps: [
      'Defina o papel da IA, por exemplo especialista em integração de novos colaboradores.',
      'Copie o contexto: empresa, cargo, jornada e atividades já confirmadas.',
      'Escreva o objetivo do plano e quem vai usá-lo.',
      'Acrescente restrições, como não inventar atividades nem benefícios.',
      'Peça um formato, por exemplo uma tabela por dia da semana.',
    ],
    advancedChallenge:
      'Separe instruções e dados com marcadores e inclua um critério de qualidade explícito. Peça também que a IA liste, ao final, as informações que faltaram para completar o plano.',
    placeholder: 'Ex.: Atue como especialista em integração de novos colaboradores. Contexto: ...',
    criteria: [
      {
        key: 'contexto',
        name: 'Contexto',
        description: 'Inclui empresa, cargo, jornada e as atividades confirmadas no estudo de caso.',
        weight: 3,
      },
      {
        key: 'objetivo_formato',
        name: 'Objetivo e formato',
        description: 'Define o que deve ser produzido, para quem e em que formato de saída.',
        weight: 2,
      },
      {
        key: 'restricoes',
        name: 'Restrições e fidelidade',
        description: 'Proíbe atividades ou benefícios inventados e limita tamanho ou tom.',
        weight: 2,
      },
      {
        key: 'privacidade',
        name: 'Privacidade',
        description: 'Não inclui nomes ou dados pessoais, que não são necessários para a tarefa.',
        weight: 1,
      },
    ],
    reference: `~~~
Papel: atue como especialista em integração de novos
colaboradores.

Contexto: a Farmácia Ponto Verde (empresa fictícia) tem 30 lojas
no Nordeste. Uma Assistente de RH Júnior começa na segunda-feira
no escritório central, em Recife, em jornada presencial das 8h às
17h. Ela vai apoiar o recrutamento de atendentes e as rotinas de
admissão. Atividades confirmadas: acolhimento com a coordenadora
e entrega de equipamentos no primeiro dia, treinamentos de sistema
de admissão, LGPD e normas internas, visita a uma loja na
quarta-feira e conversa de feedback na sexta-feira.

Objetivo: criar um plano da primeira semana que a coordenadora
possa entregar à nova colaboradora.

Restrições: use apenas as atividades acima, distribua os
treinamentos entre terça e quinta, não mencione benefícios (serão
apresentados pelo Departamento Pessoal) e escreva "a confirmar"
onde faltar informação. Linguagem acolhedora.

Formato: tabela com as colunas Dia | Atividade | Objetivo.
~~~

**Por que funciona:** traz o contexto que a IA não poderia adivinhar, limita o plano ao que foi confirmado e pede um formato fácil de revisar com a coordenação.`,
    keywords: ['papel', 'contexto', 'objetivo', 'restri', 'formato', 'tabela', 'júnior', 'recife', 'treinamento', 'lgpd', 'visita', 'feedback', 'invent', 'a confirmar', 'benefícios'],
  },
};

export default lesson;
