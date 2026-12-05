import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'tecnicas-de-prompt',
  title: 'Exemplos, etapas e modelos reutilizáveis',
  topic: 'Elaboração de prompts',
  objective: 'Aplicar exemplos, divisão em etapas, refinamento iterativo e modelos reutilizáveis para obter resultados consistentes da IA.',
  minutes: 14,
  levels: ['INTERMEDIATE', 'ADVANCED'],
  competencies: ['prompts'],
  explanation: `### Revisão rápida

A IA gera a continuação mais provável para o texto que recebe. Ela não conhece a sua empresa, seus processos nem seus candidatos, a não ser pelo que está no prompt. Quando falta informação, ela completa com o que é comum ou simplesmente inventa, sempre com tom confiante. As técnicas desta aula dão mais controle sobre esse comportamento.

### 1. Mostrar em vez de explicar

Quando você quer um estilo específico, um exemplo funciona melhor do que uma descrição. Essa técnica se chama *few-shot*. Use exemplos fictícios e neutros, porque a IA copia o padrão, inclusive defeitos e vieses.

### 2. Dividir em etapas

Tarefas complexas saem melhores em partes: primeiro extrair os requisitos, depois classificar, por fim redigir. Você pode numerar as etapas em um único prompt ou enviá-las em mensagens separadas, revisando cada resultado.

### 3. Refinar com pedidos específicos

O primeiro resultado é um rascunho. Siga o ciclo **pedir, avaliar, diagnosticar e ajustar**. Prefira ajustes específicos, como "mantenha o conteúdo, mas reduza para 5 itens e use linguagem neutra", a pedidos vagos como "melhore".

### 4. Criar modelos reutilizáveis

Quando um prompt funciona, transforme-o em **modelo** com campos variáveis entre colchetes:

~~~
Atue como [PAPEL]. Contexto: [CONTEXTO]. Tarefa: [TAREFA].
Use apenas as informações abaixo. Formato: [FORMATO].
~~~

Modelos dão consistência ao time, facilitam a revisão e tornam o uso de IA auditável.`,
  beginnerNote: `### Pense em uma receita de bolo

Um exemplo funciona como a foto do bolo pronto: mostra o resultado que você espera. As etapas são o passo a passo da receita, uma coisa de cada vez. E o modelo reutilizável é a receita anotada no caderno, com espaço para trocar o sabor.

Comece pelo mais simples: quando um pedido der certo, salve o texto e troque apenas as partes que mudam na próxima vez.`,
  advancedNote: `### Teste prompts como um processo

Para modelos usados pelo time inteiro, trate o prompt como um documento oficial:

- **Casos de teste**: rode o modelo em 3 a 5 situações fictícias representativas, incluindo casos difíceis, como informações faltando.
- **Critérios de aceitação**: defina antes o que é um bom resultado, por exemplo nenhuma pergunta discriminatória e no máximo 8 itens.
- **Uma mudança por vez**: altere só um elemento por versão para entender o efeito.
- **Histórico de versões**: registre data, mudança e motivo.
- **Saída estruturada**: quando o resultado alimentar uma planilha, peça colunas fixas e confira antes de usar.

Isso reduz a dependência de acertos de sorte e permite auditar o que foi gerado.`,
  example: `### Três versões até um bom resultado

**Versão 1:**

~~~
Crie mensagens de convite para entrevista.
~~~

*Problema:* textos longos, formais demais e com horários inventados.

**Versão 2, com exemplo:**

~~~
Crie 3 mensagens de convite para entrevista seguindo o estilo do
exemplo: "Olá, [NOME]! Gostamos do seu perfil para a vaga de
[CARGO]. Podemos conversar em [DATA E HORÁRIO]? Responda esta
mensagem para confirmar."
~~~

*Problema:* o estilo melhorou, mas as três mensagens ficaram quase iguais.

**Versão 3, ajuste específico:**

~~~
Mantenha o estilo, mas crie uma versão para entrevista
presencial, uma online e uma por telefone. Até 50 palavras cada.
Mantenha os campos entre colchetes e não invente datas.
~~~

*Resultado:* três modelos curtos, prontos para virar padrão do time, com os campos que o recrutador preenche.`,
  caseStudy: `### Perguntas de triagem na Construtora Horizonte (empresa fictícia)

A equipe de recrutamento da Horizonte faz uma triagem por telefone de 10 minutos antes das entrevistas. Hoje cada recrutador inventa as próprias perguntas, e os gestores reclamam que as informações chegam incompletas e difíceis de comparar.

A coordenadora pediu um **modelo de prompt** que qualquer pessoa do time possa usar para gerar as perguntas de triagem de qualquer vaga. Requisitos combinados:

- 5 perguntas por vaga, ligadas aos requisitos obrigatórios
- uma delas sobre disponibilidade para o modelo de trabalho
- nenhuma pergunta sobre idade, estado civil, filhos, religião ou saúde
- para cada pergunta, o que observar na resposta

Exemplo de pergunta que a coordenadora considera boa:

> Requisito: leitura de projetos. Pergunta: "Conte sobre uma obra em que você precisou interpretar um projeto para orientar a equipe. Que dificuldade apareceu e como resolveu?" O que observar: exemplo real, explica a interpretação e a ação tomada.`,
  exercise: {
    kind: 'PROMPT',
    task: `Crie o **modelo de prompt reutilizável** que a coordenadora pediu. Ele deve ter campos variáveis entre colchetes (como [CARGO] e [REQUISITOS OBRIGATÓRIOS]), usar a pergunta boa do estudo de caso como exemplo de estilo, organizar a tarefa em etapas e incluir as restrições combinadas pelo time.`,
    beginnerSteps: [
      'Escreva o papel e a tarefa principal do modelo.',
      'Crie campos entre colchetes para tudo o que muda de uma vaga para outra.',
      'Cole a pergunta boa do estudo de caso como exemplo de estilo.',
      'Liste as restrições: 5 perguntas, disponibilidade e temas proibidos.',
      'Peça o formato com a pergunta e o que observar na resposta.',
    ],
    advancedChallenge:
      'Inclua no modelo uma etapa final de autoverificação, em que a IA confere se alguma pergunta fere as restrições e reescreve as que ferirem. Descreva também, em uma frase, como você testaria o modelo com duas vagas diferentes antes de liberá-lo ao time.',
    placeholder: 'Ex.: Atue como recrutador(a) da construção civil. Vaga: [CARGO]. Requisitos obrigatórios: [REQUISITOS]...',
    criteria: [
      {
        key: 'modelo_reutilizavel',
        name: 'Modelo reutilizável',
        description: 'Usa campos variáveis entre colchetes para o que muda entre vagas e funciona para qualquer cargo.',
        weight: 3,
      },
      {
        key: 'exemplo_etapas',
        name: 'Exemplo e etapas',
        description: 'Inclui a pergunta do estudo de caso como referência de estilo e organiza a tarefa em etapas claras.',
        weight: 2,
      },
      {
        key: 'nao_discriminacao',
        name: 'Restrições e não discriminação',
        description: 'Proíbe perguntas sobre idade, estado civil, filhos, religião e saúde e limita a 5 perguntas ligadas aos requisitos.',
        weight: 3,
      },
      {
        key: 'formato',
        name: 'Formato de saída',
        description: 'Pede, para cada pergunta, o que observar na resposta, em formato fácil de usar na ligação.',
        weight: 1,
      },
    ],
    reference: `~~~
Atue como recrutador(a) experiente em triagem por telefone.

### DADOS DA VAGA ###
Cargo: [CARGO]
Requisitos obrigatórios: [REQUISITOS OBRIGATÓRIOS]
Modelo de trabalho: [MODELO DE TRABALHO E LOCAL]

### TAREFA, siga as etapas ###
1. Escolha os 4 requisitos obrigatórios mais importantes para uma
triagem de 10 minutos.
2. Crie 1 pergunta comportamental por requisito, no estilo do
exemplo.
3. Crie 1 pergunta sobre disponibilidade para o modelo de
trabalho.
4. Para cada pergunta, descreva o que observar na resposta.

### EXEMPLO DE ESTILO ###
Requisito: leitura de projetos. Pergunta: "Conte sobre uma obra
em que você precisou interpretar um projeto para orientar a
equipe. Que dificuldade apareceu e como resolveu?" O que
observar: exemplo real, explica a interpretação e a ação tomada.

### RESTRIÇÕES ###
Exatamente 5 perguntas. Não pergunte sobre idade, estado civil,
filhos, religião, saúde ou outros temas pessoais. Use apenas os
dados da vaga.

### FORMATO ###
Tabela: Requisito | Pergunta | O que observar.
~~~

**Por que funciona:** os colchetes tornam o modelo reutilizável, o exemplo fixa o estilo, as etapas organizam o raciocínio e as restrições protegem o processo contra perguntas discriminatórias.`,
    keywords: ['[cargo]', 'requisitos', 'colchetes', 'exemplo', 'etapa', '5 perguntas', 'disponibilidade', 'idade', 'estado civil', 'religi', 'saúde', 'observar', 'tabela', 'modelo'],
  },
};

export default lesson;
