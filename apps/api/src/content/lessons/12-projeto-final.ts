import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'projeto-final',
  title: 'Projeto final: processo seletivo assistido por IA',
  topic: 'Projeto integrador',
  objective: 'Estruturar um processo seletivo completo assistido por IA, com prompts, validação, privacidade, prevenção de vieses e decisão humana.',
  minutes: 20,
  levels: ['ADVANCED'],
  competencies: ['recrutamento', 'automacao', 'etica'],
  explanation: `### Juntando as peças

Este projeto integra o que você praticou no curso. Um bom processo seletivo assistido por IA não é aquele que usa IA em todas as etapas, e sim aquele em que cada uso tem **propósito, controle e registro**.

### O que uma boa proposta contém

- **Etapas** do perfil da vaga ao retorno aos candidatos, com o papel da IA e o responsável humano em cada uma.
- **Prompts ou modelos reutilizáveis** com papel, contexto, objetivo, restrições e formato.
- **Validação:** quem confere cada resultado e quais informações exigem fonte externa, como afirmações legais.
- **Privacidade:** quais dados podem chegar à ferramenta, como são anonimizados e quais nunca entram.
- **Prevenção de vieses:** restrições nos prompts, critérios ligados ao trabalho definidos antes das entrevistas e revisão de linguagem.
- **Decisão humana:** onde a IA não atua e quem decide quem avança e quem é contratado.
- **Transparência:** como os candidatos são informados sobre o uso de IA.
- **Indicadores:** como saber se o processo ficou mais rápido sem ficar menos justo.

### Dicas

Seja **específico**, usando as informações da vaga. Mostre o **raciocínio** por trás de cada escolha. Seja **realista** com o tempo e as pessoas disponíveis. E reconheça os **limites**: dizer onde a IA não entra é parte de uma boa proposta.`,
  beginnerNote: `### Como começar sem travar

Se o projeto parecer grande, divida em partes:

1. Liste as etapas: perfil da vaga, anúncio, triagem, entrevistas, decisão e retorno.
2. Para cada etapa, responda: o que a IA faz, quem confere e qual é o cuidado?
3. Escolha a etapa em que a IA mais ajuda e escreva um prompt completo para ela.
4. Revise com a lista da explicação antes de enviar.`,
  advancedNote: `### Para elevar a proposta

- **Matriz de avaliação** com pesos definidos com o gestor antes das entrevistas e escala com âncoras comportamentais.
- **Monitoramento agregado de vieses:** comparar as taxas de avanço entre grupos em cada etapa. Uma taxa abaixo de 80% da do grupo mais selecionado é um sinal de alerta a investigar, não uma prova.
- **Registro** do que foi gerado pela IA e do que foi alterado por pessoas, para auditoria.
- **Plano de contingência** caso a ferramenta fique indisponível.
- **Canal de contestação** para candidatos pedirem revisão humana, em linha com a LGPD.`,
  example: `### Um prompt bem construído para a etapa de entrevista

~~~
Atue como especialista em seleção por competências.
Contexto: vaga fictícia de Analista de Customer Success Pleno em
uma empresa de software para clínicas, com foco em retenção de
clientes, treinamentos e análise de indicadores de uso.
Objetivo: criar um roteiro de entrevista estruturada.
Restrições: 1 pergunta comportamental por competência informada,
nada sobre vida pessoal, idade, família, saúde ou religião,
linguagem acessível. Use apenas as informações acima.
Formato: tabela Competência | Pergunta | Sinais de boa resposta |
Escala 1 a 5 resumida.
~~~

**Por que funciona:** o prompt tem os cinco elementos, limita a IA às informações fornecidas e já protege o processo contra perguntas inadequadas. O roteiro ainda passa pela validação do gestor antes de ser usado.`,
  caseStudy: `### Vaga fictícia: Analista de RH Pleno (Generalista)

O **Grupo Ipê Saúde** (empresa fictícia) é uma rede de 12 clínicas de diagnóstico por imagem em Pernambuco e na Paraíba, com 900 colaboradores. A empresa está crescendo e quer estruturar a área de RH.

- **Atividades:** apoiar recrutamento, integração de novos colaboradores, pesquisas de clima e indicadores de pessoas.
- **Requisitos do gestor:** experiência em recrutamento e seleção, legislação trabalhista básica, domínio de planilhas e boa comunicação com lideranças. Experiência no setor de saúde é desejável.
- **Modelo:** presencial em Recife, com visitas mensais às unidades.
- **Prazo:** 40 dias.
- **Recursos:** uma recrutadora com outras 6 vagas abertas, uma ferramenta corporativa de IA aprovada pelo jurídico (que não usa os dados para treinamento) e um sistema de recrutamento com campos estruturados.
- **Volume esperado:** cerca de 180 candidaturas.
- **Diretriz da diretoria:** aumentar a diversidade nas contratações e garantir um processo transparente.
- **Preocupação do jurídico:** por ser uma empresa de saúde, há grande sensibilidade com dados pessoais e de saúde, inclusive de candidatos.

*Todos os dados são fictícios.*`,
  exercise: {
    kind: 'ANSWER',
    task: `Estruture o processo seletivo da vaga do estudo de caso. Inclua:

1. As **etapas**, com o papel da IA, o responsável humano e um cuidado em cada uma.
2. Pelo menos **um prompt completo** (papel, contexto, objetivo, restrições e formato).
3. Como os resultados serão **validados**.
4. Quais dados **podem e não podem** chegar à IA.
5. Os cuidados contra **vieses**, ligados à diretriz de diversidade.
6. Onde a IA **não atua** e quem decide.`,
    beginnerSteps: [
      'Liste as etapas do perfil da vaga até o retorno aos candidatos.',
      'Para cada etapa, escreva o que a IA faz, quem confere e qual é o cuidado.',
      'Escreva um prompt completo para a etapa em que a IA mais ajuda.',
      'Descreva quais dados ficam fora da ferramenta, considerando a preocupação do jurídico.',
      'Deixe claro quem decide quem avança e quem é contratado.',
    ],
    advancedChallenge:
      'Inclua uma matriz de avaliação com pesos definidos antes das entrevistas, um plano de monitoramento agregado de vieses e uma mensagem curta de transparência aos candidatos sobre o uso de IA no processo.',
    placeholder: 'Ex.: Etapa 1, perfil da vaga: a IA organiza as anotações do gestor em competências...',
    criteria: [
      {
        key: 'processo_completo',
        name: 'Processo completo',
        description: 'Cobre do perfil da vaga ao retorno aos candidatos, com papel da IA e responsável humano em cada etapa.',
        weight: 3,
      },
      {
        key: 'prompts_modelos',
        name: 'Prompts e modelos',
        description: 'Apresenta ao menos um prompt completo com papel, contexto da vaga, objetivo, restrições e formato.',
        weight: 2,
      },
      {
        key: 'validacao_vieses',
        name: 'Validação e vieses',
        description: 'Define como os resultados serão conferidos e inclui cuidados concretos contra vieses ligados à diretriz de diversidade.',
        weight: 2,
      },
      {
        key: 'privacidade_decisao',
        name: 'Privacidade e decisão humana',
        description: 'Protege dados pessoais e de saúde e deixa explícito que a IA não decide quem avança ou é contratado.',
        weight: 3,
      },
    ],
    reference: `**1. Etapas**

| Etapa | IA | Responsável | Cuidado |
|---|---|---|---|
| Perfil da vaga | Organiza as anotações do gestor em competências observáveis | Gestor valida competências e pesos antes da abertura | Requisitos desnecessários |
| Anúncio | Rascunha texto inclusivo | Recrutadora revisa, gestor aprova | Benefícios inventados, linguagem excludente |
| Triagem | Organiza evidências de candidaturas anonimizadas frente aos critérios | Recrutadora decide quem avança | A IA não ranqueia nem reprova |
| Entrevistas | Sugere roteiro estruturado e escala | Recrutadora e gestor avaliam individualmente | Perguntas pessoais |
| Decisão | Não atua | Gestor e RH, com base na matriz | Decisão só humana |
| Retorno | Rascunha modelos com campos variáveis | Recrutadora revisa e personaliza fora da ferramenta | Motivos inventados |

**2. Prompt do anúncio:** "Atue como especialista em employer branding. Contexto: Grupo Ipê Saúde (fictício), 12 clínicas de diagnóstico por imagem em PE e PB, em expansão. Objetivo: anúncio de Analista de RH Pleno Generalista. Restrições: até 300 palavras, linguagem inclusiva, requisitos obrigatórios e desejáveis separados, incentivo a candidaturas de grupos sub-representados, sem benefícios nem salário, sem inventar informações. Formato: Título, Sobre o Grupo Ipê, O que você vai fazer, Requisitos, Diferenciais, Como será o processo."

**3. Validação:** gestor valida requisitos, jurídico confere afirmações legais, recrutadora compara resumos com as candidaturas originais.

**4. Dados:** só evidências profissionais com códigos. Nunca contato, documentos, fotos ou dados de saúde.

**5. Vieses:** restrições explícitas nos prompts, critérios definidos antes das entrevistas e acompanhamento agregado das taxas de avanço.

**6. Decisão:** a IA não decide quem avança nem quem é contratado. Cada decisão é registrada com evidências.`,
    keywords: [
      'etapa',
      'prompt',
      'contexto',
      'restri',
      'formato',
      'anonim',
      'saúde',
      'viés',
      'divers',
      'gestor',
      'decis',
      'humana',
      'valida',
      'transparência',
      'indicador',
      'registr',
    ],
  },
};

export default lesson;
