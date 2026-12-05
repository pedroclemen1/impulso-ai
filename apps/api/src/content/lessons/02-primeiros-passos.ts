import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'primeiros-passos',
  title: 'Primeiros passos com um assistente de IA',
  topic: 'Fundamentos de IA',
  objective: 'Escrever um primeiro pedido simples a um assistente de IA, sem inserir dados pessoais, e revisar o resultado antes de usar.',
  minutes: 10,
  levels: ['BEGINNER'],
  competencies: ['fundamentos', 'prompts'],
  explanation: `### O que é um assistente de IA

Um assistente de IA é uma ferramenta de conversa: você escreve um pedido, chamado **prompt**, e ela responde em segundos. Serve para resumir, reescrever, organizar ideias e criar rascunhos.

### Um bom primeiro pedido tem três partes

1. **O que você quer**: "Resuma", "Liste", "Reescreva".
2. **Sobre o quê**: o texto ou a situação, colado logo depois do pedido.
3. **Como quer receber**: "em 5 tópicos", "em até 100 palavras", "em tom cordial".

Exemplo: "Resuma o texto abaixo em 5 tópicos curtos, em linguagem simples."

### O que nunca colar

Tudo o que você escreve em uma ferramenta de IA sai do seu computador e pode ficar guardado. Por isso, **nunca cole**:

- nome completo, CPF, RG, telefone, e-mail ou endereço de pessoas
- currículos e documentos de candidatos ou colaboradores
- informações de saúde, salários individuais ou avaliações de desempenho
- dados confidenciais da empresa.

Se precisar falar de uma pessoa, troque o nome pela função ou por um código, como "Pessoa A", e apague o que não for necessário. Use apenas as ferramentas aprovadas pela sua empresa.

### Revise antes de usar

O primeiro resultado é um rascunho. Antes de enviar ou copiar, confira três coisas:

- **Está correto?** A IA pode inventar informações.
- **Está completo?** Faltou algo importante?
- **Está adequado?** O tom serve para quem vai ler?

Se não ficou bom, peça um ajuste específico, como "deixe mais curto" ou "inclua os prazos".`,
  beginnerNote: `### Teste do mural

Antes de colar qualquer texto em uma ferramenta de IA, imagine que ele poderia aparecer em um mural público da empresa. Você ficaria confortável?

- Um modelo de e-mail de boas-vindas? Sem problema.
- Uma dúvida sobre como organizar uma reunião? Sem problema.
- O currículo de um candidato com telefone e endereço? Nunca.

Começar com tarefas simples e sem dados pessoais é a melhor forma de ganhar confiança com a ferramenta.`,
  advancedNote: `### Ferramentas públicas e corporativas

Ferramentas gratuitas podem guardar o histórico das conversas e, dependendo dos termos de uso, usar esse conteúdo para treinar novos modelos. Versões corporativas costumam ter contratos que proíbem esse uso, controle de acesso e prazos de retenção definidos. Antes de adotar uma ferramenta no time, verifique com TI e jurídico:

- onde os dados ficam armazenados e por quanto tempo
- se o conteúdo é usado para treinamento
- quem na empresa tem acesso ao histórico.

Mesmo em ferramentas aprovadas, o princípio da **necessidade** da LGPD continua valendo: envie apenas o mínimo de informação que a tarefa exige.`,
  example: `### Antes e depois de um primeiro pedido

**Pedido fraco:**

~~~
me ajuda com esse email
~~~

A ferramenta não sabe o que fazer: corrigir, resumir, responder ou mudar o tom?

**Pedido claro:**

~~~
Reescreva o e-mail abaixo para convidar os gestores para a
reunião de planejamento de vagas do próximo trimestre. Use tom
cordial e objetivo, até 120 palavras, e termine pedindo que
confirmem presença até sexta-feira.

[e-mail colado aqui, sem nomes nem telefones]
~~~

O pedido diz **o que fazer**, **sobre o quê** e **como entregar**. Repare que o e-mail colado não traz dados pessoais. Para essa tarefa, eles não fazem falta.`,
  caseStudy: `### Anotações da reunião de integração, Mercado Bom Preço (empresa fictícia)

Carla, analista de RH, saiu da reunião semanal com estas anotações rápidas e quer transformá-las em uma lista de próximos passos para enviar à equipe:

~~~
Integração dos novos operadores de caixa (12 pessoas começam
dia 3). Sala de treinamento reservada só até 12h, ver outra
sala para a tarde. Crachás ainda não chegaram, cobrar
fornecedor. Joana Ribeiro (celular pessoal anotado no caderno)
vai dar o treinamento de sistema. Falta definir quem apresenta
as normas de segurança. Kit de boas-vindas: faltam 4 camisetas
tamanho G. Gestor da loja pediu a agenda da semana até quarta.
~~~

Carla quer usar um assistente de IA para organizar isso, mas percebeu que as anotações trazem o nome e o celular de uma colega, que não precisam sair da empresa.`,
  exercise: {
    kind: 'PROMPT',
    task: `Escreva o prompt que Carla deve enviar ao assistente de IA para transformar as anotações em uma **lista de próximos passos**. Seu prompt deve:

- dizer claramente o que a IA deve fazer e em que formato
- incluir as anotações já **sem dados pessoais** (troque ou remova o que identifica alguém)
- pedir que a IA não invente prazos ou responsáveis que não estejam nas anotações.`,
    beginnerSteps: [
      'Comece com um verbo de ação, como "Organize" ou "Transforme".',
      'Diga o formato desejado, por exemplo uma lista com tarefa e prazo.',
      'Copie as anotações e troque o nome e o celular da colega por "instrutora de sistemas".',
      'Termine pedindo que a IA escreva "a definir" quando faltar prazo ou responsável.',
    ],
    advancedChallenge:
      'Peça a lista em uma tabela com as colunas Tarefa, Responsável e Prazo e inclua uma instrução para que a IA liste, separadamente, as perguntas que Carla precisa responder antes de enviar o material.',
    placeholder: 'Escreva aqui o prompt completo, incluindo as anotações já sem dados pessoais.',
    criteria: [
      {
        key: 'pedido_claro',
        name: 'Pedido claro',
        description: 'Diz o que a IA deve fazer e qual é o resultado esperado, sem ambiguidade.',
        weight: 2,
      },
      {
        key: 'formato',
        name: 'Formato de saída',
        description: 'Define como a resposta deve vir, como lista, tabela ou limite de tamanho.',
        weight: 2,
      },
      {
        key: 'privacidade',
        name: 'Privacidade',
        description: 'Remove ou substitui o nome e o celular da colega e não inclui outros dados pessoais.',
        weight: 3,
      },
      {
        key: 'fidelidade',
        name: 'Fidelidade às anotações',
        description: 'Pede que a IA use apenas as informações fornecidas e não invente prazos ou responsáveis.',
        weight: 2,
      },
    ],
    reference: `~~~
Organize as anotações de reunião abaixo em uma lista de próximos
passos para a equipe de RH. Para cada item, informe a tarefa e o
prazo, se houver. Use frases curtas e linguagem simples. Use
apenas as informações das anotações e escreva "a definir" quando
faltar prazo ou responsável.

### ANOTAÇÕES ###
Integração de 12 novos operadores de caixa, início no dia 3.
Sala de treinamento reservada só até 12h, buscar outra sala para
a tarde. Crachás não chegaram, cobrar o fornecedor. A instrutora
de sistemas fará o treinamento de sistema. Falta definir quem
apresenta as normas de segurança. Kit de boas-vindas: faltam 4
camisetas tamanho G. O gestor da loja pediu a agenda da semana
até quarta-feira.
~~~

**Por que funciona:** o pedido começa com a ação, define o formato (lista com tarefa e prazo) e proíbe informações inventadas. O nome e o celular da colega foram trocados pela função, que é tudo o que a tarefa precisa. Mesmo assim, Carla revisa a lista antes de enviar.`,
    keywords: ['organize', 'lista', 'próximos passos', 'tarefa', 'prazo', 'formato', 'a definir', 'apenas', 'invent', 'instrutora', 'sem dados', 'anonim', 'tópicos'],
  },
};

export default lesson;
