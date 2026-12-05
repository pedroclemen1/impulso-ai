import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'automacao-operacional',
  title: 'Automação de tarefas operacionais',
  topic: 'Automação de tarefas',
  objective: 'Desenhar um fluxo de trabalho assistido por IA para uma tarefa repetitiva, com pontos de controle humano e uso mínimo de dados.',
  minutes: 13,
  levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  competencies: ['automacao'],
  explanation: `### Onde o tempo do RH vai embora

Boa parte da rotina de recrutamento é operacional: montar agendas de entrevista, consolidar anotações, atualizar o status das vagas, redigir atas e responder às mesmas perguntas de candidatos. Essas tarefas são **repetitivas, baseadas em texto e de baixo risco**, o perfil ideal para a IA.

### Como desenhar um fluxo

Para cada etapa da tarefa, responda a cinco perguntas:

1. **Entrada:** que informação é usada?
2. **Papel da IA:** o que ela produz?
3. **Controle humano:** quem confere e aprova?
4. **Saída:** o que segue para a próxima etapa?
5. **Cuidados:** que riscos existem (dados pessoais, erros, vieses)?

### Quanto deixar com a IA

| Nível | Exemplo | Adequação |
|---|---|---|
| Assistência | IA rascunha, pessoa edita | Adequado com revisão |
| Recomendação | IA sugere horários, pessoa aprova | Adequado para baixo impacto |
| Automação com supervisão | Envio de confirmação de candidatura | Só tarefas de baixo risco |
| Automação plena | IA reprova candidatos sozinha | **Inadequado** |

A regra é simples: a IA pode acelerar a organização e a redação, mas **decisões sobre pessoas ficam com pessoas**.

### Dados mínimos

Antes de levar qualquer planilha para a IA, pergunte quais colunas a tarefa realmente precisa. Troque nomes por códigos (Candidato A, B, C) e remova telefone, e-mail, documentos, pretensão salarial e qualquer informação pessoal que não faça parte da tarefa. Use apenas ferramentas aprovadas pela empresa e confira o resultado com o material original, porque resumos podem omitir ou distorcer informações.`,
  beginnerNote: `### Uma linha de montagem com inspeções

Em uma fábrica, cada estação faz uma parte do trabalho e há pontos de inspeção para garantir a qualidade.

No fluxo com IA, a ferramenta é uma estação rápida que produz rascunhos. Você e o gestor são os inspetores, que aprovam ou corrigem. Ao desenhar cada etapa, pergunte sempre: **"Quem confere isso antes de seguir?"** Se ninguém confere, a etapa ainda não está pronta.`,
  advancedNote: `### Governança do fluxo

Quando um fluxo vira rotina, ele precisa de governança:

- **Registro** do que foi gerado pela IA e do que foi alterado por pessoas.
- **Critérios de parada:** situações em que a IA não deve ser usada, como dados de saúde ou casos disciplinares.
- **Plano de contingência:** o processo continua funcionando se a ferramenta ficar indisponível.
- **Indicadores:** tempo gasto antes e depois, retrabalho e satisfação dos gestores com o material recebido.
- **Auditoria por amostragem:** uma segunda pessoa revisa parte das saídas periodicamente, para evitar a aprovação no automático.`,
  example: `### Relatório semanal de vagas em minutos

~~~
Transforme a tabela abaixo em um relatório executivo semanal com:
(1) resumo geral em 3 linhas, (2) vagas em risco de atraso e o
motivo informado, (3) próximos passos por vaga. Use apenas os
dados fornecidos. Não inclua nomes de candidatos.

### STATUS DAS VAGAS ###
Analista Fiscal | aberta há 32 dias | 2 finalistas | aguardando gestor
Assistente Administrativo | aberta há 8 dias | triagem | sem bloqueio
Coordenador de Qualidade | aberta há 45 dias | 0 finalistas | perfil revisado
~~~

**Por que funciona:** a recrutadora fornece os dados, define a estrutura e proíbe informações extras. A IA economiza o tempo de redação. Antes de enviar à diretoria, a recrutadora confere se o texto reflete a realidade.`,
  caseStudy: `### Sexta-feira de consolidação

A equipe de RH da **Rede Bem Viver** (empresa fictícia de farmácias) tem duas pessoas. Toda sexta-feira, a recrutadora gasta cerca de **3 horas** para consolidar as anotações dos três entrevistadores de cada vaga e enviar ao gestor um resumo por competência dos finalistas.

As anotações ficam em uma planilha exportada do sistema de recrutamento, com as colunas:

| Nome completo | Telefone | E-mail | Pretensão salarial | Etapa | Entrevistador | Anotações |
|---|---|---|---|---|---|---|

Algumas anotações trazem comentários pessoais irrelevantes, como "parece cansada" ou "mencionou que tem filhos pequenos".

A empresa tem uma ferramenta corporativa de IA aprovada pelo jurídico, que não usa os dados para treinamento. A gestora pediu que o resumo nunca traga recomendação de contratação, apenas evidências organizadas.`,
  exercise: {
    kind: 'ANSWER',
    task: `Desenhe um **fluxo de 4 a 6 etapas** para que a recrutadora do estudo de caso faça a consolidação semanal com apoio da IA.

Para cada etapa, indique o que a IA faz (com um exemplo curto de pedido, quando houver), quem confere o resultado e quais dados entram ou são removidos.

Termine dizendo **qual parte do processo não deve ser automatizada** e por quê.`,
    beginnerSteps: [
      'Comece pela planilha: decida quais colunas ficam e quais saem.',
      'Defina como os nomes serão trocados por códigos.',
      'Escreva o pedido que a IA vai receber para organizar as evidências por competência.',
      'Indique quem confere o resumo com as anotações originais.',
      'Diga o que fica fora da IA e por quê.',
    ],
    advancedChallenge:
      'Inclua dois indicadores para saber se o fluxo funcionou (por exemplo, tempo gasto e retrabalho) e uma forma de auditar periodicamente se os resumos não distorcem as anotações.',
    placeholder: 'Ex.: Etapa 1, preparar a planilha: remover telefone, e-mail e...',
    criteria: [
      {
        key: 'etapas_fluxo',
        name: 'Etapas do fluxo',
        description: 'Apresenta de 4 a 6 etapas encadeadas, da preparação dos dados ao envio ao gestor.',
        weight: 3,
      },
      {
        key: 'papel_da_ia',
        name: 'Papel da IA',
        description: 'Descreve o que a IA produz em cada etapa, com ao menos um exemplo de pedido.',
        weight: 2,
      },
      {
        key: 'controle_humano',
        name: 'Controle humano',
        description: 'Indica quem confere cada saída e mantém a decisão sobre candidatos com pessoas.',
        weight: 2,
      },
      {
        key: 'dados_minimos',
        name: 'Dados mínimos e anonimização',
        description: 'Remove contato, pretensão salarial, nomes e comentários pessoais antes de usar a IA.',
        weight: 2,
      },
    ],
    reference: `**Fluxo proposto**

1. **Preparar os dados (recrutadora, sem IA).** Exportar só as colunas Etapa, Entrevistador e Anotações. Remover nome, telefone, e-mail e pretensão salarial. Trocar cada finalista por um código (Candidato A, B, C) mantido apenas na planilha interna. Apagar comentários pessoais irrelevantes, como cansaço ou filhos.
2. **Organizar evidências (IA).** Pedido: "Organize as anotações abaixo em uma tabela por competência (atendimento, organização, trabalho em equipe), citando a evidência de cada entrevistador. Não atribua notas, não faça recomendação e não acrescente informações."
3. **Conferir (recrutadora).** Comparar a tabela com as anotações originais, corrigir omissões ou distorções.
4. **Redigir o resumo (IA).** Pedido para transformar a tabela em um texto curto para a gestora, usando apenas o conteúdo conferido.
5. **Revisar e enviar (recrutadora).** Ler o texto final, recolocar os nomes fora da ferramenta e enviar à gestora.

**O que não deve ser automatizado:** a decisão sobre quem avança ou é contratado. Ela envolve julgamento sobre pessoas e responsabilidade da empresa, e cabe à gestora e ao RH com base nas evidências.

**Ganho esperado:** de 3 horas para cerca de 1 hora, com mais padronização.`,
    keywords: [
      'etapa',
      'anonim',
      'código',
      'remov',
      'telefone',
      'pretensão',
      'competência',
      'evidência',
      'conferir',
      'original',
      'revis',
      'gestor',
      'decis',
      'ferramenta aprovada',
    ],
  },
};

export default lesson;
