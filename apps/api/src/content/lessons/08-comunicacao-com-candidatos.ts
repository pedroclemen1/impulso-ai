import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'comunicacao-com-candidatos',
  title: 'Comunicação com candidatos',
  topic: 'Comunicação com candidatos',
  objective: 'Reescrever mensagens a candidatos geradas por IA para que sejam claras, respeitosas, transparentes e sem motivos inventados.',
  minutes: 12,
  levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  competencies: ['comunicacao'],
  explanation: `### A comunicação faz parte da experiência

Cada mensagem enviada a um candidato fala em nome da empresa. Comunicação clara, rápida e respeitosa preserva a relação com pessoas que podem ser futuros colaboradores, clientes ou indicadores.

### Onde a IA ajuda

| Mensagem | Objetivo | Cuidado |
|---|---|---|
| Confirmação de candidatura | Informar próximos passos | Prazos reais, não estimados pela IA |
| Convite para entrevista | Dar informações práticas | Data, horário e local corretos |
| Retorno negativo | Encerrar com respeito | Nunca inventar motivos |
| Proposta | Formalizar condições | Revisão obrigatória por RH e gestor |

Peça modelos com campos variáveis, como [NOME] e [VAGA], e preencha esses campos **fora** da ferramenta de IA.

### O retorno negativo

Um bom retorno agradece o tempo dedicado, informa o resultado com clareza, indica próximos passos quando houver (como o banco de talentos) e explica por quanto tempo os dados ficarão guardados e como pedir a exclusão.

Se você pedir à IA para "explicar por que o candidato não passou", ela tende a criar justificativas plausíveis, mas falsas, e às vezes discriminatórias. **Só comunique motivos reais, objetivos, ligados à vaga e definidos por pessoas.**

### Transparência

A LGPD tem a transparência como princípio. Se a empresa usa IA no processo, diga isso de forma simples, por exemplo: "Usamos ferramentas de IA para apoiar a redação de comunicações. Todas as decisões são tomadas por pessoas da nossa equipe."`,
  beginnerNote: `### Fechar a porta com cuidado

Você pode fechar uma porta batendo ou com delicadeza. O resultado é o mesmo, mas a sensação é muito diferente.

Um bom retorno negativo agradece, informa o resultado sem rodeios e deixa uma porta aberta para o futuro. E nunca inventa motivos: se você não tem um motivo real para compartilhar, simplesmente não compartilhe. Antes de enviar qualquer texto da IA, leia como se você fosse o candidato.`,
  advancedNote: `### Feedback individual baseado em evidências

Em etapas finais, muitas empresas oferecem feedback individual. Uma estrutura eficaz tem três partes: uma competência demonstrada, com evidência, um ponto em que outros finalistas apresentaram mais evidências, e uma sugestão de desenvolvimento.

A IA pode transformar as anotações dos entrevistadores nesse formato, desde que as anotações sejam objetivas, anonimizadas e revisadas antes do envio. Ela pode **redigir** o feedback, mas não **criá-lo**. Evite comparações diretas entre pessoas e qualquer referência a características pessoais. Para avisos sobre dados, prefira o formato em camadas: uma mensagem curta com o essencial e um link para a política completa.`,
  example: `### Antes e depois

**Pedido inadequado:**

~~~
Explique ao candidato por que ele não foi aprovado.
~~~

**Resposta típica:** "Infelizmente, buscamos um perfil com mais maturidade e energia para o ritmo da equipe." O motivo é genérico, inventado e tem conotação etária.

**Pedido adequado:**

~~~
Escreva um modelo de retorno para candidatos não aprovados após a
entrevista final da vaga [VAGA]. Agradeça o tempo dedicado,
informe com clareza que o processo seguirá com outro perfil, diga
que o currículo ficará no banco de talentos por 6 meses e que a
pessoa pode pedir a exclusão dos dados a qualquer momento. Não
inclua motivos para a decisão. Tom respeitoso e humano, até 120
palavras, campo [NOME].
~~~

O prazo de 6 meses foi definido pela empresa. A IA apenas redige.`,
  caseStudy: `### Um retorno enviado sem revisão

Na **Mosaico Engenharia** (empresa fictícia), um recrutador pediu à IA: "Explique ao candidato por que ele foi reprovado", colando no pedido o nome completo e o CPF do candidato à vaga de Assistente de Projetos. Ele enviou a resposta sem ler com atenção:

~~~
Prezado [nome completo do candidato] (CPF [número do documento]),

Após análise, concluímos que você não possui o perfil adequado
para a vaga. Nossa equipe busca profissionais mais jovens e com
maior disponibilidade, sem compromissos familiares que possam
interferir na rotina. Além disso, nossa IA identificou que seu
perfil tem baixa compatibilidade cultural (42%).

Seus dados serão mantidos em nossa base por tempo indeterminado.

Atenciosamente.
~~~

O candidato publicou a mensagem em uma rede profissional e a empresa recebeu dezenas de comentários negativos.`,
  exercise: {
    kind: 'ANSWER',
    task: `Com base no estudo de caso:

1. Liste os **problemas** da mensagem e do pedido feito à IA.
2. Escreva uma **nova versão** do retorno, com até 130 palavras.
3. Diga, em uma ou duas frases, **como evitaria** que mensagens assim fossem enviadas novamente.`,
    beginnerSteps: [
      'Procure os dados pessoais que aparecem no pedido e na mensagem.',
      'Avalie se os motivos citados são reais, objetivos e ligados à vaga.',
      'Veja o que a mensagem diz sobre o armazenamento dos dados.',
      'Reescreva com agradecimento, resultado claro e informações sobre os dados.',
      'Proponha uma medida simples para o processo da equipe.',
    ],
    advancedChallenge:
      'Escreva também um prompt reutilizável para retornos negativos que impeça a IA de gerar motivos, use apenas campos variáveis e deixe explícito que o texto passa por revisão humana antes do envio.',
    placeholder: 'Escreva os problemas, a nova mensagem e a medida de prevenção.',
    criteria: [
      {
        key: 'problemas_identificados',
        name: 'Identificação dos problemas',
        description: 'Aponta os motivos discriminatórios, a métrica inventada e a ausência de revisão antes do envio.',
        weight: 2,
      },
      {
        key: 'nova_mensagem',
        name: 'Qualidade da nova mensagem',
        description: 'A nova versão agradece, informa o resultado com clareza, tem tom respeitoso e não inventa motivos.',
        weight: 3,
      },
      {
        key: 'dados_privacidade',
        name: 'Privacidade e dados',
        description: 'Remove o CPF e outros dados pessoais e informa prazo de guarda e como pedir a exclusão.',
        weight: 2,
      },
      {
        key: 'prevencao',
        name: 'Prevenção e revisão humana',
        description: 'Propõe medidas concretas, como modelos aprovados e revisão humana obrigatória antes do envio.',
        weight: 2,
      },
    ],
    reference: `**Problemas:**

1. **Dados pessoais expostos:** nome completo e CPF enviados à IA e repetidos na mensagem, sem necessidade.
2. **Motivos discriminatórios:** preferência por "mais jovens" (idade) e por pessoas "sem compromissos familiares" (situação familiar), práticas vedadas pela legislação trabalhista.
3. **Métrica inventada:** "compatibilidade cultural de 42%" não tem base nem relação com a função.
4. **Guarda indefinida dos dados:** contraria os princípios de necessidade e finalidade da LGPD.
5. **Sem revisão humana** antes do envio.

**Nova versão:**

> Olá, [NOME]! Agradecemos sua participação no processo para Assistente de Projetos e o tempo dedicado às nossas conversas. Após concluir as etapas, seguimos com outro perfil para esta vaga.
>
> Seu currículo ficará em nosso banco de talentos por 6 meses para oportunidades futuras. Se preferir a exclusão dos seus dados, basta responder a esta mensagem.
>
> Desejamos sucesso na sua trajetória!

**Prevenção:** usar apenas modelos aprovados com campos variáveis, nunca colocar dados pessoais nos prompts, nunca pedir motivos à IA e exigir que uma pessoa revise cada mensagem antes do envio.`,
    keywords: [
      'cpf',
      'dados pessoais',
      'jovens',
      'idade',
      'familiar',
      'discrimina',
      'lgpd',
      '42%',
      'invent',
      'revis',
      'exclus',
      'banco de talentos',
      'agrade',
      'modelo',
    ],
  },
};

export default lesson;
