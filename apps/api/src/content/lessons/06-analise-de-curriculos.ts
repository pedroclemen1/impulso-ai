import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'analise-de-curriculos',
  title: 'Análise de currículos fictícios',
  topic: 'Análise de currículos',
  objective:
    'Escrever um prompt que compare currículos anonimizados com critérios objetivos da vaga, exigindo evidências e mantendo a decisão com uma pessoa.',
  minutes: 15,
  levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  competencies: ['recrutamento', 'etica'],
  explanation: `### Onde a IA ajuda na triagem

Ler dezenas de currículos é cansativo e sujeito a inconsistências. A IA pode ajudar a **organizar evidências**: localizar, em cada currículo, trechos ligados aos requisitos da vaga e apontar o que não foi encontrado. Ela **não deve decidir** quem avança, ranquear pessoas sem critério nem tirar conclusões sobre personalidade.

### Comece pelos critérios, não pelos currículos

Os critérios precisam ser definidos com o gestor **antes** da análise e precisam ser observáveis:

| Vago | Observável |
|---|---|
| "Sabe Excel" | "Já montou relatórios com tabela dinâmica" |
| "Bom de atendimento" | "Atendeu clientes por telefone ou chat com metas" |
| "Experiente" | "Pelo menos 2 anos em rotinas de departamento pessoal" |

### Peça evidências, não opiniões

Um bom prompt exige que cada conclusão venha com o **trecho do currículo** que a sustenta e que a IA escreva "não encontrado" quando não houver informação. Isso reduz alucinações e facilita a sua conferência.

### Proteja o processo contra vieses

- **Anonimize**: use códigos como "Candidatura A" e remova nome, contato, foto e endereço.
- **Ignore atributos sensíveis**: idade, gênero, estado civil, filhos, origem, religião e saúde não entram na análise.
- **Cuidado com proxies**: bairro, ano de formatura e períodos sem trabalho podem indicar renda, idade ou maternidade. Não use como critério.

### Quem decide

A IA entrega um quadro comparativo. O recrutador confere as evidências, completa o que faltou na entrevista e decide com o gestor. Pela LGPD, o candidato pode pedir revisão de decisões tomadas apenas por meio automatizado, mais um motivo para manter a decisão humana.`,
  beginnerNote: `### A IA como assistente de leitura

Imagine que você pediu a um assistente para ler os currículos com a lista de requisitos na mão e marcar, com marca-texto, onde cada requisito aparece. Ele não diz quem é melhor, só mostra onde estão as evidências. É assim que a IA deve ser usada na triagem.

Antes de colar qualquer currículo, apague nome, telefone, e-mail, endereço e foto. E sempre confira o quadro que a IA montar com o currículo original.`,
  advancedNote: `### Pontuação, consistência e auditoria

Se o time quiser uma nota por critério, defina antes uma escala com descritores, por exemplo 0 para não encontrado, 1 para evidência parcial e 2 para evidência clara, com pesos aprovados pelo gestor. Peça a pontuação por critério, nunca uma nota geral sem justificativa.

Para checar consistência, rode o mesmo prompt duas vezes ou troque a ordem dos currículos. Se o resultado mudar muito, o prompt está ambíguo. Em volume alto, acompanhe de forma agregada se algum grupo avança menos nas etapas e revise os critérios se houver disparidade. Registre o prompt usado e as decisões tomadas, para que o processo seja auditável.`,
  example: `### Pedido arriscado e pedido seguro

**Pedido arriscado:**

~~~
Leia estes currículos e me diga quem é o melhor candidato.
~~~

A IA vai escolher alguém com base em critérios que você não definiu e pode se apoiar em sinais irrelevantes, como o nome da faculdade ou a idade aparente.

**Pedido seguro:**

~~~
Atue como assistente de triagem. Compare as candidaturas
anonimizadas abaixo com os critérios da vaga. Para cada critério,
indique "atende", "atende parcialmente" ou "não encontrado" e
copie o trecho do currículo que justifica. Não considere idade,
gênero, estado civil, endereço ou instituição de ensino. Não
ordene as candidaturas nem recomende quem contratar. Formato:
tabela Critério | Candidatura | Avaliação | Evidência.
~~~

O segundo pedido transforma a IA em uma ferramenta de organização. A decisão continua com o recrutador.`,
  caseStudy: `### Vaga de Assistente de Departamento Pessoal, Grupo Paineira (empresa fictícia)

**Requisitos definidos com a gestora:**

1. Experiência com rotinas de admissão e folha de pagamento (obrigatório)
2. Uso de planilhas para conferência de dados (obrigatório)
3. Atendimento a colaboradores para tirar dúvidas (obrigatório)
4. Conhecimento de eSocial (desejável)

**Currículos já anonimizados:**

- **Candidatura A:** 3 anos como auxiliar de DP em empresa de varejo, responsável por admissões e conferência da folha em planilhas. Atendia dúvidas de colaboradores por e-mail. Formada em 2001.
- **Candidatura B:** 1 ano e meio como assistente administrativa, lançava ponto e benefícios no sistema e enviava informações ao eSocial. Ficou 2 anos sem trabalhar antes do último emprego. Mora em um bairro afastado.
- **Candidatura C:** técnico em RH concluído neste ano, estágio de 8 meses em DP com admissões e atendimento no balcão de RH. Cita "Excel avançado" sem exemplos.

A recrutadora quer usar IA para montar um quadro comparativo antes de conversar com a gestora.`,
  exercise: {
    kind: 'PROMPT',
    task: `Escreva o prompt que a recrutadora deve enviar à IA para comparar as três candidaturas com os requisitos da vaga. O prompt deve exigir evidências do currículo para cada requisito, instruir a IA a ignorar atributos sensíveis e os proxies presentes no caso e deixar claro que a decisão final é humana.`,
    beginnerSteps: [
      'Diga à IA qual é o papel dela: organizar evidências, não escolher candidatos.',
      'Cole os quatro requisitos e as três candidaturas anonimizadas.',
      'Peça, para cada requisito, uma avaliação e o trecho do currículo que a justifica.',
      'Proíba o uso de ano de formatura, períodos sem trabalho e bairro como critério.',
      'Peça uma tabela e diga que a decisão será da recrutadora com a gestora.',
    ],
    advancedChallenge:
      'Defina no prompt uma escala de 0 a 2 com descritores para cada requisito e peça que a IA sugira perguntas de entrevista para confirmar evidências fracas, como o "Excel avançado" da Candidatura C.',
    placeholder: 'Ex.: Atue como assistente de triagem. Compare as candidaturas anonimizadas abaixo com os requisitos...',
    criteria: [
      {
        key: 'criterios_evidencias',
        name: 'Critérios e evidências',
        description: 'Usa os requisitos da vaga como base e exige o trecho do currículo que sustenta cada avaliação, com "não encontrado" quando faltar informação.',
        weight: 3,
      },
      {
        key: 'prevencao_vieses',
        name: 'Prevenção de vieses',
        description: 'Instrui a IA a ignorar atributos sensíveis e os proxies do caso, como ano de formatura, período sem trabalho e bairro.',
        weight: 3,
      },
      {
        key: 'decisao_humana',
        name: 'Decisão humana',
        description: 'Proíbe ranking ou recomendação de contratação e deixa a decisão com a recrutadora e a gestora.',
        weight: 2,
      },
      {
        key: 'formato',
        name: 'Formato de saída',
        description: 'Pede um quadro comparativo claro, como uma tabela por requisito e candidatura.',
        weight: 1,
      },
    ],
    reference: `~~~
Atue como assistente de triagem. Sua função é organizar
evidências, não escolher candidatos.

### REQUISITOS DA VAGA ###
1. Admissão e folha de pagamento (obrigatório)
2. Planilhas para conferência de dados (obrigatório)
3. Atendimento a colaboradores (obrigatório)
4. eSocial (desejável)

### CANDIDATURAS ANONIMIZADAS ###
[colar as candidaturas A, B e C]

### TAREFA ###
Para cada candidatura e cada requisito, classifique como
"atende", "atende parcialmente" ou "não encontrado" e copie o
trecho do currículo que justifica. Quando uma afirmação não tiver
exemplo, como "Excel avançado", marque "atende parcialmente" e
sugira uma pergunta para a entrevista.

### REGRAS ###
Use apenas o que está escrito. Não considere idade, ano de
formatura, períodos sem trabalho, local de moradia, gênero ou
estado civil. Não ordene as candidaturas e não recomende quem
contratar. A decisão será da recrutadora com a gestora.

### FORMATO ###
Tabela: Requisito | Candidatura | Avaliação | Evidência.
~~~

**Por que funciona:** os critérios vêm da vaga, cada avaliação tem evidência, os proxies do caso são neutralizados e a IA fica restrita a organizar informações para uma decisão humana.`,
    keywords: ['anonim', 'requisito', 'evidência', 'trecho', 'não encontrado', 'tabela', 'idade', 'formatura', 'sem trabalho', 'bairro', 'moradia', 'não ordene', 'decisão', 'humana', 'recrutadora'],
  },
};

export default lesson;
