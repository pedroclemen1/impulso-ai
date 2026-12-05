import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'descricao-de-vaga',
  title: 'Descrições de vaga com IA',
  topic: 'Descrições de vagas',
  objective: 'Escrever um prompt que gere uma descrição de vaga fiel ao briefing, atrativa e com linguagem inclusiva.',
  minutes: 12,
  levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  competencies: ['recrutamento', 'prompts'],
  explanation: `### Do briefing ao anúncio

O levantamento de perfil com o gestor costuma gerar anotações soltas. A IA ajuda a transformar esse material em uma descrição de vaga clara, desde que receba o contexto certo e regras explícitas.

### O que uma boa descrição precisa ter

- **Dia a dia do cargo**, não só uma lista de qualificações.
- **Requisitos obrigatórios separados dos desejáveis.** Listas longas de exigências afastam bons candidatos, principalmente de grupos sub-representados.
- **Transparência** sobre modelo de trabalho, local e etapas do processo.
- **Linguagem inclusiva**, neutra em gênero e sem termos como "jovem", "boa aparência" ou "disponibilidade total".

### Os riscos mais comuns ao usar IA

| Risco | Como evitar no prompt |
|---|---|
| Benefícios ou salários inventados | "Não mencione benefícios, serão incluídos pelo RH." |
| Requisitos que o gestor não pediu | "Use apenas os requisitos informados." |
| Texto genérico | Informe senioridade, ferramentas, time e desafios reais. |
| Linguagem excludente | "Use linguagem inclusiva e neutra em gênero." |
| Texto longo demais | Defina limite de palavras e seções. |

### Revise sempre

A IA entrega um rascunho. Antes de publicar, confira com o gestor se os requisitos estão corretos, apague qualquer informação que você não forneceu e leia o texto procurando exclusões. A pergunta-chave é: **cada exigência tem relação real com o trabalho?**

### Coerência com o resto do processo

Use as mesmas competências do anúncio para montar o roteiro de entrevista. O que é anunciado deve ser o que será avaliado.`,
  beginnerNote: `### O anúncio é uma vitrine

O anúncio é a primeira conversa da empresa com o candidato. Se ele promete o que não existe, ou exige mais do que o cargo precisa, a vitrine afasta as pessoas certas.

Ao pedir à IA, informe três coisas: **qual é a vaga** (cargo e nível), **como é o trabalho** (atividades, time e local) e **o que a IA não pode fazer** (inventar benefícios e usar termos excludentes). Depois, leia o rascunho como se você fosse o candidato.`,
  advancedNote: `### Modelo de prompt e revisão em duas passadas

Para vagas recorrentes, transforme o prompt em modelo com campos como [CARGO], [SENIORIDADE], [ATIVIDADES], [REQUISITOS OBRIGATÓRIOS] e [DESEJÁVEIS]. Inclua no final uma instrução de verificação: "Liste as informações que faltaram e os trechos que você deduziu sem base no briefing." Isso transforma alucinações silenciosas em perguntas explícitas para o gestor.

Depois, faça uma segunda passada em outra mensagem: "Revise o anúncio abaixo procurando linguagem excludente ou exigências sem relação com o trabalho e liste cada alteração com o motivo." Pedir a lista de alterações ajuda a conferir que nada importante foi perdido.`,
  example: `### Antes e depois

**Prompt fraco:**

~~~
Faça um anúncio de vaga de analista de RH.
~~~

Não informa nível, empresa, foco do cargo, tom nem formato. O resultado tende a ser genérico e pode trazer benefícios inventados.

**Prompt estruturado:**

~~~
Atue como especialista em employer branding.
Contexto: rede fictícia de clínicas odontológicas com 40 unidades
no Sul do Brasil, em expansão.
Objetivo: anúncio para Analista de RH Pleno, focado em
recrutamento de profissionais de saúde e integração de novos
colaboradores.
Restrições: até 250 palavras, linguagem inclusiva, não mencionar
idade, gênero ou aparência, não inventar benefícios.
Formato: título, parágrafo de abertura, "O que você vai fazer"
(5 tópicos), "O que buscamos" (5 tópicos) e chamada final.
~~~

**Resultado esperado:** um anúncio com seções claras, coerente com o setor de saúde e sem exigências discriminatórias. Os benefícios entram depois, confirmados pelo RH.`,
  caseStudy: `### A vaga da NovaRota Mobilidade (empresa fictícia)

Um recrutador precisa publicar uma vaga e tentou usar IA com este pedido:

~~~
Crie uma descrição de vaga para desenvolvedor.
~~~

O resultado foi genérico e cheio de benefícios que a empresa não oferece. Na conversa com a gestora, ele levantou:

- empresa de tecnologia para gestão de frotas, com cerca de 300 colaboradores
- vaga: Desenvolvedor(a) Front-end **Pleno**
- tecnologias: React, TypeScript e testes automatizados, e experiência com mapas e geolocalização é desejável
- time de 6 pessoas, trabalho em squads com metodologia ágil
- modelo híbrido, 2 dias por semana no escritório em Belo Horizonte
- a gestora quer atrair mais diversidade e pediu um texto acolhedor
- os benefícios ainda serão confirmados pelo RH`,
  exercise: {
    kind: 'PROMPT',
    task: `Reescreva o prompt do recrutador usando as informações do estudo de caso, para que a IA gere uma descrição de vaga adequada. Depois do prompt, explique em 2 ou 3 frases **por que** a sua versão é melhor do que a original.`,
    beginnerSteps: [
      'Defina o papel da IA, por exemplo especialista em recrutamento de tecnologia.',
      'Inclua senioridade, tecnologias, time e modelo de trabalho.',
      'Diga o objetivo do texto e quem vai lê-lo.',
      'Acrescente restrições: tamanho, linguagem inclusiva e não inventar benefícios.',
      'Indique as seções que a descrição deve ter.',
    ],
    advancedChallenge:
      'Transforme seu prompt em um modelo reutilizável com campos entre colchetes, como [CARGO] e [SENIORIDADE], e inclua uma instrução para que a IA liste, ao final, as informações que ficaram faltando.',
    placeholder: 'Ex.: Atue como especialista em recrutamento de tecnologia. Contexto: a NovaRota Mobilidade (empresa fictícia)...',
    criteria: [
      {
        key: 'contextualizacao',
        name: 'Contextualização',
        description: 'Informa senioridade, tecnologias, empresa, time e modelo de trabalho do estudo de caso.',
        weight: 3,
      },
      {
        key: 'estrutura',
        name: 'Objetivo, restrições e formato',
        description: 'Define o objetivo do texto, limites de tamanho e conteúdo e as seções da descrição.',
        weight: 3,
      },
      {
        key: 'uso_responsavel',
        name: 'Uso responsável',
        description: 'Pede linguagem inclusiva e proíbe benefícios ou dados inventados.',
        weight: 2,
      },
      {
        key: 'justificativa',
        name: 'Justificativa',
        description: 'Explica de forma coerente por que a nova versão é melhor do que a original.',
        weight: 1,
      },
    ],
    reference: `~~~
Atue como especialista em recrutamento de tecnologia e employer
branding.

Contexto: a NovaRota Mobilidade (empresa fictícia) desenvolve
soluções de gestão de frotas e tem cerca de 300 colaboradores.
Estamos contratando uma pessoa Desenvolvedora Front-end Pleno para
um squad de 6 pessoas com metodologia ágil. Tecnologias: React,
TypeScript e testes automatizados. Experiência com mapas e
geolocalização é desejável. Modelo híbrido, 2 dias por semana no
escritório em Belo Horizonte.

Objetivo: escrever uma descrição acolhedora que atraia
profissionais diversos e mostre o dia a dia do cargo.

Restrições: até 300 palavras, linguagem inclusiva e neutra em
gênero, separar requisitos obrigatórios e desejáveis (no máximo 5
de cada), não mencionar benefícios nem salário, não inventar
informações.

Formato: Título, Sobre a NovaRota, Sobre o time, O que você vai
fazer, Requisitos, Diferenciais e um convite final incentivando
candidaturas de grupos sub-representados.
~~~

**Por que é melhor:** traz senioridade, tecnologias, time e modelo de trabalho, que a IA não poderia adivinhar. As restrições evitam benefícios inventados e linguagem excludente, e o formato facilita a revisão da gestora antes da publicação.`,
    keywords: ['pleno', 'react', 'typescript', 'híbrido', 'belo horizonte', 'squad', 'contexto', 'formato', 'palavras', 'inclusiva', 'benefícios', 'invent', 'requisitos', 'desejáve', 'seções'],
  },
};

export default lesson;
